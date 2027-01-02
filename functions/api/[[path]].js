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
async function nextToppers(path, params, options) {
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
  const raw = await fetch(ntBase + (courses ? 'all-courses' : 'all-content'), options);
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
  const available = d => [false,0,'0'].includes(d.is_locked) &&
    [false,0,'0'].includes(d.is_drm) && Boolean(d.file_url || d.youtubeId);
  if (resolve) {
    const match = rows.find(x=>x.type==='file' && String(x.entity_id)===params.get('childId')
      && String(x.data.id ?? x.entity_id)===params.get('vid'));
    if (!match || !available(match.data)) return fail(403,'Playback unavailable',{},raw.status,rawText);
    return Response.json({streamUrl:match.data.file_url,youtubeId:match.data.youtubeId});
  }
  const data = rows.map(({type,entity_id,title,data:d})=>{
    const counts=d.content_counts;
    const videos=Number(counts?.video?.free||0)+Number(counts?.video?.paid||0);
    return {id:entity_id,name:title||d.title,thumbnail:d.thumbnail,icon:d.thumbnail,
      folder:type==='folder',lectureCount:videos,chapterCount:counts?.folders?.total,
      duration:d.duration,videoId:type==='file' && available(d) ? d.id ?? entity_id : null};
  });
  return Response.json({data},{headers});
}

function preview(body='') {
  return body.replace(/https?:[^\s"']+/gi,'[URL]')
    .replace(/Bearer\s+[^\s"]+/gi,'Bearer [redacted]')
    .replace(/("(?:[^"]*(?:token|secret|password|authorization|cookie|email|signature|api_key)[^"]*)"\s*:\s*)"[^"]*"/gi,'$1"[redacted]"')
    .slice(0,300);
}

// Only use an explicitly configured, provider-approved guest endpoint.
let guest, pending;
async function guestToken(endpoint) {
  if (guest?.until>Date.now()) return guest.token;
  if (!pending) pending=(async()=>{
    const url=new URL(endpoint);
    if(url.protocol!=='https:') throw Error();
    const response=await fetch(url,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error();
    const json=await response.json();
    const token=json.access_token || json.token || json.data?.token;
    if(typeof token!=='string'||!token.trim())throw Error();
    guest={token,until:Date.now()+Math.min(1200,Number(json.expires_in)||1200)*1000};
    return token;
  })().finally(()=>{pending=null});
  return pending;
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

export async function onRequest({ request, waitUntil, env={} }) {
  if (request.method !== 'GET') return fail(405, 'GET only', { Allow: 'GET' });

  const url = new URL(request.url);
  const path = url.pathname.slice('/api/'.length);
  const source = url.searchParams.get('source') || 'pw';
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
  const contents = !nt && /^pw\/radha\/v2\/batches\/[^/]+\/subject\/[^/]+\/contents\/?$/.test(path);
  const cache = stream ? null : caches.default;
  const key = new Request(contents ? request.url + (url.search ? '&' : '?') + '__contentsVersion=2' : request.url);
  if (cache) {
    const hit = await cache.match(key).catch(() => undefined);
    if (hit) return hit;
  }

  const auth = !nt && (path.startsWith('pw/radha/') || stream);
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
      const send=()=>fetch(base+path+url.search,options);
      if(auth && guest?.until>Date.now())options.headers.Authorization='Bearer '+guest.token;
      upstream=nt?await nextToppers(path,url.searchParams,options):await send();
      if(auth && [401,403].includes(upstream.status) && env.PW_GUEST_TOKEN_URL && !options.headers.Authorization){
        let token;
        try {token=await guestToken(env.PW_GUEST_TOKEN_URL)} catch {
          return fail(502,'Guest authentication unavailable',{},upstream.status,await upstream.text());
        }
        await upstream.body?.cancel();
        options.headers.Authorization='Bearer '+token;
        upstream=await send();
      }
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
          fallback=Array.isArray(json?.data)&&json.data.some(x=>/_lec_\d*$/i.test(x?._id));
          console.info('PW contents',{attempt,code,ms,fallback,body:preview(body)});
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
