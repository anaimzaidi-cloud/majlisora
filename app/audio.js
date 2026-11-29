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
    try { await decks[n].el.play(); } catch (e) { return toast('Tekan “Mulakan Konsol” dahulu'); }
    if (remember && out.track && was) S.history.push(was);
    rampTo(decks[n], 1, fade && out.track && !out.el.paused ? XF_MS : 60);
    if (out.track) rampTo(out, 0, fade && !out.el.paused ? XF_MS : 60);
    active = n; S.now = track; S.playing = true;
    render(); broadcast();
  }
  function togglePlay() {
    const d = decks[active];
    if (!d.track) return S.queue.length ? next() : toast('Pilih folder muzik dahulu');
    if (d.el.paused) { d.el.play(); rampTo(d, 1, 400); S.playing = true; } else { rampTo(d, 0, 400); setTimeout(() => d.el.pause(), 420); S.playing = false; }
    render(); broadcast();
  }
  function next(auto) {
    const t = S.queue.shift();
    if (!t) { if (!auto) toast('Senarai seterusnya kosong'); S.playing = !decks[active].el.paused; return render(); }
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
    toast('Muzik sedang diperlahankan…');
  }
  function playMoment(id) {
    const t = S.byId[S.moments[id]];
    if (!t) return toast('Tiada lagu untuk detik ini — pilih di “Detik majlis”');
    playTrack(t);
    toast('▶ ' + (MOMENTS.find((m) => m.id === id) || {}).ms);
  }
  function queueNext(id) {
    const t = S.byId[id]; if (!t) return;
    S.queue = S.queue.filter((x) => x.id !== id); S.queue.unshift(t);
    render(); broadcast(); toast('Seterusnya: ' + t.title);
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
    toast(`${S.tracks.length} lagu sedia`);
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
    else { $('#reconnect').hidden = false; $('#reconnect').textContent = `Sambung semula folder “${dir.name}”`; }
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
      $('#conn').textContent = st.online ? (st.remotes ? `${st.remotes} iPad disambung` : 'Dalam talian · menunggu iPad') : 'Tiada sambungan — mencuba semula…';
      if (st.remotes && st.remotes !== connect.r) { sendLibrary(); broadcast(); }
      connect.r = st.remotes;
    });
    setTimeout(() => { sendLibrary(); broadcast(); }, 800);
  }
  $('#newCode').onclick = () => { code = String(Math.floor(100000 + Math.random() * 900000)); localStorage.setItem('wedding_music_code', code); connect(); toast('Kod baharu — iPad lama perlu masukkan kod ini'); };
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
    $('#nowTitle').textContent = S.now ? S.now.title : S.tracks.length ? 'Sedia — tekan ▶' : 'Pilih folder muzik untuk bermula';
    $('#nowState').textContent = playing ? (S.duck ? 'MOD UCAPAN' : 'DIMAINKAN') : S.now ? 'DIJEDA' : '—';
    $('#play').textContent = playing ? '❚❚' : '▶';
    $('#nowNext').textContent = S.queue[0] ? 'Seterusnya: ' + S.queue[0].title : '';
    $('#duck').classList.toggle('on', S.duck); $('#xf').classList.toggle('on', S.xf);
    $('#volV').textContent = Math.round(S.vol * 100) + '%';
    $('#libCount').textContent = S.tracks.length + ' lagu';
    $('#qCount').textContent = S.queue.length ? S.queue.length + ' lagu' : '';
    $('#queue').innerHTML = S.queue.slice(0, 40).map((t, i) => `<li><small>${i + 1}</small><b>${esc(t.title)}</b><button class="mini" data-play="${esc(t.id)}">▶</button></li>`).join('') || '<li class="k-empty">Kosong.</li>';
    const opts = '<option value="">— pilih lagu —</option>' + S.tracks.map((t) => `<option value="${esc(t.id)}">${esc(t.title)}</option>`).join('');
    $('#moments').innerHTML = MOMENTS.map((m) => `<div class="mom"><b>${esc(m.ms)}</b><button data-moment="${m.id}">▶ Main</button>
      <select data-mset="${m.id}">${opts.replace(`value="${esc(S.moments[m.id] || '~')}"`, `value="${esc(S.moments[m.id] || '~')}" selected`)}</select></div>`).join('');
    renderLibrary();
  }
  function renderLibrary() {
    const q = $('#search').value.trim().toLowerCase();
    const list = S.tracks.filter((t) => !q || t.title.toLowerCase().includes(q)).slice(0, 300);
    if (!S.tracks.length) return;
    $('#library').innerHTML = list.map((t) => `<li class="${S.now && S.now.id === t.id ? 'now' : ''}"><b>${esc(t.title)}</b>
      <button class="mini" data-next="${esc(t.id)}">Seterusnya</button><button class="mini" data-play="${esc(t.id)}">▶ Main</button></li>`).join('') || '<li class="k-empty">Tiada padanan.</li>';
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
  $('#shuffle').onclick = () => { for (let i = S.queue.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [S.queue[i], S.queue[j]] = [S.queue[j], S.queue[i]]; } render(); broadcast(); toast('Senarai dirawakkan'); };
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
