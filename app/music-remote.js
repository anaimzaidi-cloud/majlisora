// Music remote block: controls Konsol Audio (the laptop at the sound system) through the live link.
// Used on remote.html (iPad for the floor manager) and as the Music tab of the Usher App, so any usher can take over.
//   MusicRemote.mount(el, { lang: 'ms'|'en', embed: bool, autoCode: async () => '123456' | '' })
window.MusicRemote = (function () {
  const T = {
    ms: { title: 'Kawalan Muzik', now: 'Sedang dimainkan', playing: 'DIMAINKAN', speech: 'MOD UCAPAN', paused: 'DIJEDA', nothing: 'Tiada lagu dimainkan',
      next: 'Seterusnya', speechBtn: '🎤 Mod Ucapan', fade: 'Fade keluar', moments: 'Detik majlis', momentsHint: 'sekali tekan — terus dimainkan',
      noSong: 'Tiada lagu dipilih di laptop', queue: 'Seterusnya', all: 'Semua lagu', search: 'Cari lagu…', play: '▶ Main', emptyQ: 'Senarai kosong.', emptyL: 'Tiada lagu.',
      connecting: 'Menyambung…', connected: 'Konsol bersambung', waiting: 'Menunggu konsol', change: 'Tukar kod',
      offline: 'Konsol Audio di laptop tidak dalam talian. Pastikan halaman Konsol Audio terbuka dan laptop bersambung ke internet.',
      joinT: 'Sambung ke Konsol Audio', joinP: 'Masukkan kod 6 digit yang dipaparkan pada laptop di sistem bunyi.', joinB: 'Sambung',
      tPlay: '▶ Dimainkan', tNext: 'Ditambah sebagai seterusnya' },
    en: { title: 'Music Control', now: 'Now playing', playing: 'PLAYING', speech: 'SPEECH MODE', paused: 'PAUSED', nothing: 'Nothing playing',
      next: 'Up next', speechBtn: '🎤 Speech mode', fade: 'Fade out', moments: 'Programme moments', momentsHint: 'one tap — plays at once',
      noSong: 'No song chosen on the laptop', queue: 'Up next', all: 'All songs', search: 'Search songs…', play: '▶ Play', emptyQ: 'The queue is empty.', emptyL: 'No songs.',
      connecting: 'Connecting…', connected: 'Console connected', waiting: 'Waiting for the console', change: 'Change code',
      offline: 'The Audio Console on the laptop is offline. Make sure the Audio Console page is open and the laptop is online.',
      joinT: 'Connect to the Audio Console', joinP: 'Enter the 6-digit code shown on the laptop at the sound system.', joinB: 'Connect',
      tPlay: '▶ Playing', tNext: 'Added as up next' }
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (s) => (isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
  const CODE_LS = 'wedding_music_remote_code';

  function mount(root, opts = {}) {
    const t = T[opts.lang === 'en' ? 'en' : 'ms'], L = (m) => (opts.lang === 'en' ? m.en : m.ms) || m.ms;
    root.classList.add('mr'); if (opts.embed) root.classList.add('mr-embed');
    root.innerHTML = `
      <div class="mr-join" data-r="join" hidden>
        <form class="mr-glass" data-r="joinForm">
          <h3>${t.joinT}</h3><p>${t.joinP}</p>
          <input class="mr-inp" data-r="codeIn" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="000 000" required>
          <button class="mr-gold" type="submit">${t.joinB}</button>
        </form>
      </div>
      <div data-r="app" hidden>
        <div class="mr-top"><span class="mr-dot" data-r="dot"></span><span data-r="conn">${t.connecting}</span><button class="mr-btn" data-r="leave" type="button">${t.change}</button></div>
        <div class="mr-grid">
          <section class="mr-glass mr-player">
            <div class="mr-h">${t.now} <span data-r="state">—</span></div>
            <p class="mr-title mr-gt" data-r="title">—</p>
            <div><div class="mr-progress" data-r="seek"><i data-r="bar" style="width:0"></i></div><div class="mr-times"><span data-r="pos">0:00</span><span data-r="dur">0:00</span></div></div>
            <div class="mr-transport">
              <button type="button" data-c="prev" aria-label="Previous">⏮</button>
              <button type="button" data-c="toggle" class="mr-big" data-r="toggle" aria-label="Play / pause">▶</button>
              <button type="button" data-c="next" aria-label="Next">⏭</button>
            </div>
            <p class="mr-next" data-r="upnext"></p>
            <div class="mr-vol"><span>🔈</span><input type="range" min="0" max="100" value="85" data-r="vol"><span data-r="volV">85%</span></div>
            <div class="mr-quick"><button type="button" class="mr-btn" data-r="duck">${t.speechBtn}</button><button type="button" class="mr-btn" data-c="fade">${t.fade}</button></div>
            <p class="mr-offline" data-r="noConsole" hidden>${t.offline}</p>
          </section>
          <div class="mr-col">
            <section class="mr-glass"><div class="mr-h">${t.moments} <span>${t.momentsHint}</span></div><div class="mr-moments" data-r="moments"></div></section>
            <section class="mr-glass">
              <div class="mr-tabs"><button type="button" class="on" data-tab="queue">${t.queue}</button><button type="button" data-tab="lib">${t.all}</button></div>
              <input class="mr-inp" data-r="search" placeholder="${t.search}" hidden>
              <ul class="mr-list" data-r="list"></ul>
            </section>
          </div>
        </div>
      </div>`;
    const $ = (r) => root.querySelector(`[data-r="${r}"]`);
    let link = null, st = null, lib = [], tab = 'queue', code = '', consoles = 0;
    const toastEl = document.createElement('div'); toastEl.className = 'mr-toast'; toastEl.hidden = true; document.body.appendChild(toastEl);
    const toast = (m) => { toastEl.textContent = m; toastEl.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (toastEl.hidden = true), 1800); };
    const send = (c, extra = {}) => { if (link) link.send({ t: 'cmd', c, ...extra }); if (navigator.vibrate) navigator.vibrate(12); };

    function join(c) {
      c = String(c || '').replace(/\D/g, '');
      if (c.length !== 6) return false;
      code = c; localStorage.setItem(CODE_LS, c);
      $('join').hidden = true; $('app').hidden = false;
      if (link) link.close();
      link = Live.connect(window.TENANT + '-' + c, 'remote', onMessage, (s) => {
        consoles = s.online ? s.consoles : 0;
        $('dot').classList.toggle('on', s.online && s.consoles > 0);
        $('conn').textContent = !s.online ? t.connecting : s.consoles ? t.connected : t.waiting;
        $('noConsole').hidden = !s.online || s.consoles > 0;
      });
      return true;
    }
    const showJoin = () => { if (link) link.close(); link = null; $('app').hidden = true; $('join').hidden = false; $('codeIn').value = ''; };
    $('joinForm').addEventListener('submit', (e) => { e.preventDefault(); join($('codeIn').value); });
    $('leave').onclick = () => { localStorage.removeItem(CODE_LS); showJoin(); };

    function onMessage(m) {
      if (m.t === 'library') { lib = m.tracks || []; return renderList(); }
      if (m.t === 'state') { st = m; render(); }
    }
    function render() {
      if (!st) return;
      $('title').textContent = st.now ? st.now.title : t.nothing;
      $('state').textContent = st.playing ? (st.duck ? t.speech : t.playing) : st.now ? t.paused : '—';
      $('toggle').textContent = st.playing ? '❚❚' : '▶';
      $('upnext').textContent = st.queue && st.queue[0] ? `${t.next}: ${st.queue[0].title}` : '';
      $('duck').classList.toggle('on', !!st.duck);
      if (document.activeElement !== $('vol')) { $('vol').value = Math.round(st.vol * 100); $('volV').textContent = Math.round(st.vol * 100) + '%'; }
      $('moments').innerHTML = (st.moments || []).map((m) => `<button type="button" data-moment="${esc(m.id)}" class="${m.track ? '' : 'none'} ${m.track && st.now && st.now.id === m.track.id ? 'playing' : ''}">
        <b>${esc(L(m))}</b><small>${m.track ? '♪ ' + esc(m.track.title) : t.noSong}</small></button>`).join('');
      renderList(); tick();
    }
    function renderList() {
      if (tab === 'queue') {
        const q = (st && st.queue) || [];
        $('list').innerHTML = q.map((x, i) => `<li><small>${i + 1}</small><b>${esc(x.title)}</b><button type="button" class="mini" data-play="${esc(x.id)}">${t.play}</button></li>`).join('') || `<li class="mr-empty">${t.emptyQ}</li>`;
        return;
      }
      const s = $('search').value.trim().toLowerCase();
      $('list').innerHTML = lib.filter((x) => !s || x.title.toLowerCase().includes(s)).slice(0, 200).map((x) => `<li class="${st && st.now && st.now.id === x.id ? 'now' : ''}"><b>${esc(x.title)}</b>
        <button type="button" class="mini" data-next="${esc(x.id)}">${t.next}</button><button type="button" class="mini" data-play="${esc(x.id)}">${t.play}</button></li>`).join('') || `<li class="mr-empty">${t.emptyL}</li>`;
    }
    function tick() {
      if (!st || !root.isConnected) return;
      const pos = Math.min(st.dur || 0, (st.pos || 0) + (st.playing ? (Date.now() - st.at) / 1000 : 0));
      $('bar').style.width = (st.dur ? (pos / st.dur) * 100 : 0) + '%';
      $('pos').textContent = fmt(pos); $('dur').textContent = fmt(st.dur);
    }
    setInterval(tick, 500);

    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-c],[data-moment],[data-play],[data-next],[data-tab]');
      if (!b) return;
      if (b.dataset.c) send(b.dataset.c);
      if (b.dataset.moment) { send('moment', { id: b.dataset.moment }); toast('▶ ' + b.querySelector('b').textContent); }
      if (b.dataset.play) { send('playTrack', { id: b.dataset.play }); toast(t.tPlay); }
      if (b.dataset.next) { send('queueNext', { id: b.dataset.next }); toast(t.tNext); }
      if (b.dataset.tab) {
        tab = b.dataset.tab;
        root.querySelectorAll('.mr-tabs button').forEach((x) => x.classList.toggle('on', x === b));
        $('search').hidden = tab !== 'lib';
        renderList();
      }
    });
    // Update at once so a quick second tap toggles back instead of repeating
    $('duck').onclick = () => { const v = !(st && st.duck); if (st) { st.duck = v; render(); } send('duck', { v }); };
    let volT = null;
    $('vol').addEventListener('input', (e) => { $('volV').textContent = e.target.value + '%'; clearTimeout(volT); volT = setTimeout(() => send('vol', { v: e.target.value / 100 }), 80); });
    $('seek').addEventListener('click', (e) => {
      if (!st || !st.dur) return;
      const r = e.currentTarget.getBoundingClientRect();
      send('seek', { v: ((e.clientX - r.left) / r.width) * st.dur });
    });
    $('search').addEventListener('input', renderList);

    // The laptop shares its room code with the backend → staff devices join without typing it
    async function fromServer() { try { return opts.autoCode ? String((await opts.autoCode()) || '') : ''; } catch (e) { return ''; } }
    (async () => {
      const pre = new URLSearchParams(location.search).get('code') || localStorage.getItem(CODE_LS) || (await fromServer());
      if (!join(pre)) showJoin();
    })();
    // If the laptop picked a new code, follow it
    setInterval(async () => {
      if (consoles > 0 || document.hidden || !opts.autoCode) return;
      const c = await fromServer();
      if (/^\d{6}$/.test(c) && c !== code) join(c);
    }, 20000);
    return { join };
  }
  return { mount };
})();
