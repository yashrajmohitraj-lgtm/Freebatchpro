import {trace,requestJSON,safeJSON,debug,scheduleId,directMedia} from './pipeline.js';
const $ = selector => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const [bid,sid,childId,vid,title,image] = ['batch_id','subject_id','child_id','video_id','title','image'].map(k=>params.get(k));
const nt = params.get('source')==='nt';
if(nt){
  $('small').textContent='Next Toppers / Lecture';
  $('#back').href='/batches?source=nt';
}
$('h1').textContent = title || 'Lecture';
document.title = $('h1').textContent+' · FreeBatchPro';
if (['/chapters','/subject','/batch'].some(path=>document.referrer.startsWith(location.origin+path+'?'))) {
  $('#back').href = document.referrer;
  $('#back').textContent = '← Lectures';
  $('#back').onclick = e=>{if(history.length>1){e.preventDefault();history.back()}};
}

const topic=params.get('topic_id');
const key = 'fbp:resume:'+(nt?'nt:'+bid+':':'')+(childId || [bid,sid,topic,params.get('position')].join(':'));
let position=0, wanted=false, muted=false, current, sources=[];
try { position=Math.max(0,Number(localStorage.getItem(key))||0); } catch {}
function save(){
  try {
    if(position>0) localStorage.setItem(key,String(Math.floor(position)));
    else localStorage.removeItem(key);
  } catch {}
}

function candidates(json){
  const urls=new Set();
  function add(value){
    if(Array.isArray(value)) return value.forEach(add);
    if(value && typeof value==='object'){
      for(const k of ['url','streamUrl','playableUrl','m3u8Url','fallbackUrls','youtubeId']) add(value[k]);
      return;
    }
    if(typeof value!=='string')return;
    value=value.trim();
    if(/^[\w-]{11}$/.test(value)) return urls.add('yt:'+value);
    let u;
    try {u=new URL(value,location.origin)} catch {return}
    if(u.protocol!=='https:' && u.origin!==location.origin)return;
    const host=u.hostname.replace(/^(www|m|music)\./,'');
    if(['youtube.com','youtube-nocookie.com','youtu.be'].includes(host)){
      const id=host==='youtu.be'?u.pathname.split('/')[1]:u.searchParams.get('v')||u.pathname.split('/')[2];
      if(id && /^[\w-]{11}$/.test(id))urls.add('yt:'+id);
    } else if(/^https?:|^\//i.test(value))urls.add(u.href);
  }
  add(json?.data);add(json);
  return [...urls];
}

const scripts=new Map();
function library(src){
  if(!scripts.has(src))scripts.set(src,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src;
    const started=performance.now();
    script.onerror=()=>{
      trace(new URL(src).pathname.split('/').pop(),'script load failed',started);
      scripts.delete(src);
      reject(Error());
    };
    if(src.endsWith('/iframe_api'))window.onYouTubeIframeAPIReady=resolve;
    else script.onload=resolve;
    document.head.append(script);
  }));
  return scripts.get(src);
}

