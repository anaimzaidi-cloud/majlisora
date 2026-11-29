(function () {
  const C = window.WEDDING;
  const { $, esc } = Common;
  const TOKEN_LS = 'wedding_usher_token';
  const QUEUE_LS = 'wedding_gift_queue';     // taps not yet sent to the server (survives refresh / no signal)
  const HIST_LS = 'wedding_gift_history';    // this tablet's taps, for undo
  let rsvps = [], gifts = { stock: 0, given: 0, remaining: 0 }, serverEvents = [], pendingPhotos = 0;
  let photos = [], photoFilter = 'pending', lastLoad = 0;

  if (API.DEMO) $('#demoBanner').hidden = false;
  // ---------- Language: English on Prestige weddings, Malay otherwise ----------
  const LANG = C.staffLang === 'en' ? 'en' : 'ms';
  const TX = {
    ms: { appName: 'Aplikasi Usher', noNet: 'Tiada sambungan internet', expired: 'Kod telah tamat tempoh. Minta kod baharu.', badCode: 'Kod tidak sah.',
      unsent: 'Masih ada rekod cenderahati belum dihantar. Teruskan?', unpair: 'Nyahdaftar peranti ini sebagai petugas?',
      pending: (n) => `● ${n} rekod belum dihantar — akan dihantar automatik bila ada internet`, allSent: '✓ Semua rekod telah dihantar',
      kFix: 'pembetulan', kGift: 'cenderahati', undone: 'dibatalkan', undo: 'Batal', noRecords: 'Belum ada rekod.', plusGift: (n) => `✓ +${n} cenderahati`, fixT: (n) => `Pembetulan ${n}`,
      undoQ: (c, t) => `Batalkan rekod ${c} (${t})?`, undoneT: 'Dibatalkan',
      tIn: 'Masuk (orang)', tInSub: (n) => `RSVP dijangka ${n}`, tLeft: 'Baki cenderahati', tStock: (n) => `stok ${n}`, tRate: 'Kadar 10 minit', tEta: (n) => `stok habis ~${n} min`, tPer: 'orang / 10 min',
      tCur: 'Slot semasa', tInExp: 'masuk / dijangka', tBefore: 'majlis belum bermula', tAfter: 'majlis tamat', tNext: 'Slot seterusnya', tIn2: (n) => ` · dalam ${n} min`,
      tPhotos: 'Foto menunggu', tPhotosSub: 'tekan tab Foto', legend: 'Hijau = masuk · Kelabu = dijangka (RSVP)', updated: (t) => `Dikemas kini ${t}`,
      table: 'Meja', show: 'Papar', hide: 'Sembunyi', restore: 'Kembalikan', noPending: 'Tiada foto menunggu kelulusan.', noPhotos: 'Tiada foto.', failed: 'Gagal — cuba lagi',
      shown: '✓ Dipaparkan di skrin', hiddenT: 'Disembunyikan', restored: 'Dikembalikan', done: 'Selesai',
      type2: 'Taip sekurang-kurangnya 2 huruf / nombor.', slot: 'slot', people: (n) => `${n} orang`, notComing: 'tidak hadir', sendAlbum: 'Hantar pautan album',
      noMatch: 'Tiada rekod. Tidak mengapa — beri cenderahati seperti biasa.', fillName: 'Isi nama (dan nombor telefon yang sah jika ada).', recorded: 'Direkod',
      sendWa: 'Hantar Pautan Album (WhatsApp)',
      wa: (g) => `Assalamualaikum ${g.name}, terima kasih kerana hadir ke Majlis Walimatul Urus ${C.groom.short} & ${C.bride.short}.\n\nAlbum, menu & aturcara majlis:\n${Common.link('photos.html')}` },
    en: { appName: 'Usher App', noNet: 'No internet connection', expired: 'This code has expired — please ask for a new one.', badCode: 'That code is not valid.',
      unsent: 'Some door-gift records have not been sent yet. Continue?', unpair: 'Unpair this device from the usher team?',
      pending: (n) => `● ${n} ${n === 1 ? 'record' : 'records'} waiting — sent automatically when online`, allSent: '✓ All records sent',
      kFix: 'correction', kGift: 'door gifts', undone: 'undone', undo: 'Undo', noRecords: 'No records yet.', plusGift: (n) => `✓ +${n} door gift${n == 1 ? '' : 's'}`, fixT: (n) => `Correction ${n}`,
      undoQ: (c, t) => `Undo the record ${c} (${t})?`, undoneT: 'Undone',
      tIn: 'Guests in', tInSub: (n) => `${n} expected (RSVP)`, tLeft: 'Door gifts left', tStock: (n) => `of ${n} in stock`, tRate: 'Last 10 minutes', tEta: (n) => `stock runs out in ~${n} min`, tPer: 'guests / 10 min',
      tCur: 'Current slot', tInExp: 'in / expected', tBefore: 'the reception has not started', tAfter: 'the reception has ended', tNext: 'Next slot', tIn2: (n) => ` · in ${n} min`,
      tPhotos: 'Photos waiting', tPhotosSub: 'open the Photos tab', legend: 'Green = arrived · Grey = expected (RSVP)', updated: (t) => `Updated ${t}`,
      table: 'Table', show: 'Show', hide: 'Hide', restore: 'Restore', noPending: 'No photos waiting for approval.', noPhotos: 'No photos.', failed: 'Failed — please try again',
      shown: '✓ Showing on the hall screen', hiddenT: 'Hidden', restored: 'Restored', done: 'Done',
      type2: 'Type at least 2 letters or digits.', slot: 'slot', people: (n) => `${n} ${n == 1 ? 'guest' : 'guests'}`, notComing: 'not attending', sendAlbum: 'Send the album link',
      noMatch: 'No record — that’s fine, give the door gift as usual.', fillName: 'Enter a name (and a valid phone number, if any).', recorded: 'Recorded',
      sendWa: 'Send the album link (WhatsApp)',
      wa: (g) => `Hello ${g.name}, thank you for celebrating the wedding of ${C.groom.short} & ${C.bride.short} with us.\n\nThe album, menu & programme:\n${Common.link('photos.html')}`,
      // static labels
      headIn: 'guests in', headLeft: 'door gifts left', pairT: 'Register this device', pairP: 'Ask the couple or the event manager for a 6-digit code (Dashboard → Settings → Usher devices).',
      devName: 'Device name', devNameP: 'e.g. Main Entrance', code6: '6-digit code', pairB: 'Register device',
      tabGift: 'Door gifts', tabStatus: 'Status', tabPhotos: 'Photos', tabMusic: 'Music', tabSearch: 'Search', tabNew: '+ New',
      giftHint: 'Give <b>one door gift per guest</b>, then tap the <b>number of people</b> in the group.', bigGroup: 'Large group:', record: 'Record',
      recent: 'Latest records (this device)', fix: 'Correction:', bySlot: 'By slot', fPending: 'Waiting', fShown: 'On screen', fHidden: 'Hidden',
      searchP: 'Name or phone number…', newHint: 'Optional — only if the guest would like the album link on WhatsApp. Door gifts are still recorded on the Door gifts tab.',
      name: 'Name', phone: 'Phone number', guestOf: 'Guest of', groom: 'Groom', bride: 'Bride', count: 'Number of guests', register: 'Register', logout: 'Unpair this device' }
  };
  const tr = (k, ...a) => { const v = TX[LANG][k] ?? TX.ms[k]; return typeof v === 'function' ? v(...a) : v; };
  document.documentElement.lang = LANG;
  if (LANG === 'en') {
    document.title = document.title.replace('Aplikasi Usher', 'Usher App');
    document.querySelectorAll('[data-i]').forEach((el) => { if (TX.en[el.dataset.i]) el.textContent = TX.en[el.dataset.i]; });
    document.querySelectorAll('[data-ih]').forEach((el) => { if (TX.en[el.dataset.ih]) el.innerHTML = TX.en[el.dataset.ih]; });
    document.querySelectorAll('[data-ip]').forEach((el) => { if (TX.en[el.dataset.ip]) el.placeholder = TX.en[el.dataset.ip]; });
  }
  const insL = (o) => (o ? (LANG === 'en' ? o.en : o.ms) || o.ms : '');
  const truthy = (v) => v === true || v === 'TRUE' || v === 'true';
  const slotShort = (id) => (C.slots.find((s) => s.id === id) || {}).start || '';
  const hhmm = (iso) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kuala_Lumpur' });
  const toast = (m) => { const el = $('#toast'); el.textContent = m; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2200); };
  const waNum = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('0') ? '6' + d : d; };
  const waLink = (g) => `https://wa.me/${waNum(g.phone)}?text=${encodeURIComponent(tr('wa', g))}`;

  // ---------- Pairing & data ----------
  const showPair = () => { $('#app').hidden = true; $('#login').hidden = false; };
  async function load(silent) {
    try {
      const res = await API.usher('usherData');
      if (!res.ok) {
        if (res.error === 'UNAUTHORIZED') { localStorage.removeItem(TOKEN_LS); showPair(); }
        return false;
      }
      rsvps = res.rsvps.map((r) => ({ ...r, checkedIn: truthy(r.checkedIn), walkIn: truthy(r.walkIn) }));
      gifts = res.gifts || gifts;
      serverEvents = res.giftEvents || [];
      pendingPhotos = res.pendingPhotos || 0;
      lastLoad = Date.now();
      $('#login').hidden = true; $('#app').hidden = false;
      $('#usherName').textContent = localStorage.getItem('wedding_usher_name') || tr('appName');
      renderAll();
      return true;
    } catch (e) { console.error(e); if (!silent) toast(tr('noNet')); return false; }
  }
  const pairParam = Common.params.get('pair');
  if (pairParam) $('#pairCode').value = pairParam.replace(/\D/g, '').slice(0, 6);
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#loginErr');
    err.hidden = true;
    const res = await API.call('usherPair', { code: $('#pairCode').value.trim(), name: $('#devName').value.trim(), deviceId: Common.deviceId() });
    if (!res.ok) { err.textContent = res.error === 'CODE_EXPIRED' ? tr('expired') : tr('badCode'); err.hidden = false; return; }
    localStorage.setItem(TOKEN_LS, res.token);
    localStorage.setItem('wedding_usher_name', res.name);
    history.replaceState(null, '', location.pathname + (API.DEMO ? '?demo' : ''));
    load();
  });
  $('#logout').onclick = (e) => {
    e.preventDefault();
    if (queue().length && !confirm(tr('unsent'))) return;
    if (!confirm(tr('unpair'))) return;
    localStorage.removeItem(TOKEN_LS); localStorage.removeItem('wedding_usher_name'); location.reload();
  };

  // ---------- Tabs ----------
  let tab = 'gift';
  document.querySelectorAll('.k-tabs button').forEach((b) => b.addEventListener('click', () => {
    tab = b.dataset.tab;
    document.querySelectorAll('.k-tabs button').forEach((x) => x.classList.toggle('active', x === b));
    document.querySelectorAll('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== tab));
    if (tab === 'search') $('#q').focus();
    if (tab === 'photos') loadPhotos();
    if (tab === 'status') renderStatus();
    if (tab === 'music') mountMusic();
  }));

  // ---------- Gift pad (offline-first, with history & undo) ----------
  const queue = () => JSON.parse(localStorage.getItem(QUEUE_LS) || '[]');
  const setQueue = (q) => localStorage.setItem(QUEUE_LS, JSON.stringify(q));
  const hist = () => JSON.parse(localStorage.getItem(HIST_LS) || '[]');
  const setHist = (h) => localStorage.setItem(HIST_LS, JSON.stringify(h.slice(-200)));
  const pendingSum = () => queue().reduce((a, e) => a + e.count, 0);
  const eventId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  let syncing = false, syncFailed = false;

  function logGift(count, kind = 'tap', undoOf = '') {
    const e = { id: eventId(), ts: new Date().toISOString(), count };
    setQueue([...queue(), e]);
    setHist([...hist(), { ...e, kind, undoOf, undone: false }]);
    if (navigator.vibrate) navigator.vibrate(25);
    renderGifts();
    sync();
    return e;
  }

  function renderGifts() {
    const given = gifts.given + pendingSum();
    $('#headDoor').textContent = given;
    $('#headLeft').textContent = gifts.stock - given;
    $('#headLeft').parentElement.classList.toggle('low', gifts.stock > 0 && gifts.stock - given <= Math.max(20, gifts.stock * 0.1));
    const n = queue().length;
    $('#syncDot').className = 'k-sync ' + (n ? (syncFailed ? 'bad' : 'wait') : 'ok');
    $('#syncState').textContent = n ? tr('pending', n) : tr('allSent');
    const rows = hist().slice().reverse().filter((h) => h.kind !== 'undo').slice(0, 12);
    $('#history').innerHTML = rows.map((h) => `
      <li class="${h.undone ? 'undone' : ''}">
        <span class="k-h-time">${hhmm(h.ts)}</span>
        <span class="k-h-count">${h.count > 0 ? '+' : ''}${h.count}</span>
        <span class="k-h-kind">${h.kind === 'fix' ? tr('kFix') : tr('kGift')}</span>
        ${h.undone ? `<span class="k-h-undone">${tr('undone')}</span>` : `<button type="button" class="k-undo" data-undo="${h.id}">${tr('undo')}</button>`}
      </li>`).join('') || `<li class="muted">${tr('noRecords')}</li>`;
  }

  async function sync() {
    if (syncing || !queue().length) return;
    syncing = true;
    try {
      const batch = queue();
      const res = await API.usher('giftLog', { events: batch });
      if (res.ok) {
        const sent = new Set(batch.map((e) => e.id));
        setQueue(queue().filter((e) => !sent.has(e.id)));
        gifts = res.gifts;
        serverEvents = serverEvents.concat(batch.map((e) => ({ timestamp: e.ts, count: e.count })));
        syncFailed = false;
      } else if (res.error === 'UNAUTHORIZED') { localStorage.removeItem(TOKEN_LS); showPair(); }
    } catch (e) { syncFailed = true; }
    syncing = false;
    renderGifts();
    if (tab === 'status') renderStatus();
  }

  $('#giftPad').addEventListener('click', (e) => {
    const b = e.target.closest('[data-n]');
    if (!b) return;
    logGift(Number(b.dataset.n));
    toast(tr('plusGift', b.dataset.n));
  });
  $('[data-panel="gift"]').addEventListener('click', (e) => {
    const m = e.target.closest('[data-more]');
    if (m) $('#giftMore').value = Math.min(50, Math.max(9, Number($('#giftMore').value) + Number(m.dataset.more)));
    if (e.target.id === 'giftMoreBtn') { logGift(Number($('#giftMore').value)); toast(tr('plusGift', $('#giftMore').value)); }
    const f = e.target.closest('[data-fix]');
    if (f) { logGift(Number(f.dataset.fix), 'fix'); toast(tr('fixT', `${Number(f.dataset.fix) > 0 ? '+' : ''}${f.dataset.fix}`)); }
    const u = e.target.closest('[data-undo]');
    if (u) {
      const h = hist().find((x) => x.id === u.dataset.undo);
      if (!h || h.undone) return;
      if (!confirm(tr('undoQ', `${h.count > 0 ? '+' : ''}${h.count}`, hhmm(h.ts)))) return;
      setHist(hist().map((x) => (x.id === h.id ? { ...x, undone: true } : x)));
      logGift(-h.count, 'undo', h.id);
      toast(tr('undoneT'));
    }
  });
  window.addEventListener('online', sync);
  setInterval(sync, 5000);

  // ---------- Status: live insights for quick decisions ----------
  function renderStatus() {
    const local = queue().map((e) => ({ timestamp: e.ts, count: e.count }));
    const giv = gifts.given + pendingSum();
    const ins = Insights.compute({ rsvps, gifts: { stock: gifts.stock, given: giv, remaining: gifts.stock - giv }, giftEvents: serverEvents.concat(local), pendingPhotos });
    const badAlerts = ins.alerts.filter((a) => a.level === 'warn' || a.level === 'danger').length;
    $('#alertBadge').textContent = badAlerts; $('#alertBadge').hidden = !badAlerts;
    $('#alerts').innerHTML = ins.alerts.map((a) => `<div class="k-alert ${a.level}">${esc(insL(a))}</div>`).join('');
    const cur = ins.current ? ins.bySlot[ins.current.id] : null;
    const nxt = ins.next ? ins.bySlot[ins.next.id] : null;
    const tile = (label, value, sub = '', cls = '') => `<div class="k-tile ${cls}"><span>${label}</span><b>${value}</b><small>${sub}</small></div>`;
    $('#tiles').innerHTML = [
      tile(tr('tIn'), ins.door, tr('tInSub', ins.expectedTotal)),
      tile(tr('tLeft'), ins.remaining, tr('tStock', ins.stock), ins.remaining <= Math.max(20, ins.stock * 0.1) ? 'low' : ''),
      tile(tr('tRate'), ins.rate10, ins.etaMin !== null ? tr('tEta', ins.etaMin) : tr('tPer')),
      cur ? tile(tr('tCur'), `${cur.door} / ${cur.expected}`, `${insL(ins.current.label)} · ${tr('tInExp')}`) : tile(tr('tCur'), '—', ins.phase === 'before' ? tr('tBefore') : tr('tAfter')),
      nxt ? tile(tr('tNext'), nxt.expected, `${insL(ins.next.label)}${ins.minsToNext !== null ? tr('tIn2', ins.minsToNext) : ''}`) : tile(tr('tNext'), '—', ''),
      tile(tr('tPhotos'), ins.pendingPhotos, tr('tPhotosSub'), ins.pendingPhotos ? 'attn' : '')
    ].join('');
    $('#slotBars').innerHTML = C.slots.map((s) => {
      const b = ins.bySlot[s.id], max = Math.max(b.expected, b.door, 1);
      const isCur = ins.current && ins.current.id === s.id;
      return `<div class="k-bar ${isCur ? 'cur' : ''}">
        <span class="k-bar-label">${esc(s.start)}–${esc(s.end)}</span>
        <div class="k-bar-track"><i class="exp" style="width:${(b.expected / max) * 100}%"></i><i class="door" style="width:${(b.door / max) * 100}%"></i></div>
        <span class="k-bar-val"><b>${b.door}</b> / ${b.expected}</span>
      </div>`;
    }).join('') + `<p class="small muted">${tr('legend')}</p>`;
    $('#statusUpdated').textContent = tr('updated', new Date(lastLoad || Date.now()).toLocaleTimeString('en-GB', { timeZone: 'Asia/Kuala_Lumpur' }));
  }

  // ---------- Photos: approve what appears on the hall screen ----------
  const thumb = WP.media.thumb;
  async function loadPhotos() {
    try {
      const res = await API.usher('photosAdmin');
      if (!res.ok) return;
      photos = res.photos.filter((p) => p.fileId).sort((a, b) => String(b.uploaded || b.timestamp).localeCompare(String(a.uploaded || a.timestamp)));
      pendingPhotos = photos.filter((p) => p.status === 'pending').length;
      renderPhotos();
    } catch (e) { toast(tr('noNet')); }
  }
  function renderPhotos() {
    $('#photoBadge').textContent = pendingPhotos; $('#photoBadge').hidden = !pendingPhotos;
    document.querySelectorAll('#photoFilter button').forEach((b) => b.classList.toggle('active', b.dataset.f === photoFilter));
    const list = photos.filter((p) => p.status === photoFilter);
    $('#photoGrid').innerHTML = list.map((p) => `
      <div class="k-photo">
        <button type="button" class="k-photo-img" data-view="${esc(p.id)}"><img loading="lazy" src="${esc(thumb(p, 400))}" alt="" onerror="this.style.visibility='hidden'">${p.type === 'video' ? '<span class="play">▶</span>' : ''}</button>
        <div class="k-photo-meta"><b>${esc(p.name)}</b>${p.table ? ` · ${tr('table')} ${esc(p.table)}` : ''}${p.caption ? `<small>${esc(p.caption)}</small>` : ''}</div>
        <div class="k-photo-act">
          ${p.status !== 'approved' ? `<button class="btn btn-primary btn-sm" data-ps="approved" data-pid="${esc(p.id)}">${tr('show')}</button>` : ''}
          ${p.status !== 'hidden' ? `<button class="btn btn-outline btn-sm" data-ps="hidden" data-pid="${esc(p.id)}">${tr('hide')}</button>` : ''}
          ${p.status === 'hidden' ? `<button class="btn btn-outline btn-sm" data-ps="pending" data-pid="${esc(p.id)}">${tr('restore')}</button>` : ''}
        </div>
      </div>`).join('') || `<p class="muted">${photoFilter === 'pending' ? tr('noPending') : tr('noPhotos')}</p>`;
  }
  $('#photoFilter').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { photoFilter = b.dataset.f; renderPhotos(); } });
  document.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-ps]');
    if (s) {
      s.disabled = true;
      const res = await API.usher('setPhotoStatus', { id: s.dataset.pid, status: s.dataset.ps });
      if (!res.ok) { s.disabled = false; return toast(tr('failed')); }
      const p = photos.find((x) => x.id === s.dataset.pid);
      const prev = p.status; p.status = s.dataset.ps;
      pendingPhotos = photos.filter((x) => x.status === 'pending').length;
      renderPhotos();
      toast(s.dataset.ps === 'approved' ? tr('shown') : s.dataset.ps === 'hidden' ? tr('hiddenT') : tr('restored'));
      showUndoPhoto(p.id, prev);
    }
    const v = e.target.closest('[data-view]');
    if (v) {
      const p = photos.find((x) => x.id === v.dataset.view);
      $('#lbBody').innerHTML = WP.media.viewer(p, 1600);
      $('#lightbox').hidden = false;
    }
  });
  // Undo for photo decisions: a toast-style bar for 6 seconds
  function showUndoPhoto(id, prev) {
    const el = $('#toast');
    el.innerHTML = `${tr('done')} · <button type="button" class="k-undo" id="photoUndo">${tr('undo')}</button>`;
    el.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 6000);
    $('#photoUndo').onclick = async () => {
      const res = await API.usher('setPhotoStatus', { id, status: prev });
      if (res.ok) { photos.find((x) => x.id === id).status = prev; pendingPhotos = photos.filter((x) => x.status === 'pending').length; renderPhotos(); toast(tr('undoneT')); }
    };
  }
  $('#lbClose').onclick = () => { $('#lightbox').hidden = true; $('#lbBody').innerHTML = ''; };

  // ---------- Search ----------
  function renderResults() {
    const q = $('#q').value.trim().toLowerCase();
    const digits = q.replace(/\D/g, '').replace(/^60/, '0');
    if (q.length < 2) { $('#results').innerHTML = `<p class="muted small">${tr('type2')}</p>`; return; }
    const list = rsvps.filter((r) => r.attending === 'yes' || r.checkedIn || r.reconfirm === 'no')
      .filter((r) => r.name.toLowerCase().includes(q) || (digits.length >= 3 && String(r.phone).includes(digits)))
      .sort((a, b) => a.name.localeCompare(b.name)).slice(0, 15);
    $('#results').innerHTML = list.map((r) => `
      <div class="k-card">
        <div class="k-info"><b>${esc(r.name)}</b>
          <small>${esc(r.phone || '—')}${r.slot ? ` · ${tr('slot')} ` + slotShort(r.slot) : ''} · ${tr('people', r.pax)}${r.walkIn ? ' · walk-in' : ''}${r.reconfirm === 'no' ? ' · ' + tr('notComing') : ''}</small></div>
        <div class="k-actions">${r.attending === 'yes' ? '<span class="k-pax">✓ RSVP</span>' : `<span class="k-gift">${tr('notComing')}</span>`}
          ${r.phone ? `<a class="k-wa" href="${esc(waLink(r))}" target="_blank" rel="noopener" title="${tr('sendAlbum')}">WA</a>` : ''}</div>
      </div>`).join('') || `<p class="muted">${tr('noMatch')}</p>`;
  }
  $('#q').addEventListener('input', renderResults);

  // ---------- New guest (optional) ----------
  const W = $('#walkForm').elements;
  Common.attachPhone(W.phone);
  $('#walkForm').addEventListener('click', (e) => {
    const s = e.target.closest('[data-step]');
    if (s) W.pax.value = Math.min(C.maxPax, Math.max(1, Number(W.pax.value) + Number(s.dataset.step)));
  });
  $('#walkForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#walkErr');
    const phone = W.phone.value.trim() ? Common.phoneValue(W.phone) : '';
    if (!W.name.value.trim() || (phone && phone.length < 9)) { err.textContent = tr('fillName'); err.hidden = false; return; }
    err.hidden = true;
    const btn = $('#walkForm button[type=submit]'); btn.disabled = true;
    try {
      const res = await API.usher('adminWalkin', { name: W.name.value.trim(), phone, side: W.side.value, pax: Number(W.pax.value) });
      if (!res.ok) { err.textContent = tr('failed'); err.hidden = false; return; }
      const g = { ...res.guest, phone };
      const i = rsvps.findIndex((r) => r.id === g.id);
      if (i >= 0) Object.assign(rsvps[i], g); else rsvps.push({ ...g, attending: 'yes' });
      $('#walkForm').hidden = true; $('#walkDone').hidden = false;
      $('#walkDone').innerHTML = `
        <div class="success">
          <div class="tick"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div>
          <h2 class="section-title">${esc(g.name)}</h2><p>${tr('recorded')} · <b>${tr('people', g.arrivedPax || g.pax)}</b></p>
        </div>
        ${phone ? `<a class="btn btn-primary btn-block btn-big" href="${esc(waLink(g))}" target="_blank" rel="noopener">${tr('sendWa')}</a>` : ''}
        <button class="btn btn-outline btn-block btn-big" id="nextWalk">${tr('done')}</button>`;
    } catch (e2) { err.textContent = tr('noNet'); err.hidden = false; }
    finally { btn.disabled = false; }
  });
  $('#walkDone').addEventListener('click', (e) => {
    if (e.target.id !== 'nextWalk') return;
    $('#walkForm').reset(); W.pax.value = 1;
    $('#walkDone').hidden = true; $('#walkForm').hidden = false;
  });

  // ---------- Music: any usher can take over from the floor manager ----------
  let music = null;
  function mountMusic() {
    if (music || !C.features.music) return;
    music = MusicRemote.mount($('#music'), { lang: LANG, embed: true,
      autoCode: async () => { const r = await API.usher('musicCode'); return r && r.ok ? r.code : ''; } });
  }

  function renderAll() {
    renderGifts(); renderResults(); renderStatus();
    $('#photoBadge').textContent = pendingPhotos; $('#photoBadge').hidden = !pendingPhotos;
  }

  // ---------- Boot ----------
  if (API.usherToken()) load(true).then(sync);
  else showPair();
  setInterval(() => {
    if ($('#app').hidden || document.hidden) return;
    load(true);
    if (tab === 'photos') loadPhotos();
  }, 30000);
})();
