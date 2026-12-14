// MAJLISORA edge worker (Cloudflare Workers, free plan is enough).
//   0. /media/*  → photos & videos in Cloudflare R2 (works today on <name>.workers.dev — see "Media API" below)
// When you own your main domain (e.g. majlisora.com) it also does:
//   1. majlisora.com / www.majlisora.com       → your sales site (GitHub Pages)
//   2. <link-name>.majlisora.com         → that couple's invitation (Majlis & Majlis Pro)
//      aimansofea.com (couple's domain)  → that couple's invitation (Majlis Pro / add-on)
//   3. majlisora.com/billplz-callback       → forwards Billplz payment notices to Apps Script and answers 200 OK
//
//   4. /live/<room>  → real-time link for wedding music control (iPad → laptop at the sound system)
//
// Settings (wrangler.toml [vars]):  ORIGIN, BACKEND_URL, ROOT_DOMAIN · R2 binding MEDIA · secret MEDIA_SECRET · Durable Object LIVE
// Page map on wedding hosts:  /  /rsvp → app/index.html · /album → photos.html · /pass → guest.html
//                             /usher → kaunter.html · /dashboard → dashboard.html · /<file> → app/<file>

const ALIASES = { '/': 'index.html', '/rsvp': 'index.html', '/album': 'photos.html', '/foto': 'photos.html', '/pass': 'guest.html', '/usher': 'kaunter.html', '/dashboard': 'dashboard.html' };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    const origin = String(env.ORIGIN || '').replace(/\/$/, '');

    // 0. Media storage (R2) · live rooms (music control)
    if (url.pathname.startsWith('/media/')) return handleMedia(request, env, url);
    if (url.pathname.startsWith('/live/')) return handleLive(request, env, url);
    if (host.endsWith('.workers.dev')) return new Response('MAJLISORA edge', { headers: { 'Content-Type': 'text/plain' } });

    // 3. Billplz callback relay (Apps Script answers POSTs with a 302; Billplz wants a 200)
    if (url.pathname === '/billplz-callback' && request.method === 'POST') {
      const body = await request.text();
      ctx.waitUntil(fetch(env.BACKEND_URL, { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }));
      return new Response('OK', { status: 200 });
    }

    // 1. Main site
    if (host === env.ROOT_DOMAIN) return proxy(origin + url.pathname + url.search, request);

    // 2. Which wedding is this host?
    const slug = await resolve(host, env, ctx);
    if (!slug) return new Response(notFound(), { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

    const page = ALIASES[url.pathname.replace(/\/$/, '') || '/'];
    const path = page ? '/app/' + page
      : url.pathname === '/platform-config.js' ? '/platform-config.js'
      : '/app' + url.pathname;
    const res = await proxy(origin + path + url.search + (url.pathname === '/rsvp' ? '#rsvp' : ''), request);
    if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
    // Tell boot.js which wedding this is (no ?w= needed on these hosts)
    return new HTMLRewriter().on('head', { element(el) { el.prepend(`<meta name="wp-tenant" content="${slug}">`, { html: true }); } }).transform(res);
  }
};

async function proxy(target, request) {
  const r = await fetch(target, { method: request.method === 'HEAD' ? 'HEAD' : 'GET', cf: { cacheTtlByStatus: { '200-299': 120, '404': 0, '500-599': 0 } } });
  const h = new Headers(r.headers);
  h.delete('x-github-request-id');
  return new Response(r.body, { status: r.status, headers: h });
}

async function resolve(host, env, ctx) {
  const key = new Request('https://resolve.majlisora/' + host);
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return (await hit.text()) || null;
  let slug = '';
  try {
    const r = await fetch(`${env.BACKEND_URL}?action=resolveHost&host=${encodeURIComponent(host)}`);
    const j = await r.json();
    slug = j.ok ? j.slug : '';
  } catch (e) { /* treat as unknown */ }
  ctx.waitUntil(cache.put(key, new Response(slug, { headers: { 'Cache-Control': `max-age=${slug ? 600 : 60}` } })));
  return slug || null;
}

function notFound() {
  return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MAJLISORA</title>' +
    '<body style="font-family:Georgia,serif;text-align:center;padding:80px 20px;background:#f7f3ec;color:#141210">' +
    '<h2 style="font-weight:500">Jemputan tidak dijumpai</h2><p style="color:#6b645c">Invitation not found — please check your link.</p></body>';
}