function clock(seconds){
  const n=Math.floor(seconds)||0;
  return (n>=3600?Math.floor(n/3600)+':':'')+
    String(Math.floor(n/60)%60).padStart(n>=3600?2:1,'0')+':'+String(n%60).padStart(2,'0');
}
function seek(seconds){
  const c=current;
  if(!c?.ready)return;
  position=Math.max(0,Math.min(seconds,c.duration||Infinity));
  if(c.yt)c.yt.seekTo(position,true);
  else c.video.currentTime=position;
  save();
}
function settings(){
  const c=current;
  if(!c?.ready)return;
  const speed=Number($('#speed').value);
  $('#mute').textContent=muted?'Unmute':'Mute';
  if(c.yt){
    muted?c.yt.mute():c.yt.unMute();
    c.yt.setPlaybackRate(speed);
  } else {
    c.video.muted=muted;
    c.video.playbackRate=speed;
  }
}
function playing(value){
  if(value!==wanted && current)current.progress=performance.now();
  wanted=value;
  $('#play').textContent=value?'Pause':'Play';
}
function toggle(value=!wanted){
  const c=current;
  if(!c?.ready)return;
  playing(value);
  if(c.yt)return value?c.yt.playVideo():c.yt.pauseVideo();
  if(!value)return c.video.pause();
  c.video.play().catch(e=>{
    if(current!==c || e.name==='AbortError')return;
    if(e.name==='NotAllowedError')playing(false);
    else next(c);
  });
}
function ready(c){
  if(current!==c || c.ready)return;
  trace(c.kind,'ready',c.started,c.video?'readyState '+c.video.readyState:'iframe ready');
  c.ready=true;
  c.progress=performance.now();
  c.duration=(c.yt?c.yt.getDuration():c.video.duration)||0;
  if(position>=c.duration && c.duration>0)position=0;
  if(position && !c.yt)seek(position);
  $('#controls').hidden=false;
  $('#message').textContent='';
  settings();
  if(wanted)toggle(true);
}
function ended(c){
  if(c!==current)return;
  playing(false);position=0;save();
  c.ended=true;
}
function tick(){
  const c=current;
  if(!c)return;
  if(c.ready){
    const time=(c.yt?c.yt.getCurrentTime():c.video.currentTime)||0;
    c.duration=(c.yt?c.yt.getDuration():c.video.duration)||0;
    if(time!==c.last){
      c.progress=performance.now();
      c.last=time;
      if(!c.ended && time>0)position=time;
    }
    $('#time').textContent=clock(time);
    $('#length').textContent=clock(c.duration);
    $('input').max=Number.isFinite(c.duration)?c.duration:0;
    if(!$('input').matches(':active'))$('input').value=time;
  }
  if((!c.ready || wanted) && performance.now()-c.progress>=12000)next(c,'stalled');
}
setInterval(tick,250);
setInterval(()=>{if(wanted)save()},3000);
window.addEventListener('pagehide',save);
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});

async function youtube(c,id){
  if(!window.YT?.Player)await library('https://www.youtube.com/iframe_api');
  if(c!==current)return;
  const mount=document.createElement('div');
  $('#screen').append(mount);
  c.yt=new YT.Player(mount,{
    videoId:id,playerVars:{playsinline:1,start:Math.floor(position),origin:location.origin},
    events:{
      onReady:()=>ready(c),
      onError:e=>next(c,'YouTube '+e.data),
      onAutoplayBlocked:()=>{if(c===current)playing(false)},
      onStateChange:({data})=>{
        if(c!==current)return;
        if(data===1){c.ended=false;playing(true)}
        if(data===2){playing(false);save()}
        if(data===0)ended(c);
      }
    }
  });
}

