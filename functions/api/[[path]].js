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
  if (!raw.ok) return raw;
  const payload = await raw.json();
  if (payload.success === false || !Array.isArray(payload.data)) return fail(502,'Invalid course response');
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
    if (!match || !available(match.data)) return fail(403,'Playback unavailable');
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

function fail(status, error, extra = {}) {
  return Response.json({ success: false, error }, {
    status, headers: { ...cors, 'Cache-Control': 'no-store', ...extra }
  });
}

export async function onRequest({ request, waitUntil }) {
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
  const cache = stream ? null : caches.default;
  const key = new Request(request.url);
  if (cache) {
    const hit = await cache.match(key).catch(() => undefined);
    if (hit) return hit;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  let upstream;
  try {
    const options = {
      method: 'GET',
      redirect: 'manual',
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36'
      }
    };
    upstream = nt ? await nextToppers(path,url.searchParams,options)
      : await fetch(base + path + url.search, options);
  } catch {
    return controller.signal.aborted
      ? fail(504, 'Upstream timed out')
      : fail(502, 'Upstream unavailable');
  } finally {
    clearTimeout(timer);
  }

  const type = upstream.headers.get('Content-Type') || 'application/octet-stream';
  const cacheable = cache && upstream.ok && upstream.status !== 206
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
  for (const name of ['Content-Disposition', 'Content-Range', 'Accept-Ranges']) {
    if (upstream.headers.has(name)) headers.set(name, upstream.headers.get(name));
  }
  const response = new Response(upstream.body, {
    status: upstream.status, statusText: upstream.statusText, headers
  });
  if (cacheable) waitUntil(cache.put(key, response.clone()).catch(() => {}));
  return response;
}
