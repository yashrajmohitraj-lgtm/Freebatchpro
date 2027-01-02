// Shared by Pages and the browser. Keep signed query strings intact.
export function nativeSources(payload,origin){
  const urls=new Set();
  function add(value){
    if(Array.isArray(value))return value.forEach(add);
    if(value && typeof value==='object'){
      for(const key of ['streamUrl','playableUrl','m3u8Url','mpdUrl','mp4Url','url','videoUrl','fallbackUrls','data'])add(value[key]);
      return;
    }
    if(typeof value!=='string')return;
    value=value.trim();
    if(!/^(https?:\/\/|\/[^/])/i.test(value))return;
    let url;
    try{url=new URL(value,origin)}catch{return}
    if(url.protocol!=='https:' && url.origin!==origin)return;
    if(url.username||url.password)return;
    const blocked=/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|googlevideo\.com|ytimg\.com|youtubeeducation\.com)\.?$/i;
    if(blocked.test(url.hostname))return;
    for(const v of url.searchParams.values()){
      if(/^(?:https?:)?\/\//i.test(v)){
        try{if(blocked.test(new URL(v,url).hostname))return}catch{continue}
      }
    }
    urls.add(url.href);
  }
  add(payload);
  return [...urls];
}
