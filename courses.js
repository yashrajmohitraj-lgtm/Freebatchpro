import {nativeSources} from './media-sources.js';
import {debug,trace,requestJSON,scheduleId,directMedia} from './pipeline.js';
const $ = selector => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const get = key => params.get(key) || '';
const nt = get('source') === 'nt';
const source = nt ? {source:'nt'} : {};
const debugParams=debug?{debug:'1'}:{};
const platform = nt ? 'Next Toppers' : 'PW';
const start = nt ? '/batches?source=nt' : '/batches';
const level = ['batches','batch','subject','chapters'].indexOf(location.pathname.split('/')[1].replace(/\.html$/, ''));
const labels = ['Batches','Subjects','Chapters','Lectures'];
const [batch, subject, topic] = ['batch_id','subject_id','topic_id'].map(get);
const title = get('name') || labels[level];
const page = Math.max(1, parseInt(get('page'),10) || 1);
const limit = Math.min(100, Math.max(1, parseInt(get('limit'),10) || 12));
const query = n => new URLSearchParams({...source,...debugParams,page:n,limit,search:get('search'),filter:get('filter')});
const listUrl = '/batches?' + query(page);
const grid = $('section');
const status = $('[role=status]');
const form = $('form');

function el(tag,text='',cls='') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}
function link(parent,text,href) {
  const a = el('a',text);
  a.href = href;
  if(debug && href!=='/'){const target=new URL(a.href);target.searchParams.set('debug','1');a.href=target.href;}
  parent.append(a);
}
function route(depth,fields) {
  return '/' + ['batches','batch','subject','chapters'][depth] + '?' +
    new URLSearchParams({...Object.fromEntries(query(page)),...fields});
}
link($('nav'),'Home','/');
if (level) link($('nav'),'Batches',listUrl);
if (level >= 2) link($('nav'),get('batch_name') || 'Subjects',
  route(1,{batch_id:batch,name:get('batch_name')}));
if (level === 3) link($('nav'),get('subject_name') || 'Chapters',
  route(2,{batch_id:batch,subject_id:subject,name:get('subject_name'),batch_name:get('batch_name')}));
$('small').textContent = platform + '  /  ' + labels[level];
$('h1').textContent = level ? title : 'Explore batches';
document.title = (level ? title : platform+' Batches') + ' · FreeBatchPro';
if (!level) {
  form.hidden = false;
  if(debug)form.append(Object.assign(el('input'),{type:'hidden',name:'debug',value:'1'}));
  const tabs = el('div','','platforms');
  link(tabs,'PW','/batches');
  link(tabs,'Next Toppers','/batches?source=nt');
  tabs.children[Number(nt)].setAttribute('aria-current','page');
  form.before(tabs);
  if (nt) {
    const hidden = el('input');
    hidden.type='hidden';
    hidden.name='source';
    hidden.value='nt';
    form.append(hidden);
    $('select').replaceChildren(new Option('All classes',''));
    for(const exam of ['Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12','NEET','JEE'])
      $('select').add(new Option(exam,exam));
  }
  $('input[name=search]').value = get('search');
  $('select').value = get('filter');
  $('select').onchange = () => form.requestSubmit();
}

function imageBox(source,fallback,icon=false) {
  const box = el('div',fallback,icon ? 'icon' : 'cover');
  const url = source?.baseUrl ? source.baseUrl + source.key : source;
  if (typeof url === 'string' && nativeSources(url).length) {
    const img = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => img.remove();
    img.src = url;
    box.append(img);
  }
  return box;
}
function duration(value) {
  if (!value && value !== 0) return 'Duration unavailable';
  if (!Number.isFinite(Number(value))) return String(value);
  const seconds = Math.max(0,Math.floor(Number(value)));
  return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .slice(seconds>=3600 ? 0 : 1).map(n=>String(n).padStart(2,'0')).join(':');
}
function card(item,i) {
  const name = (level===1 && item.subject) || item.name || item.title || item.topic || 'Untitled';
  const id = !nt && level===3 ? scheduleId(item) : item._id || item.id || item.batch_id;
  const videoId = item.videoDetails?.id || item.videoDetails?._id || item.videoDetails?.video_id || item.videoId || item.video_id;
  const lecture = nt ? level>0 && !item.folder : level===3;
  const locked=lecture && (nt ? !videoId : [true,1,'1'].includes(item.isLocked));
  const playable=lecture && !locked && (nt ? id && videoId : id || directMedia(item).length);
  const node = el((lecture ? playable : id) ? 'a' : 'article','','card');
  let detail,fields;
  if (level===0) {
    const box = imageBox(item.photo || item.imageUrl,nt?'NT':'PW');
    box.append(el('em',item.amount === 0 || item.amount === '0' ? 'Free' : 'Free to browse','free'));
    node.append(box);
    detail = [item.exam || 'General',item.language].filter(Boolean).join(' · ');
    fields = {batch_id:id,name};
  } else if (!lecture && level===1) {
    node.append(imageBox(item.imageId || item.icon,name.slice(0,2).toUpperCase(),true));
    detail = (item.lectureCount ?? '—')+' lectures · '+(item.tagCount ?? item.chapterCount ?? '—')+' chapters';
    fields = {batch_id:batch,subject_id:id,batch_name:title,name};
  } else if (!lecture) {
    node.append(el('div',String(i+1).padStart(2,'0'),'icon'));
    detail = nt ? item.lectureCount+' lectures' : (item.videos ?? item.lectureVideos ?? '—')+' videos · '+(item.notes ?? 0)+' notes';
    fields = {batch_id:batch,subject_id:subject,topic_id:id,batch_name:get('batch_name'),subject_name:level===3?get('subject_name'):title,name};
  } else {
    const box = imageBox(item.videoDetails?.image || item.thumbnail,'Lecture '+(i+1));
    box.append(el('em',duration(item.duration || item.videoDetails?.duration)));
    node.append(box);
    detail = locked ? 'Access restricted' : !playable ? 'Lecture not available' : 'Lecture '+String(i+1).padStart(2,'0');
  }
  const info = el('div',detail,'info');
  if (playable) {
    const image = item.videoDetails?.image || item.thumbnail;
    node.href = '/player?' + new URLSearchParams({
      ...source,...debugParams,...(nt?{folder_id:topic || subject || 0}:{topic_id:topic,position:i,...(directMedia(item).length?{direct:1}:{})}),
      batch_id:batch,subject_id:subject || (nt ? '0' : subject),child_id:id,video_id:videoId || '',title:name,
      image:nativeSources(image)[0] || ''
    });
    info.append(el('span','▶'));
  } else if (fields && id) {
    node.href = route(Math.min(level+1,3),fields);
    info.append(el('span','→'));
  }
  node.append(el('h2',name),info);
  return node;
}

