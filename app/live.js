// Live link between the laptop at the sound system and the iPads.
// Production: WebSocket to the edge worker (wss://<PUBLIC_HOST>/live/<room>) — works across Wi-Fi & mobile data.
// Local testing (localhost / no PUBLIC_HOST / ?local): BroadcastChannel between tabs of the same browser.
window.Live = (function () {
  const P = window.PLATFORM || {};
  const params = new URLSearchParams(location.search);
  const base = P.LIVE_BASE || (P.PUBLIC_HOST ? 'wss://' + P.PUBLIC_HOST : '');
  const local = !base || params.has('local') || /^(localhost|127\.)/.test(location.hostname);

  /** connect(room, role 'console'|'remote', onMessage(obj), onStatus({online, consoles, remotes})) → { send(obj), close() } */
  function connect(room, role, onMessage, onStatus) {
    return local ? viaChannel(room, role, onMessage, onStatus) : viaSocket(room, role, onMessage, onStatus);
  }

  function viaSocket(room, role, onMessage, onStatus) {
    let ws = null, closed = false, retry = 0, pingT = null, queue = [];
    const status = { online: false, consoles: 0, remotes: 0 };
    const emit = () => onStatus && onStatus({ ...status });
    function open() {
      ws = new WebSocket(`${base}/live/${encodeURIComponent(room)}?role=${role}`);
      ws.onopen = () => {
        retry = 0; status.online = true; emit();
        queue.splice(0).forEach((m) => ws.send(m));
        clearInterval(pingT); pingT = setInterval(() => { if (ws.readyState === 1) ws.send('{"t":"ping"}'); }, 25000);
      };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m.t === 'pong') return;
        if (m.t === 'presence') { status.consoles = m.consoles; status.remotes = m.remotes; return emit(); }
        onMessage(m);
      };
      ws.onclose = () => {
        status.online = false; emit(); clearInterval(pingT);
        if (!closed) setTimeout(open, Math.min(8000, 500 * 2 ** retry++)); // reconnect quietly
      };
      ws.onerror = () => { try { ws.close(); } catch (e) { /* ignore */ } };
    }
    open();
    return {
      send(obj) { const s = JSON.stringify(obj); if (ws && ws.readyState === 1) ws.send(s); else if (obj.t === 'cmd') queue.push(s); },
      close() { closed = true; clearInterval(pingT); try { ws.close(); } catch (e) { /* ignore */ } }
    };
  }

  function viaChannel(room, role, onMessage, onStatus) {
    const ch = new BroadcastChannel('majlisora-live-' + room);
    const seen = { console: 0, remote: 0 };
    const emit = () => onStatus && onStatus({ online: true, consoles: Date.now() - seen.console < 5000 ? 1 : 0, remotes: Date.now() - seen.remote < 5000 ? 1 : 0 });
    ch.onmessage = (e) => {
      const m = e.data;
      if (m.t === 'beat') { seen[m.role] = Date.now(); return emit(); }
      if (role === 'remote' && (m.t === 'state' || m.t === 'library')) onMessage(m);
      if (role === 'console' && m.t === 'cmd') onMessage(m);
    };
    const beat = () => { ch.postMessage({ t: 'beat', role }); emit(); };
    const t = setInterval(beat, 1500); beat();
    if (role === 'remote') setTimeout(() => ch.postMessage({ t: 'cmd', c: 'sync' }), 300);
    return { send(obj) { ch.postMessage(obj); }, close() { clearInterval(t); ch.close(); } };
  }

  return { connect, local };
})();
