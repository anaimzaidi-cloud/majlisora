// Multi-wedding loader. Every app page is opened as  …/app/<page>.html?w=<wedding-slug>
// 1) loads that wedding's settings (cached for instant repeat visits)  2) applies its theme
// 3) fills couple/date placeholders  4) keeps ?w on every link  5) hides features not in the plan
// 6) loads the page scripts in order, then fires 'wp-ready'.
// Also exposes window.WP helpers (date/slot formatting, config normalisation) used by the setup wizard.
(function () {
  const P = window.PLATFORM || {};
  const DAYS = { ms: ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
  const MONTHS = { ms: ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  const toMin = (hm) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
  const toHM = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

  // "13:30" -> "1.30 petang" / "1:30 PM"
  function timeMs(hm) {
    const m = toMin(hm), h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
    const part = h < 12 ? 'pagi' : h === 12 ? 'tengah hari' : h < 19 ? 'petang' : 'malam';
    return `${h > 12 ? h - 12 : h || 12}.${mm} ${part}`;
  }
  function timeEn(hm) {
    const m = toMin(hm), h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
    return `${h % 12 || 12}:${mm} ${h < 12 ? 'AM' : 'PM'}`;
  }
  function dateParts(iso) {
    const [y, mo, d] = iso.split('-').map(Number);
    const wd = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
    return { y, mo, d, wd };
  }
  const dateText = (iso) => {
    const p = dateParts(iso);
    return { ms: `${DAYS.ms[p.wd]}, ${p.d} ${MONTHS.ms[p.mo - 1]} ${p.y}`, en: `${DAYS.en[p.wd]}, ${p.d} ${MONTHS.en[p.mo - 1]} ${p.y}` };
  };
  const dateDots = (iso) => { const p = dateParts(iso); return `${String(p.d).padStart(2, '0')} · ${String(p.mo).padStart(2, '0')} · ${p.y}`; };

  // Arrival slots from start/end and slot length (minutes)
  function buildSlots(start, end, len) {
    const out = [];
    for (let m = toMin(start), i = 1; m < toMin(end) && i <= 12; m += len, i++) {
      const s = toHM(m), e = toHM(Math.min(m + len, toMin(end)));
      out.push({ id: 's' + i, start: s, end: e, label: { ms: `${timeMs(s)} – ${timeMs(e)}`, en: `${timeEn(s)} – ${timeEn(e)}` } });
    }
    return out;
  }

  const RELATIONS = [
    { id: 'family', ms: 'Keluarga', en: 'Family' }, { id: 'relatives', ms: 'Saudara-mara', en: 'Relatives' },
    { id: 'friends', ms: 'Sahabat', en: 'Friends' }, { id: 'colleagues', ms: 'Rakan Sekerja', en: 'Colleagues' },
    { id: 'neighbours', ms: 'Jiran', en: 'Neighbours' }, { id: 'others', ms: 'Lain-lain', en: 'Others' }
  ];
  const DEFAULT_CONTENT = {
    story: [],
    stations: [
      { id: 'st1', color: '', name: { ms: 'Hidangan Utama', en: 'Main Course' }, items: ['Nasi minyak', 'Ayam masak merah', 'Daging kuzi', 'Dalca sayur', 'Acar buah'] },
      { id: 'st2', color: '', name: { ms: 'Pencuci Mulut', en: 'Desserts' }, items: ['Kuih-muih tradisional', 'Buah-buahan'] },
      { id: 'st3', color: '', name: { ms: 'Minuman', en: 'Drinks' }, items: ['Air sirap', 'Teh tarik', 'Air mineral'] }
    ],
    plan: [
      { id: 'stage', kind: 'fixed', label: { ms: 'Pelamin', en: 'Dais' }, x: 33, y: 3, w: 34, h: 12 },
      { id: 'tables', kind: 'zone', label: { ms: 'Meja Tetamu', en: 'Guest Tables' }, x: 23, y: 22, w: 54, h: 58 },
      { id: 'entry', kind: 'fixed', label: { ms: 'Pintu Masuk', en: 'Entrance' }, x: 38, y: 88, w: 24, h: 9 },
      { id: 'st1', kind: 'station', x: 2, y: 22, w: 18, h: 26 },
      { id: 'st2', kind: 'station', x: 80, y: 22, w: 18, h: 26 },
      { id: 'st3', kind: 'station', x: 2, y: 54, w: 18, h: 26 }
    ]
  };

  // Turn the stored wedding settings into the full WEDDING object the app pages expect
  function normalise(raw) {
    const c = JSON.parse(JSON.stringify(raw || {}));
    const theme = (window.THEMES && THEMES.get(c.theme)) || null;
    c.groom = c.groom || { full: '', short: '' };
    c.bride = c.bride || { full: '', short: '' };
    c.groomParents = c.groomParents || { father: '', mother: '' };
    c.brideParents = c.brideParents || { father: '', mother: '' };
    c.host = c.host === 'bride' ? 'bride' : 'groom';
    c.startTime = c.startTime || '11:00';
    c.endTime = c.endTime || '16:00';
    c.slots = c.slots && c.slots.length ? c.slots : buildSlots(c.startTime, c.endTime, Number(c.slotMinutes) || 60);
    c.venue = c.venue || { name: '', address: '', mapsQuery: '' };
    c.venue.mapsQuery = c.venue.mapsQuery || [c.venue.name, c.venue.address].filter(Boolean).join(', ');
    c.defaultCapacity = Number(c.defaultCapacity) || Math.ceil((Number(c.totalPax) || 500) / c.slots.length);
    c.maxPax = Number(c.maxPax) || 10;
    c.relations = c.relations || RELATIONS;
    c.programme = c.programme && c.programme.length ? c.programme : [
      { time: c.startTime, ms: 'Ketibaan tetamu & jamuan makan', en: 'Arrival of guests & lunch' },
      { time: c.endTime, ms: 'Majlis bersurai', en: 'End of event' }
    ];
    c.contacts = c.contacts || { groom: [], bride: [] };
    c.content = { ...DEFAULT_CONTENT, ...(c.content || {}) };
    if (theme) c.content.stations = c.content.stations.map((s, i) => ({ ...s, color: s.color || [theme.c.jade, theme.c.rose, theme.c.gold, theme.c.teal][i % 4] }));
    c.music = c.music || { src: '' };
    c.hashtag = c.hashtag || '';
    c.plan = (P.LEGACY_PLANS || {})[c.plan] || c.plan || 'pro';
    const planDef = (P.PLANS || []).find((p) => p.id === c.plan);
    c.features = Object.assign({ invite: true, pass: true, album: true, hub: true, usher: true, live: true, seating: false, music: false }, planDef ? planDef.flags : {});
    // Staff screens (Usher App, music, check-in) speak English on Prestige weddings, Malay otherwise
    c.staffLang = planDef && planDef.english ? 'en' : 'ms';
    c.dateText = dateText(c.date);
    c.dateDots = dateDots(c.date);
    c.timeText = { ms: `${timeMs(c.startTime)} – ${timeMs(c.endTime)}`, en: `${timeEn(c.startTime)} – ${timeEn(c.endTime)}` };
    const pair = c.host === 'bride' ? [c.bride, c.groom] : [c.groom, c.bride];
    c.coupleText = `${pair[0].short} & ${pair[1].short}`;
    return c;
  }

  // Photos & videos live in Cloudflare R2 (backend sends src/thumb URLs) or, for older weddings, Google Drive
  const escA = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const driveThumb = (id, w) => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w${w}`;
  const media = {
    thumb: (p, w = 800) => p.dataUrl || (p.src ? (p.type === 'video' || (w <= 800 && p.thumb) ? p.thumb || '' : p.src) : driveThumb(p.fileId, w)),
    viewer: (p, w = 2000) => (p.type === 'video' && !p.dataUrl
      ? (p.src ? `<video src="${escA(p.src)}" controls playsinline autoplay></video>`
        : `<iframe src="https://drive.google.com/file/d/${encodeURIComponent(p.fileId)}/preview" allow="autoplay; fullscreen" allowfullscreen></iframe>`)
      : `<img src="${escA(media.thumb(p, w))}" alt="">`)
  };

  window.WP = { buildSlots, normalise, dateText, dateDots, timeMs, timeEn, RELATIONS, DEFAULT_CONTENT, media };

  const me = document.currentScript;
  if (!me || me.dataset.scripts === undefined) return; // helpers only (e.g. setup wizard)

  // ---------- Which wedding? ----------
  const params = new URLSearchParams(location.search);
  // On a subdomain / own domain the edge worker injects <meta name="wp-tenant" content="<slug>">
  const metaSlug = (document.querySelector('meta[name="wp-tenant"]') || {}).content || '';
  const slug = (params.get('w') || metaSlug || localStorage.getItem('wp_last_w') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 60);
  if (params.get('w')) localStorage.setItem('wp_last_w', slug);
  const demo = !P.BACKEND_URL || slug === 'demo' || params.has('demo') || slug.startsWith('demo-');
  window.TENANT = slug || 'demo';

  // Keep each wedding's browser data separate (saved RSVP, admin key, usher token, gift queue…).
  // Language and device id stay shared across weddings.
  const SHARED = ['wedding_lang', 'wedding_device_id'];
  const ns = (k) => (typeof k === 'string' && k.startsWith('wedding_') && !SHARED.includes(k) ? `${k}@${window.TENANT}` : k);
  ['getItem', 'setItem', 'removeItem'].forEach((fn) => {
    const orig = Storage.prototype[fn];
    Storage.prototype[fn] = function (k, ...rest) { return orig.call(this, ns(k), ...rest); };
  });

  // Every shared link keeps ?w (and ?demo / ?theme when previewing)
  window.tLink = function (rel) {
    const u = new URL(rel, location.href);
    u.searchParams.set('w', window.TENANT);
    ['demo', 'theme'].forEach((k) => { if (params.has(k) && !u.searchParams.has(k)) u.searchParams.set(k, params.get(k)); });
    return u.href;
  };
  const isLocal = (href) => href && !/^(https?:|mailto:|tel:|#|javascript:|data:|blob:)/i.test(href) && /(\.html(\?|#|$)|^\.\/?(\?|#|$))/.test(href);
  function fixLinks(root) {
    (root.querySelectorAll ? root.querySelectorAll('a[href]') : []).forEach((a) => {
      const h = a.getAttribute('href');
      if (isLocal(h) && !/[?&]w=/.test(h)) a.setAttribute('href', window.tLink(h));
    });
  }

  // ---------- Load settings (cache first, then refresh) ----------
  const CACHE = 'wp_cfg_' + window.TENANT;
  async function fetchConfig() {
    if (demo) {
      const local = JSON.parse(localStorage.getItem('wp_demo_tenants') || '{}')[window.TENANT];
      // Only the sample slug ("demo…") falls back to the sample wedding; unknown links show "not found"
      return local || (window.TENANT.startsWith('demo') ? P.DEMO_WEDDING : null);
    }
    const res = await (await fetch(P.BACKEND_URL + '?' + new URLSearchParams({ action: 'tenantConfig', w: window.TENANT }))).json();
    if (!res.ok) throw new Error(res.error || 'NOT_FOUND');
    localStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), c: res.config }));
    return res.config;
  }

  function fill() {
    const C = window.WEDDING;
    document.title = document.title.replace('{{couple}}', C.coupleText);
    document.querySelectorAll('body *').forEach((el) => {
      if (el.children.length === 0 && el.textContent.includes('{{couple}}')) el.textContent = el.textContent.replace('{{couple}}', C.coupleText);
    });
    document.querySelectorAll('[data-wdots]').forEach((el) => { el.textContent = C.dateDots; });
    document.querySelectorAll('[data-wdate]').forEach((el) => { el.textContent = C.dateText.en; });
    // Plan gating: elements marked data-feature="album" etc. are hidden when the plan doesn't include it
    Object.entries(C.features).forEach(([k, on]) => document.documentElement.classList.toggle('no-' + k, !on));
    // 90 days after the wedding the guest pages close; the couple's dashboard stays open so they can download everything
    if (C.expired && !/dashboard\.html$/.test(location.pathname)) {
      document.body.innerHTML = `<main class="page-main"><section class="card" style="margin-top:80px;text-align:center">
        <h2 class="section-title">${C.coupleText}</h2><p>Majlis ini telah berlangsung. Terima kasih atas doa dan kehadiran anda.</p>
        <p class="small muted">This wedding has taken place. Thank you for your wishes and for being there.</p></section></main>`;
      return false;
    }
    const need = document.body.dataset.requires;
    // Kenangan (memories-only) weddings: the main link opens the album instead of an invitation
    if (need === 'invite' && !C.features.invite && C.features.album) { location.replace(window.tLink('photos.html')); return false; }
    if (need && !C.features[need]) {
      document.body.innerHTML = `<main class="page-main"><section class="card" style="margin-top:80px;text-align:center">
        <h2 class="section-title">${C.coupleText}</h2><p>Ciri ini tidak termasuk dalam pakej majlis ini.</p>
        <p class="small muted">This feature isn't included in this wedding's plan.</p><a class="btn btn-outline" href="./">Kembali</a></section></main>`;
      return false;
    }
    return true;
  }

  function loadScripts(list) {
    return list.reduce((p, src) => p.then(() => new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src + (me.src.includes('?v=') ? '?' + me.src.split('?')[1] : '');
      s.onload = resolve; s.onerror = reject;
      document.body.appendChild(s);
    })), Promise.resolve());
  }

  const domReady = new Promise((r) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r) : r()));
  document.documentElement.classList.add('wp-loading');
  const style = document.createElement('style');
  style.textContent = ['invite', 'pass', 'album', 'hub', 'usher', 'live', 'seating', 'music'].map((f) => `html.no-${f} [data-feature~="${f}"]{display:none!important}`).join('');
  document.head.appendChild(style);

  const cached = !demo && JSON.parse(localStorage.getItem(CACHE) || 'null');
  const cfgP = cached ? Promise.resolve(cached.c) : fetchConfig();
  if (cached) fetchConfig().catch(() => {}); // refresh in the background for the next visit

  Promise.all([cfgP, domReady]).then(([cfg]) => {
    if (!cfg) throw new Error('NOT_FOUND');
    window.WEDDING = normalise(cfg);
    window.WEDDING.APPS_SCRIPT_URL = demo ? '' : P.BACKEND_URL;
    if (window.THEMES) THEMES.apply(params.get('theme') || window.WEDDING.theme);
    const ok = fill();
    document.documentElement.classList.remove('wp-loading');
    if (!ok) return;
    fixLinks(document);
    new MutationObserver((muts) => muts.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && fixLinks(n.parentNode || n))))
      .observe(document.body, { childList: true, subtree: true });
    return loadScripts(me.dataset.scripts.split(',').filter(Boolean)).then(() => document.dispatchEvent(new Event('wp-ready')));
  }).catch((err) => {
    console.error(err);
    document.documentElement.classList.remove('wp-loading');
    document.body.innerHTML = `<div style="font-family:Georgia,serif;text-align:center;padding:80px 20px">
      <h2>Jemputan tidak dijumpai</h2><p>Sila semak pautan yang anda terima.</p><p style="color:#777">Invitation not found — please check your link.</p></div>`;
  });
})();
