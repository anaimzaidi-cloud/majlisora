// Shared helpers for the sales site: brand, icons, plans, API (real backend or built-in demo).
window.Site = (function () {
  const P = window.PLATFORM;
  // One address for people and Google: the old github.io copy forwards to majlisora.com
  if (P.PUBLIC_HOST && /\.github\.io$/i.test(location.hostname)) {
    location.replace('https://' + P.PUBLIC_HOST + location.pathname.replace(/^\/[^/]+/, '') + location.search + location.hash);
  }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const params = new URLSearchParams(location.search);
  const DEMO = !P.BACKEND_URL || params.has('demo');
  const siteBase = () => new URL('./', location.href).href;
  const rm = (n) => `${P.CURRENCY}${n}`;
  // Address shown in "your link" examples, e.g. majlisora.com or you.github.io/majlisora
  const publicHost = () => P.PUBLIC_HOST || siteBase().replace(/^https?:\/\//, '').replace(/\/$/, '');
  // Link / domain benefits per plan (added to the plan's feature list)
  function domainFeatures(plan) {
    const d = plan.domains || {}, host = publicHost(), root = P.SUBDOMAIN_ROOT;
    const out = [{ ms: `Pautan pilihan anda: ${host}/nama-anda`, en: `Your own link: ${host}/your-names` }];
    if (d.sub && root) out.push({ ms: `Subdomain: nama-anda.${root}`, en: `Subdomain: your-names.${root}` });
    if (d.custom) out.push({ ms: 'Domain sendiri termasuk 1 tahun (cth. aimansofea.com)', en: 'Own domain included for 1 year (e.g. aimansofea.com)' });
    else if (d.customAddon) out.push({ ms: `Domain sendiri — tambahan ${rm(P.DOMAIN_ADDON_PRICE)}`, en: `Own domain — ${rm(P.DOMAIN_ADDON_PRICE)} add-on` });
    return out;
  }
  const planFeatures = (plan) => plan.features.concat(domainFeatures(plan));

  // ---------- Language (BM / EN) ----------
  // Static text: <span lang="ms">…</span><span lang="en">…</span>. Placeholders: data-ph-ms / data-ph-en.
  // Page title: <html data-title-ms="…" data-title-en="…">. JS text: Site.L({ ms, en }).
  // Default: the visitor's choice → their device language (Malay → BM, anything else → English). Auto-translation runs on top of English.
  const MJ = window.MJLang;
  let lang = (MJ && MJ.auto()) ? 'en' : (params.get('lang') || localStorage.getItem('majlisora_lang') || (MJ ? MJ.detect() : 'en')) === 'ms' ? 'ms' : 'en';
  const L = (o) => (o && typeof o === 'object' ? o[lang] || o.ms || o.en || '' : o ?? '');
  function setLang(l) {
    lang = l === 'en' ? 'en' : 'ms';
    localStorage.setItem('majlisora_lang', lang);
    const h = document.documentElement;
    h.classList.remove('l-ms', 'l-en'); h.classList.add('l-' + lang); h.lang = lang;
    $$('[data-ph-' + lang + ']').forEach((el) => { el.placeholder = el.getAttribute('data-ph-' + lang); });
    const tt = h.getAttribute('data-title-' + lang); if (tt) document.title = tt.replace('{{brand}}', P.BRAND);
    $$('.lang-toggle button').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
    $$('[data-langtoggle] select').forEach((s) => { if (!(MJ && MJ.auto())) s.value = lang; });
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }
  document.documentElement.classList.add('l-' + lang);

  // MAJLISORA mark "Dwi Gerbang": an M of two archways (two families, one majlis) crowned by the aura spark
  const MARK = '<svg viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g stroke="currentColor">' +
    '<path d="M22 98V58a19 19 0 0 1 38 0v40M60 58a19 19 0 0 1 38 0v40" stroke-width="6.5"/>' +
    '<path d="M32 98V60a9 9 0 0 1 18 0v38M70 98V60a9 9 0 0 1 18 0v38" stroke-width="2.2" opacity=".55"/></g>' +
    '<path d="M60 12l3.2 8.3 8.3 3.2-8.3 3.2L60 35l-3.2-8.3-8.3-3.2 8.3-3.2z" fill="#E6D8B8"/></svg>';

  // ---------- Icons (inline SVG, stroke style) ----------
  const ICONS = {
    check: '<path d="M5 12.5l4.2 4.2L19 7"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6c2.6.2 4.6 2 5.4 5.4"/>',
    chat: '<path d="M4 18.5l1.2-3.6A8 8 0 1 1 9 19.4z"/><path d="M9 10.5c.5 2 2 3.5 4 4l1.3-1.2 2 .9-.4 1.8c-3.6.3-7.6-3.6-7.3-7.3l1.8-.4.9 2z"/>',
    camera: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.3" r="3.6"/>',
    qr: '<rect x="3.5" y="3.5" width="6" height="6" rx="1"/><rect x="14.5" y="3.5" width="6" height="6" rx="1"/><rect x="3.5" y="14.5" width="6" height="6" rx="1"/><path d="M14.5 14.5h2.5v2.5M20.5 14.5v6h-6M17 20.5v-2"/>',
    map: '<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
    heart: '<path d="M12 20s-7-4.3-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.7 12 20 12 20z"/>',
    tablet: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    gift: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19v-3h-19zM12 6v14.5M12 6S10.5 2.5 8 3s-1.5 3 4 3zM12 6s1.5-3.5 4-3 1.5 3-4 3z"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    bank: '<path d="M3 9.5L12 4l9 5.5zM5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18"/>',
    bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1.1-1.6-1.1-2.8 0-1 .8-1.6 1.9-1.6H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.2" r="1.2"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>'
  };
  const ico = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
  function decorate(root = document) {
    $$('[data-ico]', root).forEach((el) => { el.innerHTML = ico(el.dataset.ico); el.removeAttribute('data-ico'); });
    $$('[data-brand]', root).forEach((el) => { el.textContent = P.BRAND; });
    $$('.mark:empty', root).forEach((el) => { el.innerHTML = MARK; });
    $$('[data-wa]', root).forEach((el) => { el.href = `https://wa.me/${P.SUPPORT_WHATSAPP}?text=${encodeURIComponent(el.dataset.wa || (lang === 'en' ? `Hi, I'm interested in ${P.BRAND}` : `Hai, saya berminat dengan ${P.BRAND}`))}`; });
    $$('[data-langtoggle]:empty', root).forEach((el) => {
      if (MJ) { el.appendChild(MJ.picker(lang, (l) => setLang(l))); return; } // English, BM + auto-translated languages
      el.className = 'lang-toggle';
      el.innerHTML = '<button type="button" data-lang="ms">BM</button><button type="button" data-lang="en">EN</button>';
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) setLang(b.dataset.lang); });
    });
    document.title = document.title.replace('{{brand}}', P.BRAND);
    if (root === document) setLang(lang);
  }

  // ---------- Demo backend (no accounts needed — same flow as the real one) ----------
  const LS = { orders: 'wp_demo_orders', tenants: 'wp_demo_tenants', mails: 'wp_demo_mails' };
  const load = (k) => JSON.parse(localStorage.getItem(k) || (k === LS.mails ? '[]' : '{}'));
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const rid = (n) => Math.random().toString(36).slice(2, 2 + n);
  const LL = (l, ms, en) => (l === 'en' ? en : ms);
  const mail = (to, subject, body) => { const m = load(LS.mails); m.unshift({ to, subject, body, at: new Date().toISOString() }); save(LS.mails, m.slice(0, 50)); };
  const planOf = (id) => P.PLANS.find((p) => p.id === ((P.LEGACY_PLANS || {})[id] || id)) || P.PLANS[0];
  // ---------- Launch offer (Pasangan Perintis): live places from the backend; demo = all places free ----------
  let promo = P.PROMO ? { ...P.PROMO, left: P.PROMO.slots } : null;
  const promoPrice = (price) => (promo ? Math.round(price * (100 - promo.pct) / 100) : price);
  const loadPromo = async () => {
    if (!P.PROMO || DEMO) return promo;
    try {
      const r = await (await fetch(P.BACKEND_URL + '?action=plans')).json();
      promo = r && r.ok && r.promo ? { ...P.PROMO, ...r.promo } : null;
    } catch (e) { /* keep the config default while offline */ }
    document.dispatchEvent(new CustomEvent('promochange'));
    return promo;
  };
  const RESERVED = ['app', 'assets', 'api', 'admin', 'www', 'setup', 'checkout', 'owner', 'terms', 'thankyou', 'pay-demo', 'index', 'majlisora', 'mail', 'edge', 'demo', 'help', 'support', 'account', 'signin', 'login'];
  const slugify = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
  const cleanDomain = (x) => { const d = String(x || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, ''); return /^(?=.{4,63}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d) ? d : ''; };
  const rightsOf = (o) => { const d = planOf(o.plan).domains || {}; return { path: true, sub: !!(d.sub && P.SUBDOMAIN_ROOT), custom: !!(d.custom || (d.customAddon && o.domainAddon)), customAddon: !!(d.customAddon && !o.domainAddon) }; };
  const demo = {
    createOrder(b) {
      const plan = planOf(b.plan);
      if (!plan || !b.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(b.email || '') || String(b.phone || '').replace(/\D/g, '').length < 9) return { ok: false, error: 'INVALID' };
      const orders = load(LS.orders);
      const orderId = 'OR' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + rid(6).toUpperCase();
      const billCode = 'demo' + rid(6);
      const addon = !!b.domainAddon && !!(plan.domains || {}).customAddon;
      orders[orderId] = { orderId, created: new Date().toISOString(), plan: b.plan, amount: promoPrice(plan.price) + (addon ? P.DOMAIN_ADDON_PRICE : 0), name: b.name, email: b.email.toLowerCase(), phone: b.phone,
        coupleNames: b.coupleNames || '', weddingDate: b.weddingDate || '', theme: b.theme || 'peranakan-kaca', status: 'pending', billCode, setupToken: '', slug: '', siteBase: b.siteBase,
        lang: b.lang === 'en' ? 'en' : 'ms', gateway: 'billplz', domainAddon: addon };
      save(LS.orders, orders);
      return { ok: true, orderId, paymentUrl: `pay-demo.html?order=${orderId}&bill=${billCode}&demo` };
    },
    demoPay(b) {
      const orders = load(LS.orders), o = orders[b.orderId];
      if (!o || o.billCode !== b.billCode) return { ok: false, error: 'NOT_FOUND' };
      if (b.success && o.status === 'pending') {
        Object.assign(o, { status: 'paid', paidAt: new Date().toISOString(), refno: 'BPDEMO' + rid(6).toUpperCase(), setupToken: 'st' + rid(16) });
        mail(o.email, LL(o.lang, 'Pembayaran diterima — mula setup majlis anda', 'Payment received — set up your wedding'), `${o.name} · RM${o.amount} (${planOf(o.plan).name}) · ${o.siteBase}setup.html?token=${o.setupToken}&demo`);
        mail('owner@' + P.BRAND.toLowerCase() + '.my', `Jualan baharu: ${planOf(o.plan).name} RM${o.amount}`, `${o.name} · ${o.email} · ${o.orderId}`);
      } else if (!b.success && o.status === 'pending') o.status = 'failed';
      save(LS.orders, orders);
      return { ok: true };
    },
    orderStatus(b) {
      const o = load(LS.orders)[b.orderId];
      if (!o || o.billCode !== b.billCode) return { ok: false, error: 'NOT_FOUND' };
      return { ok: true, status: o.status, plan: o.plan, email: o.email, setupToken: ['paid', 'live'].includes(o.status) ? o.setupToken : '' };
    },
    checkSlug(b) {
      const slug = slugify(b.slug);
      if (slug.length < 3) return { ok: true, slug, available: false, reason: 'SHORT' };
      if (RESERVED.includes(slug) || /^demo/.test(slug)) return { ok: true, slug, available: false, reason: 'RESERVED' };
      const mine = Object.values(load(LS.orders)).find((x) => x.setupToken === b.token && x.slug === slug);
      if (load(LS.tenants)[slug] && !mine) return { ok: true, slug, available: false, reason: 'TAKEN' };
      return { ok: true, slug, available: true };
    },
    setupLoad(b) {
      const o = Object.values(load(LS.orders)).find((x) => x.setupToken && x.setupToken === b.token);
      if (!o) return { ok: false, error: 'NOT_FOUND' };
      const cfg0 = o.slug ? load(LS.tenants)[o.slug] : null;
      return { ok: true, plan: o.plan, slug: o.slug, config: cfg0, locks: cfg0 ? demoLocks(cfg0) : null, domains: rightsOf(o), subRoot: P.SUBDOMAIN_ROOT,
        domain: o.slug ? { name: o.domain || '', status: o.domainStatus || '', mode: o.domainMode || '' } : null,
        order: { name: o.name, email: o.email, coupleNames: o.coupleNames, weddingDate: o.weddingDate, theme: o.theme } };
    },
    saveSetup(b) {
      const orders = load(LS.orders), o = Object.values(orders).find((x) => x.setupToken && x.setupToken === b.token);
      if (!o) return { ok: false, error: 'NOT_FOUND' };
      const d = b.data;
      if (!d.groom?.short || !d.bride?.short || !d.groom?.full || !d.bride?.full || !d.date || !d.venue?.name || d.startTime >= d.endTime) return { ok: false, error: 'INVALID' };
      const rights = rightsOf(o);
      const want = rights.custom ? cleanDomain(b.domain) : '';
      if (b.domain && rights.custom && !want) return { ok: false, error: 'INVALID_DOMAIN' };
      const created = !o.slug;
      let slug = o.slug;
      const prev = slug ? load(LS.tenants)[slug] : null;
      if (prev) {
        const lk = demoLocks(prev);
        if (lk.passed) return { ok: false, error: 'WEDDING_PASSED' };
        if (d.date !== prev.date && (d.date < lk.minDate || d.date > lk.maxDate)) return { ok: false, error: 'DATE_LIMIT', minDate: lk.minDate, maxDate: lk.maxDate };
        d.firstDate = lk.firstDate;
      } else d.firstDate = d.date;
      if (!slug) {
        if (b.slug) { const c = demo.checkSlug({ slug: b.slug, token: b.token }); if (!c.available) return { ok: false, error: 'SLUG_TAKEN', reason: c.reason }; slug = c.slug; }
        else slug = slugify(d.groom.short + '-' + d.bride.short).slice(0, 26) + '-' + rid(4);
      }
      const cfg = { ...d, plan: o.plan, slots: WP.buildSlots(d.startTime, d.endTime, Number(d.slotMinutes) || 60),
        contacts: { groom: (d.contacts.groom || []).filter((c) => c.name && c.phone).map((c) => ({ ...c, phone: '6' + c.phone.replace(/\D/g, '').replace(/^6/, ''), role: { ms: 'Pihak Pengantin Lelaki', en: "Groom's side" } })),
                    bride: (d.contacts.bride || []).filter((c) => c.name && c.phone).map((c) => ({ ...c, phone: '6' + c.phone.replace(/\D/g, '').replace(/^6/, ''), role: { ms: 'Pihak Pengantin Perempuan', en: "Bride's side" } })) },
        content: d.story ? { story: [{ when: { ms: 'Kisah kami', en: 'Our story' }, title: { ms: 'Kisah Kami', en: 'Our Story' }, text: { ms: d.story, en: d.story } }] } : undefined };
      delete cfg.story;
      const tenants = load(LS.tenants); tenants[slug] = cfg; save(LS.tenants, tenants);
      if (want && want !== o.domain) Object.assign(o, { domain: want, domainStatus: 'requested', domainMode: b.domainMode === 'own' ? 'own' : 'buy' });
      Object.assign(o, { slug, status: 'live' }); save(LS.orders, orders);
      const links = linksFor(b.appBase, slug, o);
      if (created) mail(o.email, LL(o.lang, `Majlis anda sudah siap! — ${d.groom.short} & ${d.bride.short}`, `Your wedding is live! — ${d.groom.short} & ${d.bride.short}`), `${links.invite}\n${links.dashboard} (key: demo)`);
      return { ok: true, slug, adminKey: 'demo', links, created, domain: { name: o.domain || '', status: o.domainStatus || '' } };
    },
    signInStart(b) {
      const email = String(b.email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'INVALID' };
      const has = Object.values(load(LS.orders)).some((o) => o.email === email && ['paid', 'live'].includes(o.status));
      if (has) mail(email, 'MAJLISORA sign-in code: 123456', 'Enter 123456 on the sign-in page.');
      return { ok: true, demoCode: has ? '123456' : '' };
    },
    signInVerify(b) {
      if (String(b.code) !== '123456') return { ok: false, error: 'BAD_CODE' };
      const email = String(b.email || '').trim().toLowerCase();
      return { ok: true, email, token: 'demo.' + btoa(email), expires: new Date(Date.now() + 60 * 864e5).toISOString() };
    },
    myWeddings(b) {
      const email = String(b.token || '').startsWith('demo.') ? atob(String(b.token).slice(5)) : '';
      if (!email) return { ok: false, error: 'SIGNED_OUT' };
      const tenants = load(LS.tenants);
      const appBase = new URL('app/', location.href).href;
      const weddings = Object.values(load(LS.orders)).filter((o) => o.email === email && ['paid', 'live'].includes(o.status)).reverse().map((o) => {
        const c = o.slug ? tenants[o.slug] : null;
        const out = { orderId: o.orderId, plan: o.plan, planName: planOf(o.plan).name, paidAt: o.paidAt, setupUrl: `${o.siteBase}setup.html?token=${o.setupToken}&demo`, slug: o.slug || '', couple: o.coupleNames, date: o.weddingDate };
        if (!c) return out;
        return { ...out, couple: `${c.groom.short} & ${c.bride.short}`, date: c.date, adminKey: 'demo', links: linksFor(appBase, o.slug, o), status: 'live',
          expired: Date.now() > new Date(c.date + 'T00:00:00').getTime() + 90 * 864e5 };
      });
      return { ok: true, email, weddings };
    },
    ownerData(b) {
      if (b.ownerKey !== 'demo') return { ok: false, error: 'UNAUTHORIZED' };
      const tenants = load(LS.tenants), orders = Object.values(load(LS.orders));
      return { ok: true, orders, subRoot: P.SUBDOMAIN_ROOT, gateway: 'billplz (demo)',
        tenants: Object.entries(tenants).filter(([slug]) => !slug.startsWith('demo-preview-')).map(([slug, c]) => {
          const o = orders.find((x) => x.slug === slug) || {};
          return { slug, plan: c.plan, eventDate: c.date, status: 'live', email: o.email, domain: o.domain || '', domainStatus: o.domainStatus || '', domainMode: o.domainMode || '' };
        }), mails: load(LS.mails) };
    },
    ownerMarkPaid(b) { const o = load(LS.orders)[b.orderId]; return o ? demo.demoPay({ orderId: o.orderId, billCode: o.billCode, success: true }) : { ok: false }; },
    ownerResend(b) { const o = load(LS.orders)[b.orderId]; if (!o) return { ok: false }; mail(o.email, LL(o.lang, 'Pautan setup majlis anda', 'Your wedding setup link'), `${o.siteBase}setup.html?token=${o.setupToken}&demo`); return { ok: true }; },
    ownerTenantStatus() { return { ok: true }; },
    ownerDomain(b) {
      const orders = load(LS.orders), o = Object.values(orders).find((x) => x.slug === b.slug);
      if (!o) return { ok: false, error: 'NOT_FOUND' };
      const domain = b.domain !== undefined ? cleanDomain(b.domain) : o.domain;
      const status = b.status === 'active' ? 'active' : b.status === 'none' ? '' : 'requested';
      if (status && !domain) return { ok: false, error: 'INVALID_DOMAIN' };
      Object.assign(o, { domain: status ? domain : '', domainStatus: status }); save(LS.orders, orders);
      if (status === 'active') mail(o.email, LL(o.lang, 'Domain anda sudah aktif: ', 'Your domain is live: ') + domain, `https://${domain}/`);
      return { ok: true, domain: o.domain, status };
    }
  };
  // One plan = one wedding (mirrors setupLocks_ in Code.gs; demo has no RSVP count, so names stay editable)
  function demoLocks(cfg) {
    const day = 864e5, first = cfg.firstDate || cfg.date, f = new Date(first + 'T00:00:00Z').getTime();
    const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z').getTime();
    const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
    return { passed: today > new Date(cfg.date + 'T00:00:00Z').getTime(), names: false, firstDate: first, minDate: iso(Math.max(today, f - 365 * day)), maxDate: iso(f + 365 * day) };
  }
  function linksFor(appBase, slug, o) {
    const pl = planOf(o.plan), f = pl.flags, q = `?w=${encodeURIComponent(slug)}${DEMO ? '&demo' : ''}`;
    const short = appBase.replace(/app\/$/, '') + slug;
    const sub = P.SUBDOMAIN_ROOT && (pl.domains || {}).sub ? `https://${slug}.${P.SUBDOMAIN_ROOT}/` : '';
    const custom = o.domain && o.domainStatus === 'active' ? `https://${o.domain}/` : '';
    return { invite: custom || sub || short, short, sub, custom, app: `${appBase}index.html${q}`, domainRequested: o.domainStatus === 'requested' ? o.domain : '',
      dashboard: `${appBase}dashboard.html${q}`, album: f.album ? `${appBase}photos.html${q}` : '',
      print: f.album ? `${appBase}print.html${q}` : '', usher: f.usher ? `${appBase}kaunter.html${q}` : '', screen: f.album ? `${appBase}slideshow.html${q}` : '',
      concierge: f.seating ? `${appBase}concierge.html${q}` : '', audio: f.music ? `${appBase}audio.html${q}` : '' };
  }

  async function call(action, body = {}) {
    if (DEMO) { await new Promise((r) => setTimeout(r, 350)); return demo[action] ? demo[action](body) : { ok: false, error: 'UNKNOWN_ACTION' }; }
    const res = await fetch(P.BACKEND_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...body }) });
    return res.json();
  }

  // Shared reveal-on-scroll
  function reveal() {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    $$('.rv').forEach((el) => io.observe(el));
  }

  document.addEventListener('DOMContentLoaded', () => decorate());
  // Theme card markup (used by landing gallery, checkout & setup pickers)
  const themeCat = (t) => L(window.THEMES.CATS[t.cat]);
  function styleThemeCards(root = document) {
    $$('[data-theme-card]', root).forEach((el) => {
      Object.entries(THEMES.vars(THEMES.get(el.dataset.themeCard))).forEach(([k, v]) => el.style.setProperty(k, v));
    });
  }

  return { P, $, $$, esc, params, DEMO, siteBase, rm, ico, decorate, call, reveal, planOf, planFeatures, domainFeatures, publicHost, slugify, L, setLang, get lang() { return lang; }, MARK, themeCat, styleThemeCards,
    get promo() { return promo; }, promoPrice, loadPromo };
})();