async function media(c,url){
  const v=c.video=document.createElement('video');
  v.playsInline=true;
  v.preload='auto';
  if(/^https:\/\//i.test(image))v.poster=image;
  $('#screen').append(v);
  v.oncanplay=()=>ready(c);
  v.onplay=()=>{if(c===current){c.ended=false;playing(true)}};
  v.onpause=()=>{if(c===current && !v.error && !v.ended){playing(false);save()}};
  v.onended=()=>ended(c);
  v.onerror=()=>next(c,'media error '+v.error?.code);
  v.onclick=()=>toggle();
  const path=new URL(url).pathname.toLowerCase();
  if(path.endsWith('.m3u8')){
    try {await library('https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.min.js')}
    catch {if(!v.canPlayType('application/vnd.apple.mpegurl'))throw Error()}
    if(current!==c)return;
    if(window.Hls?.isSupported()){
      const h=c.hls=new Hls();
      h.on(Hls.Events.ERROR,(_,e)=>{if(e.fatal)next(c,e.details)});
      h.on(Hls.Events.MANIFEST_PARSED,()=>{
        if(current!==c)return;
        const q=$('#quality');
        q.replaceChildren(new Option('Auto','-1'));
        h.levels.forEach((l,i)=>q.add(new Option(l.height?l.height+'p':Math.round(l.bitrate/1000)+' kbps',i)));
        q.hidden=!h.levels.length;
        q.onchange=()=>{h.currentLevel=Number(q.value)};
      });
      h.loadSource(url);h.attachMedia(v);
      return;
    }
  }
  if(path.endsWith('.mpd')){
    await library('https://cdn.jsdelivr.net/npm/dashjs@4.7.4/dist/dash.all.min.js');
    if(current!==c)return;
    const dash=c.dash=dashjs.MediaPlayer().create();
    dash.on(dashjs.MediaPlayer.events.ERROR,()=>next(c));
    dash.initialize(v,url,false);
  } else v.src=url;
}

function next(previous,reason='failed'){
  if(previous!==current)return;
  current=null;
  if(previous){
    trace(previous.kind,reason,previous.started);
    previous.hls?.destroy();
    previous.dash?.reset();
    previous.yt?.destroy();
    if(previous.video){
      previous.video.pause();
      previous.video.removeAttribute('src');
      previous.video.load();
    }
  }
  $('#screen').replaceChildren();
  $('#controls').hidden=$('#quality').hidden=true;
  $('#quality').onchange=null;
  const url=sources.shift();
  if(!url && fallbackPending){
    fallbackPending=false;
    loadDirect();
    return;
  }
  if(!url){
    playing(false);
    $('#message').textContent='Lecture unavailable. Try resolving it again.';
    $('#retry').hidden=false;
    return;
  }
  const started=performance.now();
  if(debug)trace('Chosen URL','candidate',started,safeJSON(url));
  const kind=url.startsWith('yt:')?'YouTube':new URL(url).pathname.match(/\.(m3u8|mpd|mp4)$/i)?.[1]||'media';
  const c=current={progress:started,started,kind};
  trace(kind,'loading',started,sources.length+' backups');
  $('#message').textContent='Loading lecture…';
  (url.startsWith('yt:')?youtube(c,url.slice(3)):media(c,url)).catch(()=>next(c));
}
let fallbackPending=false;
const tried=new Set();
async function loadDirect(){
  $('#message').textContent='Connecting…';
  const url='/api/pw/radha/v2/batches/'+encodeURIComponent(bid)+'/subject/'+encodeURIComponent(sid)+
    '/contents?'+new URLSearchParams({tag:topic,contentType:'videos',page:1,limit:1000});
  const data=await requestJSON('Contents fallback',url,{cache:'no-store',signal:AbortSignal.timeout(96000)});
  const rows=Array.isArray(data?.data)?data.data:[];
  const row=childId ? rows.find(r=>scheduleId(r)===childId) : rows[Number(params.get('position'))];
  if(row && (childId || (row.name||row.title||row.topic)===title)){
    sources=candidates(directMedia(row)).filter(url=>!tried.has(url));
  }
  if(debug)trace('Direct candidates',sources.length,0,safeJSON(sources));
  next(current);
}

async function resolve(){
  $('#retry').hidden=true;
  tried.clear();
  sources=[];
  const directOnly=!nt && !childId && topic && /^\d+$/.test(params.get('position')||'');
  const valid=nt ? /^\d+$/.test(childId) : !!scheduleId({_id:childId});
  if(debug)trace('IDs','input',0,safeJSON({childId,videoId:vid}));
  trace('Schedule',valid?'valid':directOnly?'direct':'invalid');
  if(!bid || !sid || (!valid && !directOnly)){
    $('#message').textContent='Lecture not available';
    return;
  }
  $('#message').textContent='Connecting…';
  fallbackPending=!!(!nt && topic && !directOnly);
  if(directOnly)return loadDirect();
  const query=new URLSearchParams({bid,sid,childId,vid:vid||(nt?childId:''),type:'vod'});
  if(!nt && topic)query.set('topic_id',topic);
  if(nt)query.set('folder_id',params.get('folder_id')||sid);
  const endpoint=nt?'/api/nt/resolve-stream':'/api/resolve-stream';
  const result=await requestJSON('resolve-stream',endpoint+'?'+query,
    {cache:'no-store',signal:AbortSignal.timeout(topic?120000:30000)});
  if(!result || result.source==='contents')fallbackPending=false;
  sources=candidates(result);
  for(const url of sources)tried.add(url);
  if(debug)trace('Candidates',sources.length,0,safeJSON(sources));
  next(current);
}
$('#retry').onclick=resolve;
$('#play').onclick=()=>toggle();
$('#prev').onclick=()=>seek(position-10);
$('#next').onclick=()=>seek(position+10);
$('input').oninput=e=>seek(Number(e.target.value));
$('#speed').onchange=settings;
$('#mute').onclick=()=>{muted=!muted;settings()};
$('#full').onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if($('#player').requestFullscreen)await $('#player').requestFullscreen();
    else current?.video?.webkitEnterFullscreen?.();
  }catch{}
};
document.onfullscreenchange=()=>$('#full').textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';
document.addEventListener('keydown',e=>{
  if(!current?.ready || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input,select'))return;
  const action={' ':'play',arrowleft:'prev',arrowright:'next',f:'full',m:'mute'}[e.key.toLowerCase()];
  if(action){e.preventDefault();$('#'+action).click()}
});
resolve();