async function load() {
  if ([batch,subject,topic].slice(0,level).some(id=>!/^[\w-]+$/.test(id))) {
    status.textContent = 'Incomplete course link. Choose a batch to continue.';
    link($('footer'),'Browse batches',listUrl);
    return;
  }
  const path = '/batches/'+batch+'/subject/'+subject;
  const endpoint = [
    'get-Batches.json?'+new URLSearchParams({page,limit,search:get('search'),filter:get('filter')}),
    'radha/v3/batches/'+batch+'/details',
    'radha/v1'+path+'/topics?page=1&limit=100',
    'radha/v2'+path+'/contents?tag='+topic+'&contentType=videos&page=1&limit=1000'
  ][level];
  status.textContent = 'Loading '+labels[level].toLowerCase()+'…';
  $('footer').replaceChildren();
  grid.setAttribute('aria-busy','true');
  grid.replaceChildren(...Array.from({length:6},()=>el('div','','skeleton')));
  try {
    const ntUrl = level ? '/api/nt/all-content?' + new URLSearchParams({
      source:'nt',bid:batch,folder_id:topic || subject || '0'
    }) : '/api/nt/all-courses?source=nt';
    const payload = await requestJSON(platform+' '+labels[level],nt ? ntUrl : '/api/pw/'+endpoint);
    if(!payload)throw Error();
    if(nt && !level && Array.isArray(payload.batches)){
      const matches=payload.batches.filter(x=>{
        const text=(x.name+' '+x.exam+' '+(x.language||'')).toLowerCase();
        return text.includes(get('search').trim().toLowerCase()) && text.includes(get('filter').toLowerCase());
      });
      payload.total=matches.length;
      payload.totalPages=Math.ceil(matches.length/limit);
      payload.batches=matches.slice((page-1)*limit,page*limit);
    }
    const rows = nt && level ? payload.data : [payload.batches,payload.data?.subjects,payload.data,payload.data][level];
    if (payload.success===false || !Array.isArray(rows)) throw Error();
    if(!nt && level===3){
      const fallback=rows.filter(row=>/_(?:lec|hw)_/i.test(row._id));
      trace('Schedule IDs',fallback.length?'fallback':'real',0,fallback.length+' synthetic / '+rows.length);
    }
    grid.replaceChildren(...rows.map(card));
    const total = level===0 ? payload.total ?? rows.length : rows.length;
    status.textContent = rows.length ? Number(total).toLocaleString('en-IN')+' '+labels[level].toLowerCase()
      : level ? 'No '+labels[level].toLowerCase()+' available here.' : 'No matches. Try another exam or batch name.';
    if (!level) {
      const footer = $('footer');
      if (page>1) link(footer,'← Previous','/batches?'+query(page-1));
      if (rows.length) footer.append(el('strong','Page '+page+(payload.totalPages?' of '+payload.totalPages:'')));
      if (payload.hasMore ?? (page*limit<total)) link(footer,'Next →','/batches?'+query(page+1));
      if (!rows.length) link(footer,'Reset filters',start);
    }
  } catch {
    grid.replaceChildren();
    status.textContent = 'Could not load '+labels[level].toLowerCase()+'. Please try again.';
    const retry = el('button','Retry');
    retry.onclick = load;
    $('footer').replaceChildren(retry);
  } finally {
    grid.setAttribute('aria-busy','false');
  }
}
load();
