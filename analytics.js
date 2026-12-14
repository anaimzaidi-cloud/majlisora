// Website funnel measurement (Google Analytics 4). Inactive until PLATFORM.GA4_ID is set in platform-config.js.
// Events: view_pricing · view_demo · select_package · begin_checkout · purchase · whatsapp_enquiry · ora_open
// Use anywhere: track('event_name', { ...params }). Never send names, phones, emails or guest data.
(function () {
  const P = window.PLATFORM || {};
  const id = P.GA4_ID;
  const page = location.pathname.split('/').pop() || 'index.html';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (id) {
    const s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', id, { anonymize_ip: true });
  }
  const sent = new Set();
  window.track = function (name, params = {}, once) {
    if (once) { if (sent.has(name + JSON.stringify(params))) return; sent.add(name + JSON.stringify(params)); }
    const p = { page, ...params };
    if (id) gtag('event', name, p);
    if (/^(localhost|127\.)/.test(location.hostname)) console.debug('[track]', name, p);
  };

  // Clicks anywhere: WhatsApp, demo cards, plan buttons
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.href || '';
    if (/wa\.me|api\.whatsapp\.com/.test(href)) track('whatsapp_enquiry', { source: a.dataset.demo ? 'demo' : 'link' });
    if (a.dataset.demo) track('view_demo', { demo: a.dataset.demo });
    const m = href.match(/checkout\.html\?plan=([a-z]+)/);
    if (m) track('select_package', { plan: m[1], from: page });
  }, true);

  // Pricing seen (once per visit)
  const watch = (sel, name) => {
    const el = document.querySelector(sel);
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { track(name, {}, true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el);
  };
  document.addEventListener('DOMContentLoaded', () => { watch('#harga', 'view_pricing'); watch('#demo', 'view_demo_section'); });
})();