// =====================================================================================
// Media API — photos, videos & thumbnails in Cloudflare R2 (binding: MEDIA, secret: MEDIA_SECRET).
// Uploads are authorised by a short-lived signature from Apps Script (photoInit):
//   sig = HMAC-SHA256(MEDIA_SECRET, "put|<key>|<mime>|<size>|<exp>")   (size 0 = thumbnail, max 600 KB)
//
//   PUT    /media/put?key&mime&size&exp&sig              single upload (photos, thumbnails, short videos)
//   POST   /media/mpu/create?key&mime&size&exp&sig       start multipart (large videos)  → { uploadId }
//   PUT    /media/mpu/part?…&uploadId&part=N             one part (≥ 5 MB except the last) → { partNumber, etag }
//   POST   /media/mpu/complete?…&uploadId   body {parts} finish
//   GET    /media/<key>                                  public read (Range supported for video)
//   GET    /media/stat?key        (X-Media-Secret)       { exists, size }
//   DELETE /media/obj?key         (X-Media-Secret)       remove

const KEY_RE = /^[a-z0-9-]{1,60}\/[A-Za-z0-9_-]{1,40}\.[a-z0-9]{2,5}$/;
const THUMB_MAX = 600 * 1024;
const HARD_MAX = 200 * 1024 * 1024;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, PUT, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Range, X-Media-Secret',
  'Access-Control-Expose-Headers': 'ETag, Content-Range, Content-Length',
  'Access-Control-Max-Age': '86400'
};

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const fail = (status, error) => json({ ok: false, error }, status);

async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Checks the signed upload permission; returns { key, mime, size, max } or a Response (error). */
async function authorise(q, env) {
  const key = q.get('key') || '', mime = q.get('mime') || '', size = q.get('size') || '', exp = q.get('exp') || '', sig = q.get('sig') || '';
  if (!KEY_RE.test(key) || !/^(image|video)\/[\w.+-]+$/.test(mime) || !/^\d+$/.test(size) || !/^\d+$/.test(exp)) return fail(400, 'BAD_REQUEST');
  if (Number(exp) < Date.now() / 1000) return fail(403, 'EXPIRED');
  const want = await hmacHex(env.MEDIA_SECRET, ['put', key, mime, size, exp].join('|'));
  if (!safeEqual(want, sig)) return fail(403, 'BAD_SIGNATURE');
  const max = Number(size) === 0 ? THUMB_MAX : Math.min(Number(size) + 1024, HARD_MAX);
  return { key, mime, size: Number(size), max };
}
const isAdmin = (request, env) => safeEqual(request.headers.get('X-Media-Secret') || '', env.MEDIA_SECRET || '');
const meta = (mime) => ({ httpMetadata: { contentType: mime, cacheControl: 'public, max-age=31536000, immutable' } });

