// Kawalan Muzik — the iPad remote for Konsol Audio (laptop at the sound system).
(function () {
  const { $, esc, params } = Common;
  const CODE_LS = 'wedding_music_remote_code';
  let link = null, st = null, lib = [], tab = 'queue', online = false, consoles = 0;
  const fmt = (s) => (isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');
  const toast = (m) => { const el = $('#toast'); el.textContent = m; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 1800); };
  const send = (c, extra = {}) => {
    if (!link) return;
    link.send({ t: 'cmd', c, ...extra });
    if (navigator.vibrate) navigator.vibrate(12);
  };

  // ---------- Join ----------
  function join(code) {
    code = String(code || '').replace(/\D/g, '');
    if (code.length !== 6) return;
    localStorage.setItem(CODE_LS, code);
    $('#join').hidden = true; $('#app').hidden = false; $('#leave').hidden = false;
    if (link) link.close();
    link = Live.connect(window.TENANT + '-' + code, 'remote', onMessage, (s) => {
      online = s.online; consoles = s.consoles;
      $('#dot').classList.toggle('on', s.online && s.consoles > 0);
      $('#conn').textContent = !s.online ? 'Menyambung…' : s.consoles ? 'Konsol bersambung' : 'Menunggu konsol';
      $('#noConsole').hidden = !s.online || s.consoles > 0;
    });
  }
  $('#joinForm').addEventListener('submit', (e) => { e.preventDefault(); join($('#codeIn').value); });
  $('#leave').onclick = () => { if (link) link.close(); link = null; localStorage.removeItem(CODE_LS); $('#app').hidden = true; $('#join').hidden = false; $('#leave').hidden = true; $('#codeIn').value = ''; };

  function onMessage(m) {
    if (m.t === 'library') { lib = m.tracks || []; return renderList(); }
    if (m.t === 'state') { st = m; render(); }
  }

  // ---------- Render ----------
  function render() {
    if (!st) return;
    $('#title').textContent = st.now ? st.now.title : 'Tiada lagu dimainkan';
    $('#state').textContent = st.playing ? (st.duck ? 'MOD UCAPAN' : 'DIMAINKAN') : st.now ? 'DIJEDA' : '—';
    $('#toggle').textContent = st.playing ? '❚❚' : '▶';
    $('#upnext').textContent = st.queue && st.queue[0] ? 'Seterusnya: ' + st.queue[0].title : '';
    $('#duck').classList.toggle('on', !!st.duck);
    if (document.activeElement !== $('#vol')) { $('#vol').value = Math.round(st.vol * 100); $('#volV').textContent = Math.round(st.vol * 100) + '%'; }
    $('#moments').innerHTML = (st.moments || []).map((m) => `<button data-moment="${esc(m.id)}" class="${m.track ? '' : 'none'} ${m.track && st.now && st.now.id === m.track.id ? 'playing' : ''}">
      <b>${esc(m.ms)}</b><small>${m.track ? '♪ ' + esc(m.track.title) : 'Tiada lagu dipilih di laptop'}</small></button>`).join('');
    renderList(); tick();
  }
  function renderList() {
    if (tab === 'queue') {
      const q = (st && st.queue) || [];
      $('#list').innerHTML = q.map((t, i) => `<li><small>${i + 1}</small><b>${esc(t.title)}</b><button class="mini" data-play="${esc(t.id)}">▶ Main</button></li>`).join('') || '<li class="k-empty">Senarai kosong.</li>';
      return;
    }
    const s = $('#search').value.trim().toLowerCase();
    const list = lib.filter((t) => !s || t.title.toLowerCase().includes(s)).slice(0, 200);
    $('#list').innerHTML = list.map((t) => `<li class="${st && st.now && st.now.id === t.id ? 'now' : ''}"><b>${esc(t.title)}</b>
      <button class="mini" data-next="${esc(t.id)}">Seterusnya</button><button class="mini" data-play="${esc(t.id)}">▶ Main</button></li>`).join('') || '<li class="k-empty">Tiada lagu.</li>';
  }
  // Smooth progress between updates from the laptop
  function tick() {
    if (!st) return;
    const pos = Math.min(st.dur || 0, (st.pos || 0) + (st.playing ? (Date.now() - st.at) / 1000 : 0));
    $('#bar').style.width = (st.dur ? (pos / st.dur) * 100 : 0) + '%';
    $('#tPos').textContent = fmt(pos); $('#tDur').textContent = fmt(st.dur);
  }
  setInterval(tick, 500);

  // ---------- Controls ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-c],[data-moment],[data-play],[data-next],[data-tab]');
    if (!b) return;
    if (b.dataset.c) send(b.dataset.c);
    if (b.dataset.moment) { send('moment', { id: b.dataset.moment }); toast('▶ ' + b.querySelector('b').textContent); }
    if (b.dataset.play) { send('playTrack', { id: b.dataset.play }); toast('▶ Dimainkan'); }
    if (b.dataset.next) { send('queueNext', { id: b.dataset.next }); toast('Ditambah sebagai seterusnya'); }
    if (b.dataset.tab) {
      tab = b.dataset.tab;
      document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
      $('#search').hidden = tab !== 'lib';
      renderList();
    }
  });
  // Update the button at once so a quick second tap toggles back instead of repeating
  $('#duck').onclick = () => { const v = !(st && st.duck); if (st) { st.duck = v; render(); } send('duck', { v }); };
  let volT = null;
  $('#vol').addEventListener('input', (e) => {
    $('#volV').textContent = e.target.value + '%';
    clearTimeout(volT); volT = setTimeout(() => send('vol', { v: e.target.value / 100 }), 80);
  });
  $('#seek').addEventListener('click', (e) => {
    if (!st || !st.dur) return;
    const r = e.currentTarget.getBoundingClientRect();
    send('seek', { v: ((e.clientX - r.left) / r.width) * st.dur });
  });
  $('#search').addEventListener('input', renderList);

  // ---------- Start ----------
  const pre = params.get('code') || localStorage.getItem(CODE_LS);
  if (pre) join(pre);
})();
