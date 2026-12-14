// Website funnel measurement: Google Analytics 4 + Meta Pixel (Facebook / Instagram ads) + TikTok Pixel.
// Each one is inactive until its id is set in platform-config.js (GA4_ID, META_PIXEL_ID, TIKTOK_PIXEL_ID).
// Events: view_pricing · view_demo · select_package · begin_checkout · purchase · whatsapp_enquiry · ora_open
// Use anywhere: track('event_name', { ...params }). Never send names, phones, emails or guest data.
(function () {
  const P = window.PLATFORM || {};
  const id = P.GA4_ID, fb = P.META_PIXEL_ID, tt = P.TIKTOK_PIXEL_ID;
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
  // Meta Pixel (official loader)
  if (fb) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', fb); window.fbq('track', 'PageView');
  }
  // TikTok Pixel (official loader)
  if (tt) {
    !function (w, d, t) { w.TiktokAnalyticsObject = t; const ttq = w[t] = w[t] || []; ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
      ttq.setAndDefer = function (o, m) { o[m] = function () { o.push([m].concat(Array.prototype.slice.call(arguments, 0))); }; };
      for (let i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
      ttq.load = function (e) { const s = d.createElement('script'); s.async = true; s.src = 'https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=' + e + '&lib=' + t; d.head.appendChild(s); };
      ttq.load(tt); ttq.page(); }(window, document, 'ttq');
  }
  // Our events → the standard events ad platforms optimise for
  const META = { view_pricing: 'ViewContent', select_package: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'Purchase', whatsapp_enquiry: 'Contact', view_demo: 'ViewContent' };
  const TIKTOK = { view_pricing: 'ViewContent', select_package: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'CompletePayment', whatsapp_enquiry: 'Contact', view_demo: 'ViewContent' };
  const sent = new Set();
  window.track = function (name, params = {}, once) {
    if (once) { if (sent.has(name + JSON.stringify(params))) return; sent.add(name + JSON.stringify(params)); }
    const p = { page, ...params };
    if (id) gtag('event', name, p);
    const money = params.value !== undefined ? { value: Number(params.value) || 0, currency: params.currency || 'MYR' } : {};
    const extra = params.plan ? { content_name: params.plan, content_ids: [params.plan], content_type: 'product' } : {};
    if (fb && META[name]) window.fbq('track', META[name], { ...extra, ...money }, params.transaction_id ? { eventID: params.transaction_id } : undefined);
    if (tt && TIKTOK[name] && window.ttq) window.ttq.track(TIKTOK[name], { ...(params.plan ? { content_id: params.plan, content_type: 'product' } : {}), ...money });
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