async function handleMedia(request, env, url) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (!env.MEDIA || !env.MEDIA_SECRET) return fail(503, 'MEDIA_NOT_CONFIGURED');
  const path = url.pathname, q = url.searchParams;

  // ---- admin (Apps Script) ----
  if (path === '/media/stat' || path === '/media/obj') {
    if (!isAdmin(request, env)) return fail(403, 'FORBIDDEN');
    const key = q.get('key') || '';
    if (!KEY_RE.test(key)) return fail(400, 'BAD_REQUEST');
    if (path === '/media/stat' && request.method === 'GET') {
      const h = await env.MEDIA.head(key);
      return json({ ok: true, exists: !!h, size: h ? h.size : 0 });
    }
    if (path === '/media/obj' && request.method === 'DELETE') { await env.MEDIA.delete(key); return json({ ok: true }); }
    return fail(405, 'METHOD');
  }

  // ---- uploads ----
  if (path === '/media/put' && request.method === 'PUT') {
    const a = await authorise(q, env); if (a instanceof Response) return a;
    const len = Number(request.headers.get('Content-Length') || 0);
    if (!len || len > a.max) return fail(413, 'TOO_LARGE');
    await env.MEDIA.put(a.key, request.body, meta(a.mime));
    return json({ ok: true });
  }
  if (path === '/media/mpu/create' && request.method === 'POST') {
    const a = await authorise(q, env); if (a instanceof Response) return a;
    if (a.size === 0) return fail(400, 'BAD_REQUEST');
    const mpu = await env.MEDIA.createMultipartUpload(a.key, meta(a.mime));
    return json({ ok: true, uploadId: mpu.uploadId });
  }
  if (path === '/media/mpu/part' && request.method === 'PUT') {
    const a = await authorise(q, env); if (a instanceof Response) return a;
    const part = Number(q.get('part')), len = Number(request.headers.get('Content-Length') || 0);
    if (!(part >= 1 && part <= 100) || !len || len > a.max) return fail(400, 'BAD_PART');
    const mpu = env.MEDIA.resumeMultipartUpload(a.key, q.get('uploadId') || '');
    const up = await mpu.uploadPart(part, request.body);
    return json({ partNumber: up.partNumber, etag: up.etag });
  }
  if (path === '/media/mpu/complete' && request.method === 'POST') {
    const a = await authorise(q, env); if (a instanceof Response) return a;
    const body = await request.json().catch(() => ({}));
    const parts = (body.parts || []).map((p) => ({ partNumber: Number(p.partNumber), etag: String(p.etag) })).filter((p) => p.partNumber && p.etag);
    if (!parts.length) return fail(400, 'BAD_PARTS');
    const mpu = env.MEDIA.resumeMultipartUpload(a.key, q.get('uploadId') || '');
    const obj = await mpu.complete(parts);
    if (obj.size > a.max) { await env.MEDIA.delete(a.key); return fail(413, 'TOO_LARGE'); }
    return json({ ok: true, size: obj.size });
  }

  // ---- public read ----
  if (request.method === 'GET' || request.method === 'HEAD') {
    const key = decodeURIComponent(path.slice('/media/'.length));
    if (!KEY_RE.test(key)) return fail(404, 'NOT_FOUND');
    const obj = await env.MEDIA.get(key, { range: request.headers, onlyIf: request.headers });
    if (!obj) return fail(404, 'NOT_FOUND');
    const h = new Headers(CORS);
    obj.writeHttpMetadata(h);
    h.set('ETag', obj.httpEtag);
    h.set('Accept-Ranges', 'bytes');
    if (!('body' in obj) || !obj.body) return new Response(null, { status: 304, headers: h });
    if (obj.range && request.headers.has('Range')) {
      const start = obj.range.offset || 0, end = start + (obj.range.length ?? obj.size - start) - 1;
      h.set('Content-Range', `bytes ${start}-${end}/${obj.size}`);
      h.set('Content-Length', String(end - start + 1));
      return new Response(request.method === 'HEAD' ? null : obj.body, { status: 206, headers: h });
    }
    h.set('Content-Length', String(obj.size));
    return new Response(request.method === 'HEAD' ? null : obj.body, { status: 200, headers: h });
  }
  return fail(405, 'METHOD');
}

// =====================================================================================
// Live rooms — real-time link between the laptop at the sound system (Konsol Audio) and the iPads (Kawalan Muzik).
// One Durable Object per room "<wedding>-<6-digit code>". Remotes send commands → the console; the console sends
// its state (now playing, queue, moments) → every remote. The last state & library are kept so a remote that joins
// later sees everything at once. Uses the hibernation API, so an idle room costs nothing.
const ROOM_RE = /^[a-z0-9-]{3,60}-\d{6}$/;

async function handleLive(request, env, url) {
  const room = decodeURIComponent(url.pathname.slice('/live/'.length));
  if (!ROOM_RE.test(room)) return new Response('Bad room', { status: 400 });
  if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
  if (!env.LIVE) return new Response('Live rooms not configured', { status: 503 });
  return env.LIVE.get(env.LIVE.idFromName(room)).fetch(request);
}

class LiveRoom {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  async fetch(request) {
    const role = new URL(request.url).searchParams.get('role') === 'console' ? 'console' : 'remote';
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server, [role]);
    if (role === 'remote') {
      const [library, state] = await Promise.all([this.ctx.storage.get('library'), this.ctx.storage.get('state')]);
      if (library) server.send(library);
      if (state) server.send(state);
    }
    this.presence();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 300000) return;
    let m;
    try { m = JSON.parse(raw); } catch (e) { return; }
    const role = this.ctx.getTags(ws)[0];
    if (m.t === 'ping') return ws.send('{"t":"pong"}');
    if (role === 'console' && (m.t === 'state' || m.t === 'library')) {
      await this.ctx.storage.put(m.t, raw);
      this.send('remote', raw);
    } else if (role === 'remote' && m.t === 'cmd') {
      this.send('console', raw);
    }
  }

  webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch (e) { /* already closed */ } this.presence(); }
  webSocketError() { this.presence(); }

  send(tag, raw) { for (const s of this.ctx.getWebSockets(tag)) { try { s.send(raw); } catch (e) { /* gone */ } } }
  presence() {
    const msg = JSON.stringify({ t: 'presence', consoles: this.ctx.getWebSockets('console').length, remotes: this.ctx.getWebSockets('remote').length });
    for (const s of this.ctx.getWebSockets()) { try { s.send(msg); } catch (e) { /* gone */ } }
  }
}

export { handleMedia, hmacHex, handleLive, LiveRoom };
