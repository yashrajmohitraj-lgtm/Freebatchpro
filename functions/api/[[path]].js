const base = 'https://studybatchpro.ai.studio/api/';
const cors = { 'Access-Control-Allow-Origin': '*' };

const ntBase = 'https://nt-studybatchpro.pages.dev/api/';

function examLabel(title) {
  const grade = title.match(/\bclass\s*(\d{1,2})|\b(\d{1,2})(?:th|st|nd|rd)\b/i);
  if (grade) return 'Class ' + (grade[1] || grade[2]);
  return title.match(/JEE|NEET/i)?.[0] || 'Next Toppers';
}

// Only return display fields in cacheable responses. Resolve fresh by folder
// and entity ID, so an expired media URL never travels in a course card.
async function nextToppers(path, params, options, send) {
  const resolve = path === 'resolve-stream';
  const courses = path === 'all-courses';
  const id = params.get('bid');
  const folder = params.get('folder_id') || '0';
  const body = {course_id:id,folder_id:folder,parent_course_id:'0',page:'1',limit:'200',is_free:'0'};
  if (!courses) {
    options.method = 'POST';
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const raw = await send(ntBase + (courses ? 'all-courses' : 'all-content'), options);
  if (!raw.ok) return resolve ? fail(raw.status>=400?raw.status:502,'Upstream HTTP '+raw.status,{},raw.status,await raw.text()) : raw;
  const rawText=await raw.text();
  let payload;
  try {payload=JSON.parse(rawText)} catch {return fail(502,'Invalid course JSON',{},raw.status,rawText)}
  if (payload.success === false || !Array.isArray(payload.data)) return fail(502,'Invalid course response',{},raw.status,rawText);
  const headers = {'Cache-Control':raw.headers.has('Set-Cookie') ? 'no-store' : raw.headers.get('Cache-Control') || ''};
  if (courses) {
    const batches = payload.data.filter(x=>x.layout_type==='course_list_layout').flatMap(x=>x.list)
      .map(x=>({id:x.id,name:x.title,photo:x.thumbnail,amount:x.offer_price ?? x.mrp,
        exam:x.exam || examLabel(x.title),
        language:x.language}));
    return Response.json({batches},{headers});
  }
  const rows = payload.data.filter(x=>x.data && (x.type==='folder' ||
    (x.type==='file' && (Number(x.data.file_type)===2 || Number(x.data.duration)>0))));
  const permitted = d => [false,0,'0'].includes(d.is_locked) &&
    [false,0,'0'].includes(d.is_drm);
  if (resolve) {
    const match = rows.find(x=>x.type==='file' && String(x.entity_id)===params.get('childId')
      && String(x.data.id ?? x.entity_id)===params.get('vid'));
    if(!match)return fail(404,'Lecture not available',{},raw.status);
    if(!permitted(match.data))return fail(403,'Restricted lecture',{},raw.status);
    const d=match.data;
    const direct=[d.file_url,d.youtubeId,d.videoUrl].filter(hasSource);
    if(direct.length)return Response.json({streamUrl:direct[0],fallbackUrls:direct.slice(1)});
    const playback=await send(ntBase+'play',{...options,body:JSON.stringify({
      course_id:id,content_id:String(match.entity_id),parent_course_id:'0',vdc_id:String(d.vdc_id||'')
    })});
    const body=await playback.text();
    if(!playback.ok)return fail(playback.status>=400?playback.status:502,'NT playback HTTP '+playback.status,{},playback.status,body);
    let data;
    try {data=JSON.parse(body)}catch{return fail(502,'Invalid NT playback response',{},playback.status,body)}
    const media=data?.data||data;
    if(!media||data.success===false||[true,1,'1'].includes(media.is_locked)||[true,1,'1'].includes(media.is_drm))
      return fail(403,'NT playback denied',{},playback.status);
    const result={streamUrl:media.file_url||media.streamUrl||data.m3u8_url,
      playableUrl:media.playableUrl||media.url,m3u8Url:media.m3u8Url,
      youtubeId:media.youtubeId,fallbackUrls:media.fallbackUrls};
    if(!hasSource(result))return fail(502,'No NT playback URL',{},playback.status,body);
    return Response.json(result);
  }
  const data = rows.map(({type,entity_id,title,data:d})=>{
    const counts=d.content_counts;
    const videos=Number(counts?.video?.free||0)+Number(counts?.video?.paid||0);
    return {id:entity_id,name:title||d.title,thumbnail:d.thumbnail,icon:d.thumbnail,
      folder:type==='folder',lectureCount:videos,chapterCount:counts?.folders?.total,
      duration:d.duration,videoId:type==='file' && permitted(d) ? d.id ?? entity_id : null};
  });
  return Response.json({data},{headers});
}

function preview(body='') {
  return body.replace(/https?:[^\s"']+/gi,'[URL]')
    .replace(/Bearer\s+[^\s"]+/gi,'Bearer [redacted]')
    .replace(/("(?:[^"]*(?:token|secret|password|authorization|cookie|email|signature|api_key)[^"]*)"\s*:\s*)"[^"]*"/gi,'$1"[redacted]"')
    .slice(0,300);
}

// Credentials are scoped to one provider; never forward browser credentials.
const guests=new Map();
async function guestToken(source,endpoint,expired){
  const entry=guests.get(source)||{};
  guests.set(source,entry);
  if(entry.until>Date.now() && entry.token!==expired)return entry.token;
  if(!entry.pending)entry.pending=(async()=>{
    const url=new URL(endpoint);
    if(url.protocol!=='https:')throw Error();
    const response=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error();
    const json=await response.json();
    const token=json.access_token||json.token||json.data?.token;
    if(typeof token!=='string'||!token.trim())throw Error();
    entry.token=token;
    entry.until=Date.now()+Math.min(1200,Number(json.expires_in)||1200)*1000;
    return token;
  })().finally(()=>{entry.pending=null});
  return entry.pending;
}

function providerFetch(source,env){
  const endpoint=source==='nt'?env.NT_GUEST_TOKEN_URL:env.PW_GUEST_TOKEN_URL;
  const origin=new URL(source==='nt'?ntBase:base).origin;
  return async (url,options)=>{
    const headers={...options.headers,Origin:origin,Referer:origin+'/'};
    const send=()=>loggedFetch(url,{...options,headers});
    if(!endpoint)return send();
    const token=await guestToken(source,endpoint);
    headers.Authorization='Bearer '+token;
    const response=await send();
    if(response.status!==401)return response;
    try{
      headers.Authorization='Bearer '+await guestToken(source,endpoint,token);
    }catch{return response}
    response.body?.cancel().catch(()=>{});
    return send();
  };
}
function hasSource(value) {
  if(typeof value==='string')return /^(https?:\/\/|\/[^/])\S+$/i.test(value.trim()) || /^[\w-]{11}$/.test(value.trim());
  if(Array.isArray(value))return value.some(hasSource);
  return value && typeof value==='object' &&
    ['streamUrl','playableUrl','m3u8Url','url','youtubeId','fallbackUrls','data'].some(k=>hasSource(value[k]));
}

function fail(status, error, extra = {}, upstreamStatus=null, body='') {
  return Response.json({ success: false, error, reason:error, upstreamStatus, upstreamBody:preview(body) }, {
    status, headers: { ...cors, 'Cache-Control': 'no-store', ...extra }
  });
}

export async function onRequest(context){
  const started=Date.now();
  const path=new URL(context.request.url).pathname;
  let result;
  try {result=await route(context)}
  catch {result=fail(502,'Upstream unavailable')}
  console.info('media request',{path,status:result.status,ms:Date.now()-started});
  return result;
}

// A fresh contents lookup is permitted only for the same schedule and topic.
// Never retry a denied resolver via a different route.
async function mediaFallback(context,url){
  const q=url.searchParams;
  const ids=['bid','sid','topic_id'].map(k=>q.get(k));
  if(!ids.every(v=>/^[a-f0-9]{24}$/i.test(v)))return null;
  const [batch,subject,tag]=ids;
  const target=new URL('/api/pw/radha/v2/batches/'+batch+'/subject/'+subject+'/contents',url);
  target.search=new URLSearchParams({tag,contentType:'videos',page:1,limit:1000});
  const response=await route({...context,request:new Request(target),fresh:true});
  if(!response.ok)return null;
  const contents=await response.json();
  const row=contents.data.find(x=>x._id===q.get('childId'));
  if(!row || [true,1,'1'].includes(row.isLocked) || [true,1,'1'].includes(row.isDRM))return null;
  const urls=[row.url,row.videoDetails?.videoUrl].filter(x=>typeof x==='string' && /^https:\/\//i.test(x));
  return urls.length?Response.json({success:true,streamUrl:urls[0],fallbackUrls:urls.slice(1),source:'contents'},
    {headers:{...cors,'Cache-Control':'no-store'}}):null;
}

async function route({ request, waitUntil, env={}, fresh=false }) {
  if (request.method !== 'GET') return fail(405, 'GET only', { Allow: 'GET' });

  const url = new URL(request.url);
  const namespaced=url.pathname.startsWith('/api/nt/');
  const path=url.pathname.slice(namespaced?8:5);
  const source = namespaced ? 'nt' : url.searchParams.get('source') || 'pw';
  if (!['nt','pw'].includes(source)) return fail(400,'Invalid source');
  const nt = source === 'nt';
  const allowed = nt ? ['all-courses','all-content','resolve-stream'].includes(path)
    : /^(pw\/|resolve-stream|pdf-proxy)/.test(path);
  if (nt && allowed && path !== 'all-courses' &&
      ![url.searchParams.get('bid'),url.searchParams.get('folder_id') || '0'].every(v=>/^\d+$/.test(v)))
    return fail(400,'Invalid course or folder');
  // Reject encoded separators and double encoding before forwarding the path.
  if (!url.pathname.startsWith('/api/') || !allowed
      || /%(?:2f|5c|25|00)/i.test(path)) {
    return fail(403, 'Path not allowed');
  }

  const stream = path.startsWith('resolve-stream');
  if(stream){
    const child=url.searchParams.get('childId')||'';
    if(!(nt?/^\d+$/:/^[a-f\d]{24}$/i).test(child))return fail(400,'Lecture not available');
  }
  const contents = !nt && /^pw\/radha\/v2\/batches\/[^/]+\/subject\/[^/]+\/contents\/?$/.test(path);
  const cache = stream || fresh ? null : caches.default;
  const key = new Request(contents ? request.url + (url.search ? '&' : '?') + '__contentsVersion=3' : request.url);
  if (cache) {
    const hit = await cache.match(key).catch(() => undefined);
    if (hit) return hit;
  }

  const send=providerFetch(source,env);
  let upstream, fallback=false;
  const timings=[];
  for(let attempt=1;attempt<=(contents?2:1);attempt++){
    const started=Date.now();
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),contents?45000:25000);
    let code=null;
    try {
      const options={
        method:'GET',redirect:'manual',cache:'no-store',signal:controller.signal,
        headers:{Accept:'application/json','User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36'}
      };
      upstream=nt?await nextToppers(path,url.searchParams,options,send):await send(base+path+url.search,options);
      code=upstream.status;
      if(nt && stream && !upstream.ok)return upstream;
      if(contents || stream){
        const body=await upstream.text();
        const ms=Date.now()-started;
        timings.push(code+'@'+ms);
        let json;
        try {json=JSON.parse(body)} catch {
          if(stream && /^https?:\/\/\S+$/i.test(body.trim()))json={streamUrl:body.trim()};
        }
        if(contents){
          fallback=Array.isArray(json?.data)&&json.data.some(x=>/_(?:lec|hw)_/i.test(x?._id));
          console.info('PW contents',{attempt,code,ms,fallback,body:preview(body)});
        }
        if(fallback)return fail(502,'Contents returned synthetic lecture IDs',{'X-Pipeline':timings.join(',')},code,body);
        if(stream && !nt && upstream.ok && !hasSource(json) && json?.success!==false && url.searchParams.has('topic_id')){
          clearTimeout(timer);
          const direct=await mediaFallback({env,waitUntil},url);
          if(direct)return direct;
        }
        if(!upstream.ok || !json || json.success===false || (stream&&!hasSource(json)) ||
          (contents&&!Array.isArray(json.data))){
          const reason=!upstream.ok?'Upstream HTTP '+code:!body.trim()?'Empty upstream body':
            !json?'Invalid upstream JSON':json.success===false?'Upstream rejected request':
            stream?'No playable candidates':'Missing contents data';
          return fail(code>=400?code:502,reason,{'X-Pipeline':timings.join(',')},code,body);
        }
        const headers=new Headers(upstream.headers);
        for(const name of ['content-length','content-encoding'])headers.delete(name);
        headers.set('Content-Type','application/json');
        upstream=new Response(stream?JSON.stringify(json):body,{status:code,headers});
      }
      break;
    } catch(error) {
      const timeout=controller.signal.aborted || error.name==='AbortError' || error.name==='TimeoutError';
      timings.push((timeout?'timeout':'network')+'@'+(Date.now()-started));
      if(contents)console.warn('PW contents',{attempt,code,timings});
      if(contents && timeout && attempt===1)continue;
      return fail(timeout?504:502,timeout?'Upstream timed out':'Upstream unavailable',{'X-Pipeline':timings.join(',')},code);
    } finally {clearTimeout(timer)}
  }
  const type = upstream.headers.get('Content-Type') || 'application/octet-stream';
  const cacheable = cache && !fallback && upstream.ok && upstream.status !== 206
    && /^application\/(?:[\w.+-]+\+)?json\s*(?:;|$)/i.test(type)
    && !upstream.headers.has('Set-Cookie')
    && !/\b(private|no-store)\b/i.test(upstream.headers.get('Cache-Control') || '');
  const headers = new Headers({
    ...cors,
    'Content-Type': type,
    'Cache-Control': cacheable ? 'public, max-age=0, s-maxage=600' : 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "sandbox; default-src 'none'"
  });
  if(timings.length)headers.set('X-Pipeline',timings.join(','));
  if(fallback)headers.set('X-Contents-Fallback','1');
  for (const name of ['Content-Disposition', 'Content-Range', 'Accept-Ranges']) {
    if (upstream.headers.has(name)) headers.set(name, upstream.headers.get(name));
  }
  const response = new Response(upstream.body, {
    status: upstream.status, statusText: upstream.statusText, headers
  });
  if (cacheable) waitUntil(cache.put(key, response.clone()).catch(() => {}));
  return response;
}

async function loggedFetch(url,options){
  const start=Date.now();
  const endpoint=new URL(url);
  let response,body='';
  try{
    response=await fetch(url,options);
    if(response.body && /json|text/i.test(response.headers.get('Content-Type')||'')){
      const reader=response.clone().body.getReader();
      const decoder=new TextDecoder();
      try {
        while(body.length<200){
          const {value,done}=await reader.read();
          if(done)break;
          body+=decoder.decode(value.subarray(0,1024),{stream:true});
        }
      }finally{reader.cancel().catch(()=>{})}
    }
    return response;
  }finally{
    console.info('media upstream',{path:endpoint.pathname,upstreamURL:endpoint.origin+endpoint.pathname,
      status:response?.status??null,ms:Date.now()-start,body:preview(body).slice(0,200)});
  }
}
