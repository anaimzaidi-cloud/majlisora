// Languages for MAJLISORA pages.
//   English & Bahasa Melayu are written by hand (native). Other languages use Google's automatic page translation,
//   loaded ONLY after a visitor picks one (nothing is sent to Google otherwise).
//   Default when a visitor has never chosen: their device/browser language → Malay → BM, everything else → English.
window.MJLang = (function () {
  const MORE = [
    ['zh-CN', '中文 (简体)'], ['zh-TW', '中文 (繁體)'], ['ta', 'தமிழ்'], ['id', 'Bahasa Indonesia'], ['ar', 'العربية'],
    ['th', 'ไทย'], ['vi', 'Tiếng Việt'], ['ja', '日本語'], ['ko', '한국어'], ['hi', 'हिन्दी'], ['fr', 'Français'], ['de', 'Deutsch'], ['es', 'Español']
  ];
  const browser = () => (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  /** 'ms' for Malay devices, 'en' otherwise */
  const detect = () => (/^ms\b|^ms-/i.test(browser()) ? 'ms' : 'en');
  const cookie = () => { const m = document.cookie.match(/(?:^|;\s*)googtrans=\/[^/]*\/([^;]+)/); return m ? decodeURIComponent(m[1]) : ''; };
  const auto = () => { const c = cookie(); return MORE.some(([k]) => k === c) ? c : ''; };
  function writeCookie(v) {
    const host = location.hostname, exp = v ? '' : '; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    const val = v ? `googtrans=${v}` : 'googtrans=';
    document.cookie = `${val}; path=/${exp}`;
    if (host.includes('.')) document.cookie = `${val}; path=/; domain=.${host.split('.').slice(-2).join('.')}${exp}`;
  }
  /** Switch to an automatic translation (page reloads); base language becomes English */
  function setAuto(code) { writeCookie(`/en/${code}`); location.reload(); }
  /** Back to a native language (BM / EN) */
  function clearAuto() { if (!auto()) return false; writeCookie(''); location.reload(); return true; }

  // A browser on a language we translate automatically → offer it once (never automatic)
  function suggestion() {
    const b = browser().toLowerCase(), hit = MORE.find(([k]) => b === k.toLowerCase() || b.startsWith(k.split('-')[0] + '-') || b === k.split('-')[0]);
    if (!hit || auto() || localStorage.getItem('mj_lang_offer')) return null;
    return hit;
  }

  /** <select> with every language. current: 'ms' | 'en'. onNative(lang) switches the page's own language. */
  function picker(current, onNative, cls = 'lang-select') {
    const sel = document.createElement('select');
    sel.className = cls; sel.setAttribute('aria-label', 'Language'); sel.setAttribute('translate', 'no');
    const a = auto();
    sel.innerHTML = `<option value="en">English</option><option value="ms">Bahasa Melayu</option>
      <optgroup label="Auto-translate">${MORE.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</optgroup>`;
    sel.value = a || current;
    sel.addEventListener('change', () => {
      const v = sel.value;
      if (v === 'en' || v === 'ms') { onNative(v); clearAuto(); } else { onNative('en'); setAuto(v); }
    });
    return sel;
  }

  // Load Google's translator only when an automatic language is active
  function boot() {
    const a = auto();
    const css = document.createElement('style');
    css.textContent = `.lang-select{appearance:none;-webkit-appearance:none;border:1px solid rgba(0,0,0,.14);background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23887' stroke-width='1.5'/%3E%3C/svg%3E") no-repeat right 10px center;
      border-radius:999px;padding:7px 28px 7px 12px;font:600 12px Jost,system-ui,sans-serif;letter-spacing:.04em;color:#3a332b;cursor:pointer;max-width:150px}
      .lang-select:focus{outline:none;border-color:#C9A96A;box-shadow:0 0 0 3px rgba(201,169,106,.2)}
      .goog-te-banner-frame,.skiptranslate>iframe,#goog-gt-tt,.goog-te-balloon-frame{display:none!important}body{top:0!important}
      .goog-text-highlight{background:none!important;box-shadow:none!important}
      .mj-auto{position:fixed;left:12px;bottom:12px;z-index:9990;display:flex;gap:8px;align-items:center;padding:8px 12px;border-radius:999px;background:#1d1a17;color:#F7F3EC;font:500 12px Jost,system-ui,sans-serif;box-shadow:0 10px 30px -10px rgba(0,0,0,.5)}
      .mj-auto button{border:0;background:#C9A96A;color:#17130c;border-radius:999px;padding:4px 10px;font:600 11px Jost,system-ui,sans-serif;cursor:pointer}
      .mj-offer{position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:9991;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);padding:10px 14px;border-radius:16px;background:#fff;border:1px solid rgba(184,155,94,.5);box-shadow:0 20px 40px -20px rgba(0,0,0,.35);font:500 13px Jost,system-ui,sans-serif;color:#2a241d}
      .mj-offer button{border:0;border-radius:999px;padding:6px 12px;font:600 12px Jost,system-ui,sans-serif;cursor:pointer;background:#f3ecdf;color:#3a332b}.mj-offer button.go{background:#1d1a17;color:#fff}`;
    document.head.appendChild(css);
    // keep the brand name & prices untouched by translation
    const protect = () => document.querySelectorAll('.wordmark, .brand, [data-price], .price, .notranslate-auto').forEach((el) => el.setAttribute('translate', 'no'));
    protect();
    if (a) {
      window.googleTranslateElementInit = function () {
        const host = document.createElement('div'); host.id = 'google_translate_element'; host.style.display = 'none'; document.body.appendChild(host);
        new window.google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false }, 'google_translate_element');
      };
      const s = document.createElement('script');
      s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit'; s.async = true;
      document.head.appendChild(s);
      const name = (MORE.find(([k]) => k === a) || [])[1] || a;
      const chip = document.createElement('div'); chip.className = 'mj-auto'; chip.setAttribute('translate', 'no');
      chip.innerHTML = `<span>🌐 ${name} · auto-translated</span><button type="button">English</button>`;
      chip.querySelector('button').onclick = () => { writeCookie(''); location.reload(); };
      document.body.appendChild(chip);
      return;
    }
    const s = suggestion();
    if (s) {
      const box = document.createElement('div'); box.className = 'mj-offer'; box.setAttribute('translate', 'no');
      box.innerHTML = `<span>🌐 View this page in <b>${s[1]}</b>?</span><button type="button" class="go">${s[1]}</button><button type="button">No, thanks</button>`;
      box.querySelector('.go').onclick = () => { localStorage.setItem('mj_lang_offer', '1'); setAuto(s[0]); };
      box.querySelectorAll('button')[1].onclick = () => { localStorage.setItem('mj_lang_offer', '1'); box.remove(); };
      document.body.appendChild(box);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  return { MORE, detect, auto, setAuto, clearAuto, picker };
})();
