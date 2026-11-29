// Prestige Check-in (iPad at the entrance): scan the guest pass → arrived + table decided instantly.
// The table is predicted on the iPad with the same engine as the server, shown at once, then confirmed by the server.
(function () {
  const C = window.WEDDING;
  const { $, esc } = Common;
  const TOKEN_LS = 'wedding_usher_token';
  const CAM_LS = 'wedding_cam_facing';
  const S = { tables: [], guests: [], events: [], since: '', seeded: false, online: true, open: null, lastCode: '', lastAt: 0 };
  const ZONE = { vip: 'VIP', family: 'Family', general: 'Guests' };
  const SIDE = { bride: 'Bride’s side', groom: 'Groom’s side', any: '' };
  const hhmm = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kuala_Lumpur' }) : '');
  const tableById = (id) => S.tables.find((t) => t.id === id);
  const people = (n) => `${n} ${n === 1 ? 'guest' : 'guests'}`;
  if (API.DEMO) $('#demoTag').hidden = false;

  // ---------- Who am I? (paired usher iPad · admin logged in on this iPad · demo) ----------
  const adminKey = () => localStorage.getItem('wedding_admin_key') || (API.DEMO ? API.DEMO_ADMIN_KEY : '');
  const call = (action, payload = {}) => (localStorage.getItem(TOKEN_LS) ? API.usher(action, payload) : API.admin(adminKey(), action, payload));
  const needPair = () => !localStorage.getItem(TOKEN_LS) && !adminKey();

  $('#pairForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await API.call('usherPair', { code: $('#pairCode').value.trim(), name: $('#devName').value.trim(), deviceId: Common.deviceId() });
    if (!res.ok) { $('#pairErr').textContent = res.error === 'CODE_EXPIRED' ? 'This code has expired — please ask for a new one.' : 'That code is not valid.'; $('#pairErr').hidden = false; return; }
    localStorage.setItem(TOKEN_LS, res.token); localStorage.setItem('wedding_usher_name', res.name);
    $('#pair').hidden = true; sync();
  });

  // ---------- Data ----------
  async function sync() {
    try {
      const res = await call('seating');
      if (!res.ok) {
        if (res.error === 'UNAUTHORIZED') { localStorage.removeItem(TOKEN_LS); $('#pair').hidden = false; }
        return setOnline(false);
      }
      S.tables = res.tables; S.guests = res.guests;
      if (!S.seeded) { S.events = res.events || []; S.since = S.events.length ? S.events[S.events.length - 1].timestamp : ''; S.seeded = true; renderAlerts(); }
      setOnline(true); renderStats(); renderRecent();
    } catch (e) { setOnline(false); }
  }
  async function pollAlerts() {
    try {
      const res = await call('alerts', { since: S.since });
      if (!res.ok) return;
      (res.events || []).forEach((ev) => { if (!S.events.some((x) => x.id === ev.id)) { S.events.push(ev); toast(ev.text, ev.type); } });
      S.since = res.now || S.since;
      renderAlerts(); setOnline(true);
    } catch (e) { setOnline(false); }
  }
  const setOnline = (on) => { S.online = on; $('#sync').classList.toggle('off', !on); };

  // ---------- Header stats & side panels ----------
  function renderStats() {
    const occ = SeatEngine.occupancy(S.tables, S.guests);
    const inPax = S.guests.reduce((a, g) => a + (g.checkedIn ? g.arrivedPax || g.pax : 0), 0);
    const exp = S.guests.reduce((a, g) => a + (g.attending === 'yes' ? g.pax : 0), 0);
    const full = S.tables.filter((t) => occ[t.id].used >= t.seats).length;
    const vips = S.guests.filter((g) => g.vip);
    $('#sIn').textContent = exp ? `${inPax}/${exp}` : inPax;
    $('#sTables').textContent = `${full}/${S.tables.length}`;
    $('#sVip').textContent = `${vips.filter((g) => g.checkedIn).length}/${vips.length}`;
  }
  function renderRecent() {
    const list = S.guests.filter((g) => g.checkedIn).sort((a, b) => String(b.checkInTime).localeCompare(String(a.checkInTime))).slice(0, 12);
    $('#recent').innerHTML = list.length ? list.map((g) => `<li class="${g.vip ? 'vip' : ''}">${g.vip ? '<span class="tag">VIP</span>' : ''}<b>${esc(g.name)}</b>
      <span class="tb">${esc((tableById(g.table) || {}).label || '—')}</span><time>${hhmm(g.checkInTime)}</time></li>`).join('') : '<li class="empty">No arrivals yet.</li>';
  }
  function renderAlerts() {
    const list = S.events.slice(-10).reverse();
    $('#alerts').innerHTML = list.length ? list.map((e) => `<li class="${esc(e.type)}"><b>${esc(e.text)}</b><time>${hhmm(e.timestamp)}</time></li>`).join('') : '<li class="empty">No alerts.</li>';
  }
  function toast(text, type = '') {
    const el = document.createElement('div');
    el.className = 'toast k-glass k-glass-strong ' + type; el.textContent = text;
    $('#toasts').appendChild(el);
    if (type === 'vip') chime(true);
    setTimeout(() => el.remove(), type === 'vip' ? 9000 : 5000);
  }

  // ---------- Sound (soft two-tone; VIP gets a brighter chord) ----------
  let audio = null;
  function chime(vip) {
    if (!audio) return;
    const notes = vip ? [659, 880, 1175] : [784, 1047];
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(audio.destination);
      const t = audio.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.start(t); o.stop(t + 0.55);
    });
  }

  // ---------- Camera scanning (BarcodeDetector where available, jsQR otherwise) ----------
  const video = $('#video'), canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  let stream = null, facing = localStorage.getItem(CAM_LS) || 'environment', detector = null, lastScan = 0;
  if ('BarcodeDetector' in window) { try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { detector = null; } }
  async function startCamera() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      video.srcObject = stream; video.classList.toggle('mirror', facing === 'user');
      await video.play();
    } catch (e) { toast('The camera could not be opened — use “Find a guest” or a QR scanner.', 'overflow'); }
  }
  async function tick() {
    requestAnimationFrame(tick);
    if (!stream || S.open || video.readyState < 2 || Date.now() - lastScan < 140) return;
    lastScan = Date.now();
    const w = Math.min(640, video.videoWidth), h = Math.round(w * video.videoHeight / video.videoWidth);
    if (!w || !h) return;
    try {
      if (detector) {
        const codes = await detector.detect(video);
        if (codes[0]) handleCode(codes[0].rawValue);
        return;
      }
      canvas.width = w; canvas.height = h;
      ctx.drawImage(video, 0, 0, w, h);
      const qr = window.jsQR && jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      if (qr && qr.data) handleCode(qr.data);
    } catch (e) { /* keep scanning */ }
  }
  $('#flip').onclick = () => { facing = facing === 'environment' ? 'user' : 'environment'; localStorage.setItem(CAM_LS, facing); startCamera(); };
  $('#startBtn').onclick = async () => {
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audio = null; }
    try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) { /* not supported */ }
    $('#start').hidden = true;
    await startCamera();
  };
  document.addEventListener('visibilitychange', async () => {
    // iPadOS drops the wake lock when the app goes to the background — take it again on return
    if (!document.hidden && $('#start').hidden) { try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) { /* ignore */ } }
  });

  // Handheld/USB QR scanners type the code then press Enter
  let kb = '', kbAt = 0;
  document.addEventListener('keydown', (e) => {
    if (e.target && e.target.closest && e.target.closest('input, textarea, select')) return;
    const now = Date.now();
    if (now - kbAt > 80) kb = '';
    kbAt = now;
    if (e.key === 'Enter') { if (kb.length > 4) handleCode(kb); kb = ''; return; }
    if (e.key.length === 1) kb += e.key;
  });

  /** QR on the guest pass = the pass link (…guest.html?w=<wedding>&id=<guest>) */
  function parseCode(text) {
    const raw = String(text || '').trim();
    try {
      const u = new URL(raw);
      const w = u.searchParams.get('w'), id = u.searchParams.get('id');
      if (w && w !== window.TENANT) return { error: 'other' };
      if (id) return { id };
    } catch (e) { /* not a URL */ }
    return /^[rw][A-Za-z0-9]{3,20}$/.test(raw) ? { id: raw } : { error: 'unknown' };
  }
  function handleCode(text) {
    const now = Date.now();
    if (text === S.lastCode && now - S.lastAt < 4000) return; // same pass still in front of the camera
    S.lastCode = text; S.lastAt = now;
    const p = parseCode(text);
    if (p.error) return showError(p.error === 'other' ? 'This pass belongs to another wedding.' : 'QR code not recognised.');
    seatGuest(p.id);
  }

  // ---------- Seat a guest: predict → show → confirm ----------
  async function seatGuest(id, pax) {
    const g = S.guests.find((x) => x.id === id);
    const again = g && g.checkedIn && !pax;
    const n = pax || (g ? (g.checkedIn ? g.arrivedPax : g.pax) || 1 : 1);
    let predicted = null;
    if (g) predicted = again ? (tableById(g.table) ? { table: g.table, label: tableById(g.table).label, zone: tableById(g.table).zone, side: tableById(g.table).side, over: false } : null) : SeatEngine.assign(g, S.tables, S.guests, n);
    S.open = { id, pax: n, g, seat: predicted, state: 'checking', again, opened: Date.now() };
    renderCard();
    if (!again) chime(g && g.vip);
    try {
      const res = await call('seatCheckin', { id, pax: n });
      if (!S.open || S.open.id !== id) return;
      if (!res.ok) return showError(res.error === 'NOT_FOUND' ? 'This guest is not on the list.' : 'Something went wrong — please try again.');
      upsert(res.guest);
      const changed = predicted && res.seat && res.seat.table !== predicted.table;
      Object.assign(S.open, { g: res.guest, seat: res.seat, state: changed ? 'changed' : 'ok', again: !res.first && !pax });
      if (!g && !pax) chime(res.guest.vip);
      renderCard(); renderStats(); renderRecent();
      if (res.seat && res.seat.over) toast(`Table ${res.seat.label} needs ${res.seat.extra} extra chair${res.seat.extra === 1 ? '' : 's'}`, 'overflow');
    } catch (e) {
      if (S.open && S.open.id === id) { S.open.state = 'offline'; renderCard(); }
      setOnline(false);
    }
  }
  const upsert = (g) => { const i = S.guests.findIndex((x) => x.id === g.id); if (i >= 0) S.guests[i] = g; else S.guests.push(g); };

  let closeTimer = null;
  function renderCard() {
    const o = S.open, el = $('#card');
    clearTimeout(closeTimer);
    if (!o) { el.hidden = true; el.innerHTML = ''; return; }
    if (o.error) {
      el.innerHTML = `<div class="seat err k-glass k-glass-strong"><div><p class="t-lbl" style="color:var(--k-bad)">UNABLE TO CHECK IN</p><p class="g-name">${esc(o.error)}</p>
        <p class="g-meta">Use “Find a guest”, or register them as a new guest.</p></div>
        <div class="seat-foot"><span class="grow"></span><button class="k-btn" data-act="search">Find a guest</button><button class="k-gold" data-act="close">Close</button></div></div>`;
      el.hidden = false; closeTimer = setTimeout(close, 6000); return;
    }
    const g = o.g || { name: '…', side: '', vip: false }, s = o.seat;
    const t = s ? tableById(s.table) || s : null;
    const status = { checking: '<span class="spin"></span> Confirming…', ok: o.again ? `Already checked in at ${hhmm(g.checkInTime)}` : '✓ Confirmed',
      changed: `Table updated by the system → ${esc(s && s.label)}`, offline: 'No connection — please scan again' }[o.state];
    const cls = { checking: '', ok: o.again ? 'warn' : 'ok', changed: 'warn', offline: 'bad' }[o.state];
    const occ = SeatEngine.occupancy(S.tables, S.guests);
    const cols = Math.min(10, Math.max(5, Math.ceil(Math.sqrt(S.tables.length * 1.6))));
    el.innerHTML = `<div class="seat k-glass k-glass-strong ${g.vip ? 'vip' : ''}">
      ${g.vip ? '<span class="ribbon">VIP GUEST</span>' : ''}
      <div>
        <p class="t-lbl">TABLE</p>
        <p class="t-num k-goldtext">${t ? esc(t.label) : '<span class="spin" style="width:60px;height:60px;display:inline-block"></span>'}</p>
        <p class="t-zone">${t ? esc([ZONE[t.zone], SIDE[t.side]].filter(Boolean).join(' · ')) : ''}${s && s.over ? ` · <b style="color:var(--k-warn)">+${s.extra} chair${s.extra === 1 ? '' : 's'}</b>` : ''}</p>
        <p class="g-name">${esc(g.name)}</p>
        <p class="g-meta">${g.side === 'bride' ? 'Guest of the bride' : g.side === 'groom' ? 'Guest of the groom' : ''}${g.walkIn ? ' · New guest' : ''}</p>
        <div class="pax k-glass"><button data-act="pax" data-d="-1" aria-label="fewer">−</button><b>${people(o.pax)}</b><button data-act="pax" data-d="1" aria-label="more">+</button></div><br>
        <span class="status ${cls}">${status}</span>
      </div>
      <div class="map" style="--cols:${cols}">
        ${S.tables.map((x) => `<i class="${x.zone === 'vip' ? 'vipz ' : ''}${s && x.id === s.table ? 'me' : occ[x.id].used >= x.seats ? 'full' : ''}">${esc(x.label)}</i>`).join('')}
        <span class="map-cap">FLOOR PLAN · TABLE HIGHLIGHTED</span>
      </div>
      <div class="seat-foot">
        <span class="grow">${o.again ? 'Scanned again — the table stays the same.' : 'Returns to scanning automatically.'}</span>
        <button class="linkish" data-act="undo">Undo check-in</button>
        <svg class="ring" viewBox="0 0 42 42"><circle cx="21" cy="21" r="18" stroke="rgba(255,255,255,.12)"/><circle id="ringArc" cx="21" cy="21" r="18" stroke="#C9A96A" stroke-dasharray="113" stroke-dashoffset="0" transform="rotate(-90 21 21)"/></svg>
        <button class="k-gold" data-act="close">Next guest</button>
      </div>
    </div>`;
    el.hidden = false;
    if (o.state !== 'checking') countdown(o.state === 'changed' ? 10000 : 7000);
  }
  function countdown(ms) {
    const arc = $('#ringArc'), start = Date.now();
    const step = () => {
      if (!S.open || !arc.isConnected) return;
      const p = Math.min(1, (Date.now() - start) / ms);
      arc.setAttribute('stroke-dashoffset', String(113 * p));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    closeTimer = setTimeout(close, ms);
  }
  function close() { S.open = null; renderCard(); }
  function showError(msg) { S.open = { error: msg }; renderCard(); }

  $('#card').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act, o = S.open;
    if (act === 'close') return close();
    if (act === 'search') { close(); return openDrawer('searchDrawer'); }
    if (act === 'pax' && o && o.id) {
      const n = Math.min(C.maxPax || 10, Math.max(1, o.pax + Number(b.dataset.d)));
      if (n !== o.pax) seatGuest(o.id, n);
    }
    if (act === 'undo' && o && o.id) {
      if (!confirm(`Undo the check-in for ${o.g ? o.g.name : 'this guest'}?`)) return;
      const res = await call('checkin', { id: o.id, value: false });
      if (res.ok) { const g = S.guests.find((x) => x.id === o.id); if (g) Object.assign(g, { checkedIn: false, arrivedPax: 0, table: g.tablePinned ? g.table : '' }); renderStats(); renderRecent(); close(); }
    }
  });

  // ---------- Search & walk-in ----------
  function openDrawer(id) { $('#' + id).hidden = false; const f = $('#' + id).querySelector('input'); if (f) setTimeout(() => f.focus(), 50); if (id === 'searchDrawer') renderResults(); }
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { b.closest('.drawer').hidden = true; }));
  $('#openSearch').onclick = () => openDrawer('searchDrawer');
  $('#openWalkin').onclick = () => openDrawer('walkDrawer');
  function renderResults() {
    const q = $('#q').value.trim().toLowerCase(), digits = q.replace(/\D/g, '');
    const list = S.guests.filter((g) => !q || g.name.toLowerCase().includes(q) || (digits.length >= 3 && String(g.phone).replace(/\D/g, '').endsWith(digits)))
      .sort((a, b) => Number(a.checkedIn) - Number(b.checkedIn) || a.name.localeCompare(b.name)).slice(0, 40);
    $('#results').innerHTML = list.map((g) => `<button type="button" data-id="${esc(g.id)}">${g.vip ? '<span class="tag">VIP</span>' : ''}<b>${esc(g.name)}</b>
      <small>${people(g.pax)} · ${g.side === 'bride' ? 'Bride' : 'Groom'}</small>${g.checkedIn ? `<span class="in">✓ Table ${esc((tableById(g.table) || {}).label || '')}</span>` : ''}</button>`).join('')
      || '<p style="color:var(--k-mute)">No match. Register them as a new guest.</p>';
  }
  $('#q').addEventListener('input', renderResults);
  $('#results').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    $('#searchDrawer').hidden = true; $('#q').value = '';
    seatGuest(b.dataset.id);
  });
  let wPax = 1;
  $('#walkForm').addEventListener('click', (e) => {
    const b = e.target.closest('[data-wpax]'); if (!b) return;
    wPax = Math.min(C.maxPax || 10, Math.max(1, wPax + Number(b.dataset.wpax))); $('#wPax').textContent = people(wPax);
  });
  $('#walkForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target.elements, name = f.name.value.trim();
    if (!name) return f.name.focus();
    $('#walkDrawer').hidden = true;
    const cat = f.cat.value;
    S.open = { id: '', pax: wPax, g: { name, side: f.side.value, vip: cat === 'vip', walkIn: true }, seat: null, state: 'checking' };
    renderCard();
    try {
      const res = await call('seatWalkin', { name, phone: f.phone.value, side: f.side.value, pax: wPax, vip: cat === 'vip', relation: cat === 'family' ? 'family' : 'others' });
      if (!res.ok) return showError(res.error === 'INVALID' ? 'Please check the name and phone number.' : 'Something went wrong — please try again.');
      upsert(res.guest);
      S.open = { id: res.guest.id, pax: res.guest.arrivedPax, g: res.guest, seat: res.seat, state: 'ok', again: false };
      chime(res.guest.vip); renderCard(); renderStats(); renderRecent();
      e.target.reset(); wPax = 1; $('#wPax').textContent = people(1);
    } catch (err) { showError('No internet connection.'); }
  });

  // ---------- Boot ----------
  if (needPair()) $('#pair').hidden = false;
  else sync();
  requestAnimationFrame(tick);
  setInterval(() => { if (!document.hidden && !needPair()) sync(); }, 15000);
  setInterval(() => { if (!document.hidden && !needPair() && S.seeded) pollAlerts(); }, 6000);
})();
