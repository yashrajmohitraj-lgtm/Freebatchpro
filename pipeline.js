export const debug = new URLSearchParams(location.search).get('debug')==='1';
const key='fbp:pipeline:v1';
let panel,lines=[];
export function trace(step,status,started=0,note=''){
  if(!debug)return;
  if(!panel){
    panel=document.createElement('pre');
    panel.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;padding:12px;border:1px solid currentColor;font-size:12px';
    document.querySelector('main').append(panel);
    try{lines=JSON.parse(sessionStorage.getItem(key)||'[]').slice(-30)}catch{}
  }
  lines.push([step,status,Math.round(performance.now()-started)+'ms',note].join('  '));
  panel.textContent='Pipeline · step / status / elapsed\n'+lines.slice(-40).join('\n');
  try{sessionStorage.setItem(key,JSON.stringify(lines.slice(-40)))}catch{}
}

export async function requestJSON(step,url,options){
  const start=performance.now();
  let response;
  try{
    response=await fetch(url,options);
    const data=await response.json();
    const timing=response.headers.get('X-Pipeline');
    trace(step,response.status,start,[timing && 'origin HTTP@ms '+timing,data?.reason].filter(Boolean).join(' · '));
    if(!response.ok)return null;
    return data;
  }catch(e){
    trace(step,response?.status||'network',start,e.name);
    return null;
  }
}

if(debug){
  const nav=performance.getEntriesByType('navigation')[0];
  trace(location.pathname,nav?.responseStatus||'loaded');
  new PerformanceObserver(entries=>{
    for(const e of entries.getEntries()){
      if(!['video','iframe','script','xmlhttprequest','fetch'].includes(e.initiatorType))continue;
      const path=new URL(e.name).pathname;
      if(path.startsWith('/api/'))continue;
      const kind=path.match(/\.(m3u8|mpd|mp4|js)$/i)?.[1] || e.initiatorType;
      if(!['js','m3u8','mpd','mp4','iframe','video'].includes(kind))continue;
      trace(kind,e.responseStatus||'opaque',performance.now()-e.duration);
    }
  }).observe({type:'resource',buffered:true});
}
