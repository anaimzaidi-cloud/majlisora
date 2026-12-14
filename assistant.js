// "Ora" — the MAJLISORA help assistant. Answers instantly from assistant-kb.js (curated, so it never invents facts),
// understands BM & English (incl. casual spelling and small typos), offers next steps and hands over to WhatsApp.
// Questions it couldn't answer (and "not helpful" votes) are logged to the backend → "Questions" sheet, to improve the FAQ.
// Include after platform-config.js:  <script src="assistant.js" data-kb="assistant-kb.js"></script>  (app pages: ../)
(function () {
  const P = window.PLATFORM || {};
  const me = document.currentScript;
  const BASE = new URL('./', me.src).href; // site root, also from /app/ pages
  const params = new URLSearchParams(location.search);
  const DEMO = !P.BACKEND_URL || params.has('demo');
  const STORE = 'ora_chat_v1';

  // ---------- language ----------
  const pageLang = () => {
    try { if (window.Site && window.Site.lang) return window.Site.lang; } catch (e) { /* ignore */ }
    const l = localStorage.getItem('wedding_lang') || localStorage.getItem('site_lang') || document.documentElement.lang;
    return /^en/.test(l || '') ? 'en' : 'ms';
  };
  const BM_HINTS = ['apa', 'bagaimana', 'macam', 'mana', 'boleh', 'saya', 'berapa', 'tak', 'tidak', 'nak', 'mahu', 'untuk', 'dengan', 'kalau', 'jika', 'ada', 'tu', 'ni', 'ke', 'kah', 'pakej', 'harga', 'bayar', 'tetamu', 'majlis', 'kahwin', 'lagu', 'gambar', 'meja', 'bila', 'sebab', 'kenapa', 'perlu', 'dah', 'sudah', 'belum', 'cara'];
  const EN_HINTS = ['what', 'how', 'can', 'do', 'does', 'is', 'are', 'the', 'my', 'i', 'much', 'price', 'plan', 'guests', 'wedding', 'pay', 'need', 'when', 'why', 'which', 'have', 'there', 'you'];
  const detectLang = (toks) => {
    const bm = toks.filter((t) => BM_HINTS.includes(t)).length, en = toks.filter((t) => EN_HINTS.includes(t)).length;
    return bm > en ? 'ms' : en > bm ? 'en' : pageLang();
  };
  const UI = {
    ms: { title: 'Ora', sub: 'Pembantu MAJLISORA · jawapan serta-merta', open: 'Tanya Ora', hello: 'Hai! Saya <b>Ora</b> 👋 Saya boleh bantu tentang pakej, harga, bayaran dan hari majlis. Tanya apa sahaja, atau pilih topik:',
      placeholder: 'Tulis soalan anda…', send: 'Hantar', helpful: 'Membantu?', yes: 'Ya', no: 'Tidak', thanksFb: 'Terima kasih! 🙏', sorryFb: 'Maaf. Saya akan belajar dari ini — atau terus tanya pasukan kami:',
      unsure: 'Saya belum pasti tentang itu. Mungkin salah satu ini membantu:', ask: 'Atau terus tanya pasukan kami:', wa: 'WhatsApp pasukan MAJLISORA', related: 'Soalan berkaitan',
      hi: 'Hai! 😊 Apa yang boleh saya bantu?', thanks: 'Sama-sama! Semoga majlis anda tersusun indah. ✨', topics: 'Topik popular', restart: 'Mula semula', close: 'Tutup',
      waText: (q) => `Hai MAJLISORA, saya ada soalan: ${q}` },
    en: { title: 'Ora', sub: 'MAJLISORA assistant · instant answers', open: 'Ask Ora', hello: 'Hi! I\'m <b>Ora</b> 👋 I can help with plans, prices, payment and the wedding day. Ask me anything, or pick a topic:',
      placeholder: 'Type your question…', send: 'Send', helpful: 'Helpful?', yes: 'Yes', no: 'No', thanksFb: 'Thank you! 🙏', sorryFb: 'Sorry about that. I\'ll learn from this — or ask our team directly:',
      unsure: 'I\'m not sure about that yet. One of these might help:', ask: 'Or ask our team directly:', wa: 'WhatsApp the MAJLISORA team', related: 'Related questions',
      hi: 'Hi! 😊 How can I help?', thanks: 'You\'re welcome! Wishing you a beautifully organised majlis. ✨', topics: 'Popular topics', restart: 'Start over', close: 'Close',
      waText: (q) => `Hi MAJLISORA, I have a question: ${q}` }
  };

  // ---------- text helpers ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/(\w)-(\w)/g, '$1 $2').replace(/[^a-z0-9.\s]+/g, ' ').replace(/\s+/g, ' ').trim();
  // Common casual spellings → standard words
  const ALIAS = { brp: 'berapa', bape: 'berapa', camne: 'macam mana', mcm: 'macam', mne: 'mana', xde: 'tiada', takde: 'tiada', xdapat: 'tak terima', tk: 'tak', x: 'tak', nk: 'nak', utk: 'untuk',
    dgn: 'dengan', yg: 'yang', blh: 'boleh', bole: 'boleh', bleh: 'boleh', sy: 'saya', aku: 'saya', kat: 'di', pkej: 'pakej', pakage: 'pakej', package: 'pakej', hrga: 'harga', tq: 'thanks', ty: 'thanks',
    pls: 'please', plz: 'please', u: 'you', ur: 'your', wat: 'what', hw: 'how', email: 'emel', mail: 'emel', gmail: 'emel', foto: 'gambar', pic: 'gambar', pics: 'gambar', pictures: 'gambar', photos: 'photo' };
  const tokens = (s) => norm(s).split(' ').flatMap((t) => (ALIAS[t] ? ALIAS[t].split(' ') : [t])).filter(Boolean);
  const STOP = new Set(['the', 'a', 'an', 'is', 'are', 'i', 'my', 'me', 'do', 'to', 'of', 'in', 'it', 'for', 'and', 'or', 'on', 'you', 'your', 'please', 'saya', 'yang', 'ke', 'di', 'dan', 'atau', 'ini', 'itu', 'tu', 'ni', 'ada', 'nak', 'kah', 'lah', 'je', 'pun']);
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); // swapped letters ("paymnet")
    }
    return d[a.length][b.length];
  }

  // ---------- knowledge & matching ----------
  let KB = [];
  // Words that appear in many questions carry little meaning on their own
  const LOW = new Set(['majlis', 'pakej', 'plan', 'plans', 'wedding', 'tetamu', 'guests', 'guest', 'kahwin', 'boleh', 'can', 'macam', 'mana', 'how', 'what', 'apa', 'tak', 'tidak', 'not', 'no', 'ada', 'nak', 'guna', 'use', 'need', 'perlu', 'saya']);
  const index = () => KB.forEach((e) => {
    // keep "two_word" phrases intact: normalise each part separately
    e._k = new Set(e.k.split(/\s+/).filter(Boolean).map((w) => w.split('_').map((p) => norm(p).replace(/\s+/g, '')).filter(Boolean).join('_')));
    e._q = new Set(tokens(e.q.ms + ' ' + e.q.en).filter((t) => !STOP.has(t)));
  });
  function score(e, toks, grams) {
    let s = 0;
    grams.forEach((g) => { if (e._k.has(g)) s += 4; });
    toks.forEach((t) => {
      const w = STOP.has(t) ? 0.3 : LOW.has(t) ? 0.4 : 1;
      if (e._k.has(t)) { s += 3 * w; return; }
      let best = 0;
      for (const k of e._k) {
        if (k.includes('_')) continue;
        if (t.length >= 4 && k.length >= 4 && (k.startsWith(t) || t.startsWith(k))) best = Math.max(best, 1.6);
        else if (t.length >= 5 && k.length >= 5 && lev(t, k) <= 1) best = Math.max(best, 1.2);
      }
      s += best * w;
      if (e._q.has(t)) s += 0.8 * w;
    });
    return s;
  }
  function match(text) {
    const toks = tokens(text);
    const grams = toks.slice(1).map((t, i) => toks[i] + '_' + t);
    const ranked = KB.map((e) => ({ e, s: score(e, toks, grams) })).sort((a, b) => b.s - a.s);
    return { toks, ranked, lang: detectLang(toks) };
  }
  const GREET = /^(hai|hi|hello|helo|hey|salam|assalamualaikum|assalammualaikum|selamat (pagi|petang|malam)|good (morning|afternoon|evening))\b/;
  const THANK = /\b(terima kasih|thanks|thank you|tq|ty|tenkiu|thx)\b/;

  // ---------- fill prices & offer from platform-config (and the live offer when the site loaded it) ----------
  const rm = (n) => `${P.CURRENCY || 'RM'}${n}`;
  const promo = () => { try { if (window.Site && 'promo' in window.Site) return window.Site.promo; } catch (e) { /* ignore */ } return P.PROMO ? { ...P.PROMO, left: P.PROMO.slots } : null; };
  const plan = (id) => (P.PLANS || []).find((p) => p.id === id) || { price: 0 };
  const promoPrice = (n) => { const pr = promo(); return pr ? Math.round(n * (100 - pr.pct) / 100) : n; };
  const fill = (html) => html
    .replace(/\{price:(\w+)\}/g, (_, id) => { const n = plan(id).price; return promo() ? `<s>${rm(n)}</s> <b>${rm(promoPrice(n))}</b>` : `<b>${rm(n)}</b>`; })
    .replace(/\{promo:(\w+)\}/g, (_, id) => `<b>${rm(promoPrice(plan(id).price))}</b>`)
    .replace(/\{addon\}/g, rm(P.DOMAIN_ADDON_PRICE || 79)).replace(/\{studio\}/g, rm((P.STUDIO || {}).price || 199))
    .replace(/\{pct\}/g, (promo() || P.PROMO || {}).pct || 40).replace(/\{slots\}/g, (promo() || P.PROMO || {}).slots || 20);

  // ---------- logging (to improve the FAQ) ----------
  function log(kind, q, extra = {}) {
    if (DEMO) return;
    try {
      fetch(P.BACKEND_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'askLog', kind, q: String(q || '').slice(0, 300), page: location.pathname.split('/').pop() || 'index.html', lang: extra.lang || pageLang(), topic: extra.topic || '', score: extra.score || 0 }) }).catch(() => {});
    } catch (e) { /* never block the chat */ }
  }

  // ---------- UI ----------
  const css = `
  .ora-fab{position:fixed;right:20px;bottom:20px;z-index:9998;display:flex;align-items:center;gap:10px;padding:10px 18px 10px 10px;border:0;border-radius:999px;cursor:pointer;
    background:linear-gradient(180deg,#1f1b18,#0b0a09);color:#F7F3EC;font:500 15px Jost,system-ui,sans-serif;box-shadow:0 18px 40px -14px rgba(0,0,0,.55),0 0 0 1px rgba(230,216,184,.25)}
  .ora-fab:hover{transform:translateY(-1px)} .ora-fab .ora-av{width:38px;height:38px}
  .ora-av{flex:none;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 35% 30%,#FBF1D8,#C9A96A 70%);color:#17130c;font:600 15px 'Bodoni Moda',Georgia,serif;box-shadow:0 0 0 3px rgba(201,169,106,.25)}
  .ora-panel{position:fixed;right:20px;bottom:20px;z-index:9999;width:min(400px,calc(100vw - 24px));height:min(640px,calc(100dvh - 40px));display:flex;flex-direction:column;border-radius:24px;overflow:hidden;
    background:#fffdf9;box-shadow:0 40px 100px -30px rgba(20,14,6,.55),0 0 0 1px rgba(184,155,94,.25);font:15px/1.5 Jost,system-ui,sans-serif;color:#1d1a17;animation:oraIn .22s ease}
  @keyframes oraIn{from{opacity:0;transform:translateY(14px) scale(.98)}}
  .ora-head{display:flex;align-items:center;gap:12px;padding:14px 16px;background:linear-gradient(180deg,#1f1b18,#0b0a09);color:#F7F3EC}
  .ora-head .ora-av{width:40px;height:40px} .ora-head b{display:block;font:600 17px 'Bodoni Moda',Georgia,serif} .ora-head small{display:block;opacity:.7;font-size:12px}
  .ora-head button{margin-left:auto;background:rgba(255,255,255,.08);border:0;color:#F7F3EC;width:34px;height:34px;border-radius:50%;cursor:pointer;font-size:18px}
  .ora-head .ora-re{margin-left:auto;width:auto;padding:0 12px;border-radius:999px;font-size:12px;white-space:nowrap} .ora-head .ora-re + button{margin-left:6px}
  .ora-body{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:10px;background:radial-gradient(70% 40% at 0% 0%,rgba(201,169,106,.1),transparent 60%)}
  .ora-msg{max-width:88%;padding:11px 14px;border-radius:18px;word-wrap:break-word}
  .ora-msg.bot{align-self:flex-start;background:#fff;border:1px solid rgba(184,155,94,.25);border-top-left-radius:6px;box-shadow:0 6px 18px -12px rgba(20,14,6,.35)}
  .ora-msg.me{align-self:flex-end;background:linear-gradient(180deg,#2a2520,#141210);color:#F7F3EC;border-top-right-radius:6px}
  .ora-msg s{opacity:.55} .ora-msg a{color:#8a6510}
  .ora-chips{display:flex;flex-wrap:wrap;gap:6px;align-self:flex-start;max-width:100%}
  .ora-chips button,.ora-go{border:1px solid rgba(184,155,94,.5);background:#fff8ea;color:#5b4512;border-radius:999px;padding:7px 12px;font:500 13px Jost,system-ui,sans-serif;cursor:pointer}
  .ora-chips button:hover,.ora-go:hover{background:#f6ecd5}
  .ora-go{background:linear-gradient(180deg,#F4E7C8,#C9A96A);color:#17130c;border:0;font-weight:600}
  .ora-label{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#9a8558;align-self:flex-start;margin-top:2px}
  .ora-fb{display:flex;gap:6px;align-items:center;font-size:12px;color:#8b8172;align-self:flex-start}
  .ora-fb button{border:1px solid rgba(0,0,0,.12);background:#fff;border-radius:999px;padding:3px 10px;font-size:12px;cursor:pointer}
  .ora-typing{align-self:flex-start;display:flex;gap:4px;padding:12px 14px;background:#fff;border-radius:18px;border:1px solid rgba(184,155,94,.25)}
  .ora-typing i{width:6px;height:6px;border-radius:50%;background:#C9A96A;animation:oraDot 1s infinite} .ora-typing i:nth-child(2){animation-delay:.15s} .ora-typing i:nth-child(3){animation-delay:.3s}
  @keyframes oraDot{50%{opacity:.25;transform:translateY(-2px)}}
  .ora-form{display:flex;gap:8px;padding:12px;border-top:1px solid rgba(184,155,94,.2);background:#fff}
  .ora-form input{flex:1;border:1px solid rgba(0,0,0,.12);border-radius:999px;padding:11px 16px;font:15px Jost,system-ui,sans-serif;outline:none}
  .ora-form input:focus{border-color:#C9A96A;box-shadow:0 0 0 3px rgba(201,169,106,.18)}
  .ora-form button{border:0;border-radius:999px;padding:0 18px;background:linear-gradient(180deg,#2a2520,#0b0a09);color:#F7F3EC;font:600 14px Jost,system-ui,sans-serif;cursor:pointer}
  @media (max-width:520px){.ora-panel{right:8px;left:8px;bottom:8px;width:auto;height:calc(100dvh - 16px)}.ora-fab span.t{display:none}.ora-fab{padding:8px}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const fab = document.createElement('button');
  fab.className = 'ora-fab'; fab.type = 'button';
  const panel = document.createElement('div');
  panel.className = 'ora-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog');
  document.body.append(fab, panel);
  let lang = pageLang(), lastQ = '';
  const t = (k, ...a) => { const v = UI[lang][k]; return typeof v === 'function' ? v(...a) : v; };
  const renderFab = () => { fab.innerHTML = `<span class="ora-av">O</span><span class="t">${t('open')}</span>`; fab.setAttribute('aria-label', t('open')); };

  function shell() {
    panel.innerHTML = `<div class="ora-head"><span class="ora-av">O</span><div><b>${t('title')}</b><small>${t('sub')}</small></div>
        <button type="button" class="ora-re" data-o="restart">${t('restart')}</button><button type="button" data-o="close" aria-label="${t('close')}">×</button></div>
      <div class="ora-body" aria-live="polite"></div>
      <form class="ora-form"><input maxlength="300" placeholder="${t('placeholder')}" aria-label="${t('placeholder')}"><button type="submit">${t('send')}</button></form>`;
  }
  // Follow the language the person is typing in: header, button & input placeholder too
  function chrome() {
    const h = panel.querySelector('.ora-head small'), re = panel.querySelector('.ora-re'), i = panel.querySelector('.ora-form input'), s = panel.querySelector('.ora-form button');
    if (!h) return;
    h.textContent = t('sub'); re.textContent = t('restart'); i.placeholder = t('placeholder'); i.setAttribute('aria-label', t('placeholder')); s.textContent = t('send');
  }
  const body = () => panel.querySelector('.ora-body');
  const save = () => { try { sessionStorage.setItem(STORE, JSON.stringify({ html: body().innerHTML, lang })); } catch (e) { /* full */ } };
  const scroll = () => { const b = body(); b.scrollTop = b.scrollHeight; };
  function add(html, cls = 'bot') { const d = document.createElement('div'); d.className = cls.startsWith('ora-') ? cls : 'ora-msg ' + cls; d.innerHTML = html; body().appendChild(d); scroll(); return d; }
  const chips = (ids, label) => {
    const list = ids.map((id) => KB.find((e) => e.id === id)).filter(Boolean);
    if (!list.length) return;
    if (label) add(esc(label), 'ora-label');
    add(list.map((e) => `<button type="button" data-ask="${e.id}">${esc(e.q[lang])}</button>`).join(''), 'ora-chips');
  };
  const goBtns = (go = []) => go.length && add(go.map((g) => `<button type="button" class="ora-go" data-go="${esc(g.to)}">${esc(g[lang])} →</button>`).join(''), 'ora-chips');
  const waBtn = () => add(`<button type="button" class="ora-go" data-go="wa">${t('wa')} →</button>`, 'ora-chips');
  function typing(ms) { const d = add('<i></i><i></i><i></i>', 'ora-typing'); return new Promise((r) => setTimeout(() => { d.remove(); r(); }, ms)); }

  function greet() {
    body().innerHTML = '';
    add(t('hello'));
    chips(window.ORA_START || KB.slice(0, 6).map((e) => e.id), t('topics'));
    save();
  }
  async function answer(e, q) {
    await typing(450 + Math.min(700, e.a[lang].length * 2));
    add(fill(e.a[lang]));
    goBtns(e.go);
    const fb = add(`${t('helpful')} <button type="button" data-fb="1" data-topic="${e.id}">${t('yes')}</button><button type="button" data-fb="0" data-topic="${e.id}">${t('no')}</button>`, 'ora-fb');
    fb.dataset.q = q || e.q[lang];
    if (e.rel && e.rel.length) chips(e.rel, t('related'));
    save();
  }
  async function ask(text) {
    const q = text.trim();
    if (!q) return;
    lastQ = q;
    add(esc(q), 'me');
    const m = match(q);
    if (m.lang !== lang) { lang = m.lang; renderFab(); chrome(); }
    const plain = norm(q);
    if (GREET.test(plain) && m.ranked[0].s < 4) { await typing(400); add(t('hi')); chips(window.ORA_START, t('topics')); return save(); }
    if (THANK.test(plain) && m.ranked[0].s < 4) { await typing(400); add(t('thanks')); return save(); }
    const [top, second] = m.ranked;
    if (top.s >= 2.5) {
      await answer(top.e, q);
      if (second && second.s >= Math.max(2.5, top.s * 0.85) && !(top.e.rel || []).includes(second.e.id)) chips([second.e.id], t('related'));
      return save();
    }
    await typing(500);
    add(t('unsure'));
    chips(m.ranked.filter((r) => r.s > 0.5).slice(0, 3).map((r) => r.e.id).concat(m.ranked[0].s <= 0.5 ? (window.ORA_START || []).slice(0, 3) : []));
    add(t('ask'), 'ora-label'); waBtn();
    log('unanswered', q, { lang, score: top.s, topic: top.e.id });
    save();
  }
  function go(to) {
    if (to === 'wa' && window.track) window.track('whatsapp_enquiry', { source: 'ora' });
    if (to === 'wa') return window.open(`https://wa.me/${P.SUPPORT_WHATSAPP || ''}?text=${encodeURIComponent(t('waText', lastQ || ''))}`, '_blank', 'noopener');
    if (to.startsWith('ask:')) { const e = KB.find((x) => x.id === to.slice(4)); if (e) { add(esc(e.q[lang]), 'me'); answer(e); } return; }
    if (to === 'quiz') {
      const q = document.querySelector('[data-qopen]');
      if (q) { close(); return q.click(); }
      return (location.href = BASE + 'index.html?quiz=1#harga');
    }
    if (to.startsWith('#')) {
      const el = document.querySelector(to);
      if (el) { if (innerWidth < 600) close(); return el.scrollIntoView({ behavior: 'smooth' }); }
      return (location.href = BASE + 'index.html' + to);
    }
    location.href = BASE + to;
  }
  function open() {
    lang = pageLang();
    shell();
    const saved = (() => { try { return JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) { return null; } })();
    if (saved && saved.html) { body().innerHTML = saved.html; lang = saved.lang || lang; chrome(); } else greet();
    panel.hidden = false; fab.hidden = true; scroll();
    if (window.track) window.track('ora_open', {}, true);
    setTimeout(() => panel.querySelector('input').focus(), 50);
  }
  function close() { panel.hidden = true; fab.hidden = false; }

  fab.addEventListener('click', open);
  panel.addEventListener('submit', (ev) => { ev.preventDefault(); const i = panel.querySelector('input'); const v = i.value; i.value = ''; ask(v); });
  panel.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.o === 'close') return close();
    if (b.dataset.o === 'restart') { try { sessionStorage.removeItem(STORE); } catch (e) { /* ignore */ } lang = pageLang(); shell(); return greet(); }
    if (b.dataset.ask) { const e = KB.find((x) => x.id === b.dataset.ask); if (e) { add(esc(e.q[lang]), 'me'); lastQ = e.q[lang]; answer(e); } return; }
    if (b.dataset.go) return go(b.dataset.go);
    if (b.dataset.fb) {
      const row = b.closest('.ora-fb'), ok = b.dataset.fb === '1';
      row.innerHTML = ok ? t('thanksFb') : t('sorryFb');
      if (!ok) { waBtn(); log('not_helpful', row.dataset.q, { lang, topic: b.dataset.topic }); }
      save();
    }
  });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !panel.hidden) close(); });
  document.addEventListener('langchange', () => { if (panel.hidden) { lang = pageLang(); renderFab(); } });

  // ---------- load the knowledge base ----------
  function ready() { KB = window.ORA_KB || []; index(); renderFab(); if (params.has('ora')) open(); }
  if (window.ORA_KB) ready();
  else {
    const s = document.createElement('script');
    s.src = new URL(me.dataset.kb || 'assistant-kb.js', BASE).href;
    s.onload = ready;
    document.head.appendChild(s);
  }
  window.Ora = { open, close, ask: (q) => { if (panel.hidden) open(); return ask(q); }, match: (q) => match(q).ranked.slice(0, 3).map((r) => ({ id: r.e.id, s: +r.s.toFixed(2) })) };
})();
