// =====================================================================
//  PLATFORM SETTINGS — brand, prices and backend. Edit this file only.
// =====================================================================
window.PLATFORM = {
  BRAND: 'MAJLISORA',
  BRAND_SUB: 'Majlis + Aura',
  TAGLINE: { ms: 'Majlis anda, tersusun indah.', en: 'Your majlis, beautifully in order.' },
  // Google Apps Script web app URL (see README). Empty = demo mode (no real payments).
  BACKEND_URL: 'https://script.google.com/macros/s/AKfycbwVGHEqUcVbgxA3ydbqKJiLLpPgPZ5px5qq8clhuiOI8LDsTaStOKrHh_xHIGMhqQs/exec',
  SUPPORT_WHATSAPP: '60145284585',
  SUPPORT_EMAIL: 'hello@majlisora.com',
  CURRENCY: 'RM',
  PAYMENT_PROVIDER: 'Billplz',            // shown to buyers; the backend decides the real gateway

  // Wedding links. PUBLIC_HOST empty = the address this site runs on (e.g. you.github.io/majlisora).
  // SUBDOMAIN_ROOT: set to 'majlisora.com' only after the edge worker is live (see README → Domains).
  // Keep SUBDOMAIN_ROOT and DOMAIN_ADDON_PRICE the same as Apps Script (SUBDOMAIN_ROOT property / DOMAIN_ADDON_PRICE).
  PUBLIC_HOST: 'majlisora.com',
  SUBDOMAIN_ROOT: 'majlisora.com',
  DOMAIN_ADDON_PRICE: 79,
  // Live link for music control (iPad → laptop). Empty = wss://<PUBLIC_HOST> (the edge worker's /live route).
  LIVE_BASE: '',

  // One-time price per event (pilot prices, Dec 2026). `flags` switch features on inside the wedding app.
  // Keep ids, prices, flags and domains the same as PLANS_ in apps-script/Code.gs.
  PLANS: [
    {
      id: 'kenangan', name: 'Kenangan', price: 129,
      blurb: { ms: 'Setiap detik tetamu, satu album', en: 'Every guest moment, one album' },
      flags: { invite: false, pass: false, album: true, hub: false, usher: false, live: false, seating: false, music: false },
      domains: { sub: false, custom: false, customAddon: false },
      features: [
        { ms: 'Album tetamu — gambar & video tanpa app (QR meja)', en: 'Guest album — photos & videos, no app (table QR)' },
        { ms: 'Paparan langsung di skrin dewan', en: 'Live slideshow on the hall screen' },
        { ms: 'Lulus dahulu sebelum dipaparkan', en: 'Approve before anything is shown' },
        { ms: 'Kad QR meja sedia cetak', en: 'Print-ready table QR cards' },
        { ms: 'Semua kenangan disimpan untuk anda', en: 'Every memory kept for you' }
      ]
    },
    {
      id: 'majlis', name: 'Majlis', price: 249, popular: true,
      blurb: { ms: 'Paling popular — jemputan, RSVP & kenangan', en: 'Most popular — invitation, RSVP & memories' },
      flags: { invite: true, pass: true, album: true, hub: true, usher: false, live: false, seating: false, music: false },
      domains: { sub: true, custom: false, customAddon: true },
      features: [
        { ms: 'Semua dalam Kenangan', en: 'Everything in Kenangan' },
        { ms: 'Kad jemputan digital (30 tema) + RSVP slot masa', en: 'Digital invitation (30 themes) + RSVP time slots' },
        { ms: 'Pas majlis terus ke WhatsApp + peringatan', en: 'Reception pass to WhatsApp + reminders' },
        { ms: 'Menu, pelan dewan, aturcara & kisah cinta', en: 'Menu, hall plan, programme & love story' },
        { ms: 'Dashboard senarai tetamu & eksport', en: 'Guest list dashboard & export' }
      ]
    },
    {
      id: 'pro', name: 'Majlis Pro', price: 449,
      blurb: { ms: 'Untuk majlis besar — sistem cadangkan, anda tekan', en: 'For big weddings — the system suggests, you tap' },
      flags: { invite: true, pass: true, album: true, hub: true, usher: true, live: true, seating: false, music: true },
      domains: { sub: true, custom: true, customAddon: false },
      features: [
        { ms: 'Semua dalam Majlis', en: 'Everything in Majlis' },
        { ms: 'Aplikasi Usher: urus & kemas kini majlis di lokasi', en: 'Usher App: update & manage the majlis onsite' },
        { ms: 'Kiraan tetamu & cenderahati secara langsung', en: 'Live guest & door-gift count' },
        { ms: 'Dashboard Live + cadangan tindakan', en: 'Live dashboard + recommended actions' },
        { ms: 'Kawalan muzik majlis dari iPad (tanpa wayar)', en: 'Wedding music controlled from an iPad (wireless)' },
        { ms: 'Sambung telefon usher dengan kod 6 digit — siap dalam seminit', en: 'Connect ushers’ phones with a 6-digit code — ready in a minute' }
      ]
    },
    {
      id: 'prestige', name: 'Majlis Prestige', price: 899, prestige: true,
      // Prestige is presented in English in every language (luxury tier) — Prestige weddings' staff screens are English too
      english: true,
      blurb: { ms: 'For distinguished weddings — scan, straight to the table', en: 'For distinguished weddings — scan, straight to the table' },
      flags: { invite: true, pass: true, album: true, hub: true, usher: true, live: true, seating: true, music: true },
      domains: { sub: true, custom: true, customAddon: false },
      features: [
        { ms: 'Everything in Majlis Pro', en: 'Everything in Majlis Pro' },
        { ms: 'QR check-in on iPad — a second per guest', en: 'QR check-in on iPad — a second per guest' },
        { ms: 'Automatic seating: the table appears instantly', en: 'Automatic seating: the table appears instantly' },
        { ms: 'VIP & family tables, VIP arrival alerts', en: 'VIP & family tables, VIP arrival alerts' },
        { ms: 'Guest pass with QR & table number', en: 'Guest pass with QR & table number' },
        { ms: 'Wedding music controlled from any tablet', en: 'Wedding music controlled from any tablet' },
        { ms: 'Arrival report: who came, when & at which table', en: 'Arrival report: who came, when & at which table' }
      ]
    }
  ],
  // Older plan ids (before the Dec 2026 pilot pricing) still open correctly
  LEGACY_PLANS: { asas: 'majlis', premium: 'majlis', platinum: 'pro' },
  // Product film on the landing page: a vertical .mp4 in assets/video/ (9:16), or a YouTube video id. Empty = hidden.
  // DEMO_VIDEO_POSTER: still image shown before it plays. DEMO_VIDEO_SOUND: true once the film has music/voiceover.
  // Per language: { ms: '…', en: '…' } (a plain string works too).
  DEMO_VIDEO: { ms: 'assets/video/majlisora-demo-ms.mp4', en: 'assets/video/majlisora-demo-en.mp4' },
  DEMO_VIDEO_POSTER: { ms: 'assets/video/majlisora-demo-poster-ms.jpg', en: 'assets/video/majlisora-demo-poster-en.jpg' },
  DEMO_VIDEO_SOUND: false,
  // Emotional photo band under the hero (a photo you own or licensed, e.g. 'assets/hero-wedding.jpg'). Empty = hidden.
  HERO_IMAGE: '',
  // Google Analytics 4 measurement id (e.g. 'G-XXXXXXXXXX'). Empty = no analytics.
  GA4_ID: '',
  // Meta Pixel id (Facebook / Instagram ads → Events Manager), e.g. '1234567890123456'. Empty = off.
  META_PIXEL_ID: '1636114801034359',
  // TikTok Pixel id (TikTok Ads Manager → Assets → Events), e.g. 'C1ABCD2EFGH3IJ4KLMNO'. Empty = off.
  TIKTOK_PIXEL_ID: '',
  // Launch offer: the first `slots` couples get `pct` % off the plan price. The backend enforces it and reports places left.
  PROMO: { id: 'perintis', slots: 20, pct: 40, name: { ms: 'Pasangan Perintis', en: 'Founding Couples' } },
  // Planner Studio (B2B) — sold by WhatsApp during the pilot
  STUDIO: { price: 199, events: 5 },

  // Sample wedding shown in all "See a sample" demos (no real data)
  DEMO_WEDDING: {
    plan: 'prestige', theme: 'peranakan-kaca', host: 'groom', hashtag: '#AimanSofeaSelamanya',
    groom: { full: 'Muhammad Aiman Bin Rashid', short: 'Aiman' },
    bride: { full: 'Nur Sofea Binti Kamal', short: 'Sofea' },
    groomParents: { father: 'Rashid Bin Ahmad', mother: 'Faridah Binti Yusof' },
    brideParents: { father: 'Kamal Bin Hassan', mother: 'Rohana Binti Ismail' },
    date: '2027-08-14', startTime: '11:00', endTime: '16:00', slotMinutes: 60, totalPax: 800,
    venue: { name: 'Dewan Seri Melati', address: 'Seksyen 7, 40000 Shah Alam, Selangor' },
    contacts: {
      groom: [{ name: 'Aiman', role: { ms: 'Pengantin Lelaki', en: 'Groom' }, phone: '60123456789' }],
      bride: [{ name: 'Sofea', role: { ms: 'Pengantin Perempuan', en: 'Bride' }, phone: '60198765432' }]
    },
    content: {
      story: [
        { when: { ms: 'Universiti', en: 'University' }, title: { ms: 'Pertemuan Pertama', en: 'First Meeting' }, text: { ms: 'Kami bertemu di perpustakaan kampus — berebut buku yang sama.', en: 'We met in the campus library — reaching for the same book.' } },
        { when: { ms: '14 Ogos 2027', en: '14 August 2027' }, title: { ms: 'Selamanya', en: 'Forever' }, text: { ms: 'Hari ini kami melangkah bersama. Terima kasih kerana meraikan kami.', en: 'Today we walk together. Thank you for celebrating with us.' } }
      ]
    }
  }
};
