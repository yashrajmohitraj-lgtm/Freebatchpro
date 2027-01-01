const base = 'https://studybatchpro.ai.studio/api/';
const cors = { 'Access-Control-Allow-Origin': '*' };

function fail(status, error, extra = {}) {
  return Response.json({ success: false, error }, {
    status, headers: { ...cors, 'Cache-Control': 'no-store', ...extra }
  });
}

export async function onRequest({ request, waitUntil }) {
  if (request.method !== 'GET') return fail(405, 'GET only', { Allow: 'GET' });

  const url = new URL(request.url);
  const path = url.pathname.slice('/api/'.length);
  // Reject encoded separators and double encoding before forwarding the path.
  if (!url.pathname.startsWith('/api/') || !/^(pw\/|resolve-stream|pdf-proxy)/.test(path)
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
    upstream = await fetch(base + path + url.search, {
      method: 'GET',
      redirect: 'manual',
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36'
      }
    });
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
