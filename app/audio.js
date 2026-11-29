// Konsol Audio — runs on the laptop connected to the sound system. Plays music files from this laptop
// (nothing is uploaded) and obeys the iPads (Kawalan Muzik) through the live link.
(function () {
  const C = window.WEDDING;
  const { $, esc } = Common;
  const MOMENTS = [
    { id: 'arrive', ms: 'Ketibaan tetamu', en: 'Guests arriving' },
    { id: 'groom', ms: 'Ketibaan pengantin', en: 'Couple’s entrance' },
    { id: 'sanding', ms: 'Persandingan & merenjis', en: 'Bersanding & merenjis' },
    { id: 'beradab', ms: 'Makan beradab', en: 'Makan beradab' },
    { id: 'cake', ms: 'Potong kek', en: 'Cake cutting' },
    { id: 'photo', ms: 'Sesi bergambar', en: 'Photo session' },
    { id: 'bye', ms: 'Bersurai', en: 'Farewell' }
  ];
  const XF_MS = 4000, DUCK = 0.22;
  const S = { tracks: [], byId: {}, queue: [], history: [], now: null, playing: false, vol: 0.85, duck: false, xf: true, moments: JSON.parse(localStorage.getItem('wedding_music_moments') || '{}') };
  const fmt = (s) => (isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
  const toast = (m) => { const el = $('#toast'); el.textContent = m; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2400); };
  if (API.DEMO) $('#demoTag').hidden = false;
  // ---------- Language: English on Prestige weddings, Malay otherwise ----------
  const LANG = C.staffLang === 'en' ? 'en' : 'ms';
  const TX = {
    ms: { tStart: 'Tekan “Mulakan Konsol” dahulu', tPick: 'Pilih folder muzik dahulu', tEmpty: 'Senarai seterusnya kosong', tFading: 'Muzik sedang diperlahankan…',
      tNoMoment: 'Tiada lagu untuk detik ini — pilih di “Detik majlis”', tReady: (n) => `${n} lagu sedia`, tNext: (x) => 'Seterusnya: ' + x, reconnect: (n) => `Sambung semula folder “${n}”`,
      remotes: (n) => `${n} peranti bersambung`, online: 'Dalam talian · menunggu iPad', offline: 'Tiada sambungan — mencuba semula…', tNewCode: 'Kod baharu — peranti lain akan bersambung semula',
      ready: 'Sedia — tekan ▶', pickFirst: 'Pilih folder muzik untuk bermula', speech: 'MOD UCAPAN', playing: 'DIMAINKAN', paused: 'DIJEDA', songs: (n) => `${n} lagu`, empty: 'Kosong.',
      choose: '— pilih lagu —', play: '▶ Main', next: 'Seterusnya', noMatch: 'Tiada padanan.', shuffled: 'Senarai dirawakkan' },
    en: { tStart: 'Press “Start Console” first', tPick: 'Choose a music folder first', tEmpty: 'The queue is empty', tFading: 'Fading the music out…',
      tNoMoment: 'No song for this moment — choose one under “Programme moments”', tReady: (n) => `${n} songs ready`, tNext: (x) => 'Up next: ' + x, reconnect: (n) => `Reconnect folder “${n}”`,
      remotes: (n) => `${n} ${n === 1 ? 'device' : 'devices'} connected`, online: 'Online · waiting for a tablet', offline: 'No connection — retrying…', tNewCode: 'New code — other devices will reconnect',
      ready: 'Ready — press ▶', pickFirst: 'Choose a music folder to begin', speech: 'SPEECH MODE', playing: 'PLAYING', paused: 'PAUSED', songs: (n) => `${n} songs`, empty: 'Empty.',
      choose: '— choose a song —', play: '▶ Play', next: 'Up next', noMatch: 'No match.', shuffled: 'Queue shuffled',
      brand: 'AUDIO CONSOLE', brandT: 'Audio Console', now: 'Now playing', volume: 'Volume', speechB: '🎤 Speech mode', fade: 'Fade out', shuffle: 'Shuffle',
      codeFor: 'Code for tablets', codeHint: 'Scan the QR, or open Music Control and enter the code. Usher tablets connect by themselves.', newCode: 'New code',
      moments: 'Programme moments', momentsHint: 'press ▶ on a tablet or here', upnext: 'Up next', library: 'Music library', pickDir: 'Choose music folder', pickFiles: 'Choose files',
      search: 'Search songs…', libHint: 'Music plays straight from this laptop — nothing is uploaded. MP3, M4A, WAV, AAC.',
      startP: 'Connect this laptop to the sound system (audio cable, HDMI or Bluetooth). Keep it plugged in and turn off sleep mode, then press the button below.',
      startB: 'Start Console', lockT: 'Access required', lockP: 'Sign in to the wedding dashboard on this laptop, or pair it as an usher device (Dashboard → Settings → Usher devices).' }
  };
  const tr = (k, ...a) => { const v = TX[LANG][k] ?? TX.ms[k]; return typeof v === 'function' ? v(...a) : v; };
  const label = (m) => (LANG === 'en' ? m.en : m.ms);
  document.documentElement.lang = LANG;
  if (LANG === 'en') {
    document.querySelectorAll('[data-i]').forEach((el) => { const v = TX.en[el.dataset.i === 'speech' ? 'speechB' : el.dataset.i]; if (v) el.textContent = v; });
    document.querySelectorAll('[data-ip]').forEach((el) => { el.placeholder = TX.en[el.dataset.ip]; });
  }

  // ---------- Who may run the console (dashboard login or a paired usher device) ----------
  async function allowed() {
    if (API.DEMO) return true;
    const key = localStorage.getItem('wedding_admin_key');
    const res = localStorage.getItem('wedding_usher_token') ? await API.usher('usherWhoami') : key ? await API.admin(key, 'usherWhoami') : { ok: false };
    return !!res.ok;
  }

  // ---------- Decks: two <audio> elements for smooth crossfades ----------
  const decks = [$('#deckA'), $('#deckB')].map((el) => ({ el, gain: 0, target: 0, from: 0, t0: 0, dur: 0, url: '', track: null }));
  let active = 0;
  const level = () => S.vol * (S.duck ? DUCK : 1);
  function rampTo(d, target, ms) { d.from = d.gain; d.target = target; d.t0 = performance.now(); d.dur = ms; }
  function frame(now) {
    decks.forEach((d) => {
      if (d.dur) { const p = Math.min(1, (now - d.t0) / d.dur); d.gain = d.from + (d.target - d.from) * p; if (p >= 1) d.dur = 0; }
      d.el.volume = Math.max(0, Math.min(1, d.gain * level()));
      if (d !== decks[active] && d.gain <= 0.001 && !d.dur && !d.el.paused) { d.el.pause(); }
    });
    const cur = decks[active];
    // Auto-advance: start the next song XF seconds before this one ends
    if (S.playing && cur.track && cur.el.duration && cur.el.duration - cur.el.currentTime < (S.xf ? XF_MS / 1000 : 0.25) && !cur.advancing) {
      cur.advancing = true; next(true);
    }
    renderProgress();
    requestAnimationFrame(frame);
  }

  function load(track) {
    const nextDeck = 1 - active, d = decks[nextDeck];
    if (d.url) URL.revokeObjectURL(d.url);
    d.url = URL.createObjectURL(track.file);
    d.el.src = d.url; d.track = track; d.advancing = false; d.gain = 0;
    return nextDeck;
  }
  async function playTrack(track, fade = S.xf, remember = true) {
    if (!track) return;
    const was = S.now, n = load(track), out = decks[active];
    try { await decks[n].el.play(); } catch (e) { return toast(tr('tStart')); }
    if (remember && out.track && was) S.history.push(was);
    rampTo(decks[n], 1, fade && out.track && !out.el.paused ? XF_MS : 60);
    if (out.track) rampTo(out, 0, fade && !out.el.paused ? XF_MS : 60);
    active = n; S.now = track; S.playing = true;
    render(); broadcast();
  }
  function togglePlay() {
    const d = decks[active];
    if (!d.track) return S.queue.length ? next() : toast(tr('tPick'));
    if (d.el.paused) { d.el.play(); rampTo(d, 1, 400); S.playing = true; } else { rampTo(d, 0, 400); setTimeout(() => d.el.pause(), 420); S.playing = false; }
    render(); broadcast();
  }
  function next(auto) {
    const t = S.queue.shift();
    if (!t) { if (!auto) toast(tr('tEmpty')); S.playing = !decks[active].el.paused; return render(); }
    S.queue.push(t); // keep the playlist looping in the background
    playTrack(t);
  }
  function prev() {
    const d = decks[active];
    if (d.el.currentTime > 5 || !S.history.length) { d.el.currentTime = 0; return broadcast(); }
    const t = S.history.pop();
    if (S.now) S.queue.unshift(S.now);
    playTrack(t, false, false);
  }
  function fadeOut() {
    const d = decks[active];
    rampTo(d, 0, 3000); setTimeout(() => { d.el.pause(); S.playing = false; render(); broadcast(); }, 3050);
    toast(tr('tFading'));
  }
  function playMoment(id) {
    const t = S.byId[S.moments[id]];
    if (!t) return toast(tr('tNoMoment'));
    playTrack(t);
    toast('▶ ' + label(MOMENTS.find((m) => m.id === id) || { ms: '', en: '' }));
  }
  function queueNext(id) {
    const t = S.byId[id]; if (!t) return;
    S.queue = S.queue.filter((x) => x.id !== id); S.queue.unshift(t);
    render(); broadcast(); toast(tr('tNext', t.title));
  }

  // ---------- Library (folder stays connected between sessions on Chrome/Edge) ----------
  const tid = (f) => (f.name + '|' + f.size).replace(/[^\w|.-]+/g, '_');
  const title = (f) => f.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
  function setTracks(files) {
    const audio = files.filter((f) => /\.(mp3|m4a|aac|wav|ogg|flac|opus)$/i.test(f.name) || (f.type || '').startsWith('audio/'));
    S.tracks = audio.map((f) => ({ id: tid(f), title: title(f), file: f })).sort((a, b) => a.title.localeCompare(b.title));
    S.byId = Object.fromEntries(S.tracks.map((t) => [t.id, t]));
    S.queue = S.tracks.slice();
    render(); sendLibrary(); broadcast();
    toast(tr('tReady', S.tracks.length));
  }
  const idb = (fn) => new Promise((res, rej) => {
    const r = indexedDB.open('majlisora-audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('h');
    r.onsuccess = () => { const tx = r.result.transaction('h', 'readwrite'); const q = fn(tx.objectStore('h')); q.onsuccess = () => res(q.result); q.onerror = rej; };
    r.onerror = rej;
  });
  async function readDir(dir) {
    const files = [];
    for await (const entry of dir.values()) {
      if (entry.kind === 'file') files.push(await entry.getFile());
      else if (entry.kind === 'directory' && files.length < 3000) files.push(...(await readDir(entry)));
    }
    return files;
  }
  $('#pickDir').onclick = async () => {
    if (!window.showDirectoryPicker) return $('#pickFiles').click();
    try {
      const dir = await window.showDirectoryPicker({ id: 'majlisora-music' });
      await idb((st) => st.put(dir, 'dir' + window.TENANT));
      setTracks(await readDir(dir));
    } catch (e) { /* cancelled */ }
  };
  $('#reconnect').onclick = async () => {
    const dir = await idb((st) => st.get('dir' + window.TENANT)).catch(() => null);
    if (dir && (await dir.requestPermission({ mode: 'read' })) === 'granted') { $('#reconnect').hidden = true; setTracks(await readDir(dir)); }
  };
  $('#pickFiles').addEventListener('change', (e) => setTracks([...e.target.files]));
  (async () => {
    if (!window.showDirectoryPicker || !window.indexedDB) return;
    const dir = await idb((st) => st.get('dir' + window.TENANT)).catch(() => null);
    if (!dir) return;
    if ((await dir.queryPermission({ mode: 'read' })) === 'granted') setTracks(await readDir(dir));
    else { $('#reconnect').hidden = false; $('#reconnect').textContent = tr('reconnect', dir.name); }
  })();

  // ---------- Live link ----------
  let code = localStorage.getItem('wedding_music_code');
  if (!/^\d{6}$/.test(code || '')) { code = String(Math.floor(100000 + Math.random() * 900000)); localStorage.setItem('wedding_music_code', code); }
  let link = null;
  function connect() {
    if (link) link.close();
    $('#code').textContent = code.replace(/(\d{3})(\d{3})/, '$1 $2');
    $('#qr').innerHTML = Common.qrSvg(Common.link('remote.html?code=' + code), 4);
    link = Live.connect(window.TENANT + '-' + code, 'console', onCommand, (st) => {
      $('#dot').classList.toggle('on', st.online);
      $('#conn').textContent = st.online ? (st.remotes ? tr('remotes', st.remotes) : tr('online')) : tr('offline');
      if (st.remotes && st.remotes !== connect.r) { sendLibrary(); broadcast(); }
      connect.r = st.remotes;
    });
    setTimeout(() => { sendLibrary(); broadcast(); }, 800);
    shareCode();
  }
  // Usher tablets & the floor manager's iPad read this to join without typing the code
  function shareCode() {
    const key = localStorage.getItem('wedding_admin_key');
    const p = localStorage.getItem('wedding_usher_token') ? API.usher('setMusicCode', { code }) : API.admin(key || (API.DEMO ? 'demo' : ''), 'setMusicCode', { code });
    p.catch(() => {});
  }
  $('#newCode').onclick = () => { code = String(Math.floor(100000 + Math.random() * 900000)); localStorage.setItem('wedding_music_code', code); connect(); toast(tr('tNewCode')); };
  function onCommand(m) {
    if (m.t !== 'cmd') return;
    switch (m.c) {
      case 'sync': sendLibrary(); break;
      case 'toggle': togglePlay(); break;
      case 'play': if (decks[active].el.paused) togglePlay(); break;
      case 'pause': if (!decks[active].el.paused) togglePlay(); break;
      case 'next': next(); break;
      case 'prev': prev(); break;
      case 'fade': fadeOut(); break;
      case 'vol': S.vol = Math.max(0, Math.min(1, Number(m.v) || 0)); $('#vol').value = Math.round(S.vol * 100); break;
      case 'duck': S.duck = !!m.v; break;
      case 'xf': S.xf = !!m.v; break;
      case 'playTrack': playTrack(S.byId[m.id]); break;
      case 'queueNext': queueNext(m.id); break;
      case 'moment': playMoment(m.id); break;
      case 'seek': { const d = decks[active]; if (d.track && isFinite(m.v)) d.el.currentTime = Math.max(0, Math.min(d.el.duration || 0, Number(m.v))); break; }
    }
    render(); broadcast();
  }
  function stateMsg() {
    const d = decks[active];
    return { t: 'state', now: S.now ? { id: S.now.id, title: S.now.title } : null, playing: S.playing && !d.el.paused, pos: d.el.currentTime || 0, dur: d.el.duration || 0, at: Date.now(),
      vol: S.vol, duck: S.duck, xf: S.xf, queue: S.queue.slice(0, 25).map((t) => ({ id: t.id, title: t.title })),
      moments: MOMENTS.map((m) => ({ id: m.id, ms: m.ms, en: m.en, track: S.byId[S.moments[m.id]] ? { id: S.moments[m.id], title: S.byId[S.moments[m.id]].title } : null })) };
  }
  const broadcast = () => link && link.send(stateMsg());
  const sendLibrary = () => link && link.send({ t: 'library', tracks: S.tracks.slice(0, 3000).map((t) => ({ id: t.id, title: t.title })) });
  setInterval(() => { if (S.playing) broadcast(); }, 3000);

  // ---------- Render ----------
  function renderProgress() {
    const d = decks[active];
    const p = d.el.duration ? (d.el.currentTime / d.el.duration) * 100 : 0;
    $('#bar').style.width = p + '%';
    $('#tPos').textContent = fmt(d.el.currentTime); $('#tDur').textContent = fmt(d.el.duration);
  }
  function render() {
    const d = decks[active], playing = S.playing && !d.el.paused;
    $('#nowTitle').textContent = S.now ? S.now.title : S.tracks.length ? tr('ready') : tr('pickFirst');
    $('#nowState').textContent = playing ? (S.duck ? tr('speech') : tr('playing')) : S.now ? tr('paused') : '—';
    $('#play').textContent = playing ? '❚❚' : '▶';
    $('#nowNext').textContent = S.queue[0] ? tr('tNext', S.queue[0].title) : '';
    $('#duck').classList.toggle('on', S.duck); $('#xf').classList.toggle('on', S.xf);
    $('#volV').textContent = Math.round(S.vol * 100) + '%';
    $('#libCount').textContent = tr('songs', S.tracks.length);
    $('#qCount').textContent = S.queue.length ? tr('songs', S.queue.length) : '';
    $('#queue').innerHTML = S.queue.slice(0, 40).map((t, i) => `<li><small>${i + 1}</small><b>${esc(t.title)}</b><button class="mini" data-play="${esc(t.id)}">▶</button></li>`).join('') || `<li class="k-empty">${tr('empty')}</li>`;
    const opts = `<option value="">${tr('choose')}</option>` + S.tracks.map((t) => `<option value="${esc(t.id)}">${esc(t.title)}</option>`).join('');
    $('#moments').innerHTML = MOMENTS.map((m) => `<div class="mom"><b>${esc(label(m))}</b><button data-moment="${m.id}">${tr('play')}</button>
      <select data-mset="${m.id}">${opts.replace(`value="${esc(S.moments[m.id] || '~')}"`, `value="${esc(S.moments[m.id] || '~')}" selected`)}</select></div>`).join('');
    renderLibrary();
  }
  function renderLibrary() {
    const q = $('#search').value.trim().toLowerCase();
    const list = S.tracks.filter((t) => !q || t.title.toLowerCase().includes(q)).slice(0, 300);
    if (!S.tracks.length) return;
    $('#library').innerHTML = list.map((t) => `<li class="${S.now && S.now.id === t.id ? 'now' : ''}"><b>${esc(t.title)}</b>
      <button class="mini" data-next="${esc(t.id)}">${tr('next')}</button><button class="mini" data-play="${esc(t.id)}">${tr('play')}</button></li>`).join('') || `<li class="k-empty">${tr('noMatch')}</li>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-play],[data-next],[data-moment]');
    if (!b) return;
    if (b.dataset.play) playTrack(S.byId[b.dataset.play]);
    if (b.dataset.next) queueNext(b.dataset.next);
    if (b.dataset.moment) playMoment(b.dataset.moment);
  });
  document.addEventListener('change', (e) => {
    const s = e.target.closest('[data-mset]');
    if (!s) return;
    S.moments[s.dataset.mset] = s.value; localStorage.setItem('wedding_music_moments', JSON.stringify(S.moments));
    broadcast();
  });
  $('#search').addEventListener('input', renderLibrary);
  $('#play').onclick = togglePlay; $('#next').onclick = () => next(); $('#prev').onclick = prev; $('#fade').onclick = fadeOut;
  $('#duck').onclick = () => { S.duck = !S.duck; render(); broadcast(); };
  $('#xf').onclick = () => { S.xf = !S.xf; render(); broadcast(); };
  $('#shuffle').onclick = () => { for (let i = S.queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [S.queue[i], S.queue[j]] = [S.queue[j], S.queue[i]]; } render(); broadcast(); toast(tr('shuffled')); };
  $('#vol').addEventListener('input', (e) => { S.vol = e.target.value / 100; render(); });
  $('#vol').addEventListener('change', broadcast);
  document.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  });
  decks.forEach((d) => d.el.addEventListener('ended', () => { if (d === decks[active] && !d.advancing) next(true); }));

  // ---------- Start ----------
  $('#startBtn').onclick = async () => {
    $('#start').hidden = true;
    try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) { /* not supported */ }
  };
  document.addEventListener('visibilitychange', async () => { if (!document.hidden && $('#start').hidden) { try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) { /* ignore */ } } });
  (async () => {
    if (!(await allowed())) { $('#lock').hidden = false; $('#start').hidden = true; return; }
    connect(); render(); requestAnimationFrame(frame);
  })();
  window.__console = { S, setTracks, onCommand }; // used by automated tests
})();
