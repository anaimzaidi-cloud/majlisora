/**
 * WEDDING PLATFORM backend — one Google Apps Script for the sales site AND every couple's wedding.
 *  • Platform: orders, ToyyibPay checkout + callback, automatic wedding provisioning, setup wizard,
 *    email automation, seller dashboard.            (section "PLATFORM" at the bottom)
 *  • Weddings: each couple gets their own Google Sheet + Drive album; requests carry ?w=<slug>.
 * See README.md. Run `platformSetup` once after pasting/updating this file.
 */

// ---- Per-wedding values (set by bindTenant_ for every request) ----
let SLOT_IDS = [];
let SLOT_LABELS = {};
let EVENT_DATE = '';
let COUPLE = '';
let EVENT_TEXT = '';      // "Sabtu, 5 Jun 2027 · Dewan …"
let TENANT_ = null;       // tenant record (slug, plan, flags, ids)
let SS_ = null;           // spreadsheet used by sheet_() — the wedding's own sheet, or the platform sheet
// --------------------------------------------------------------------

const DEFAULT_CAPACITY = 200;
const MAX_PAX = 10;
const TZ = 'Asia/Kuala_Lumpur';
const REMINDER_DAYS_BEFORE = 3;
const REMINDER_BATCH = 80;
const PHOTO_LIMITS = { image: 5, video: 1 };
const PHOTO_MAX_BYTES = { image: 15 * 1024 * 1024, video: 150 * 1024 * 1024 };

const RSVP_HEADERS = ['id', 'timestamp', 'name', 'phone', 'attending', 'pax', 'side', 'relation', 'slot', 'group', 'message',
  'checkedIn', 'checkInTime', 'arrivedPax', 'walkIn', 'reconfirm', 'reconfirmTime', 'reminderSent', 'reminderStatus', 'goodies', 'confirmSent',
  'vip', 'table', 'tablePinned', 'seatedAt'];
// Live alerts for the team (VIP arrivals, tables needing extra chairs) — Majlis Prestige
const EVENT_HEADERS = ['id', 'timestamp', 'type', 'text', 'guestId', 'table', 'device'];
const GROUP_HEADERS = ['code', 'name', 'side', 'slot', 'note', 'created'];
const CONFIG_HEADERS = ['key', 'value'];
const USHER_HEADERS = ['token', 'name', 'deviceId', 'created', 'lastSeen', 'revoked'];
const USHER_ACTIONS = ['usherWhoami', 'usherData', 'checkin', 'goodies', 'adminWalkin', 'giftLog', 'photosAdmin', 'setPhotoStatus',
  'seating', 'seatCheckin', 'seatWalkin', 'alerts', 'setMusicCode', 'musicCode'];
const CONTENT_MAX_CHARS = 45000; // story, programme, menu & floor plan edited from the dashboard (one Config cell)
// Door gift tally: one gift per person handed out at the entrance = headcount through the door
const GIFT_HEADERS = ['id', 'timestamp', 'count', 'device'];
const DEFAULT_GIFT_STOCK = 1000;
const PAIR_MINUTES = 30;
const PHOTO_HEADERS = ['id', 'timestamp', 'deviceId', 'name', 'phone', 'caption', 'table', 'type', 'mime', 'size', 'status', 'fileId', 'session', 'uploaded', 'guestId', 'thumb'];

// One wedding's reminders (called for every wedding by the hourly platform trigger)
function sendScheduledReminders_() {
  if (!TENANT_.flags.pass) return null;
  const today = today_();
  const start = Utilities.formatDate(new Date(new Date(EVENT_DATE + 'T12:00:00+08:00').getTime() - REMINDER_DAYS_BEFORE * 864e5), TZ, 'yyyy-MM-dd');
  if (today < start || today >= EVENT_DATE) return null;
  return sendReminders_({});
}

// ---------------- HTTP (wedding) ----------------
function weddingGet_(p) {
  if (p.action === 'tenantConfig') return { ok: true, config: publicTenantConfig_() };
  if (tenantExpired_()) return { ok: false, error: 'EXPIRED' };
  if (!p.action || p.action === 'public') return publicData_(p.g);
  if (p.action === 'photos') return TENANT_.flags.album ? publicPhotos_() : { ok: true, photos: [] };
  if (p.action === 'content') return getContent_();
  return { ok: false, error: 'UNKNOWN_ACTION' };
}

function weddingPost_(b) {
  return json_(weddingAction_(b));
}

const FEATURE_FOR_ACTION_ = {
  photoInit: 'album', photoChunk: 'album', photoDone: 'album', photosAdmin: 'album', setPhotoStatus: 'album', deletePhoto: 'album',
  usherPair: 'usher', usherData: 'usher', giftLog: 'usher', setGiftStock: 'usher', pairCode: 'usher', ushers: 'usher', revokeUsher: 'usher',
  sendReminders: 'pass', testReminder: 'pass', setContent: 'hub', rsvp: 'invite',
  seating: 'seating', seatCheckin: 'seating', seatWalkin: 'seating', setSeating: 'seating', setGuestSeat: 'seating', alerts: 'seating',
  setMusicCode: 'music', musicCode: 'music'
};

function weddingAction_(b) {
    const need = FEATURE_FOR_ACTION_[b.action];
    if (need && !TENANT_.flags[need]) return { ok: false, error: 'NOT_IN_PLAN' };
    // After the active period only the couple (admin key) can still get in — to download their guest list & photos
    if (tenantExpired_() && !(b.key && b.key === TPROPS_().getProperty('ADMIN_KEY'))) return { ok: false, error: 'EXPIRED' };
    switch (b.action) {
      case 'rsvp': return rsvp_(b.data || {});
      case 'lookup': return lookup_(b);
      case 'guest': return guest_(b);
      case 'reconfirm': return reconfirm_(b);
      case 'selfCheckin': return selfCheckin_(b);
      case 'walkin': return walkin_(b);
      case 'photoInit': return photoInit_(b);
      case 'photoChunk': return photoChunk_(b);
      case 'photoDone': return photoDone_(b);
      case 'usherPair': return usherPair_(b);
    }
    const isAdmin = !!b.key && b.key === TPROPS_().getProperty('ADMIN_KEY');
    // Paired usher devices may only do counter work (never settings, deletes or reminders)
    const usher = !isAdmin && USHER_ACTIONS.indexOf(b.action) >= 0 ? findUsher_(b.usherToken) : null;
    if (!isAdmin && !usher) return { ok: false, error: 'UNAUTHORIZED' };
    switch (b.action) {
      case 'usherWhoami': return { ok: true, name: usher ? usher.name : 'Admin' };
      case 'usherData': return usherData_(usher);
      case 'giftLog': return giftLog_(b, usher);
      case 'setGiftStock': return setGiftStock_(b);
      case 'setContent': return setContent_(b);
      case 'pairCode': return pairCode_();
      case 'ushers': return listUshers_();
      case 'revokeUsher': return revokeUsher_(b);
      case 'admin': return adminData_(b);
      case 'addGroup': return addGroup_(b);
      case 'deleteGroup': return deleteRow_('Groups', GROUP_HEADERS, 'code', b.code);
      case 'deleteRsvp': return deleteRow_('RSVP', RSVP_HEADERS, 'id', b.id);
      case 'setCapacity': return setCapacity_(b);
      case 'checkin': return checkin_(b);
      case 'goodies': return goodies_(b);
      case 'adminWalkin': return adminWalkin_(b);
      case 'setCheckinMode': return setCheckinMode_(b);
      case 'photosAdmin': return photosAdmin_();
      case 'setPhotoStatus': return setPhotoStatus_(b);
      case 'deletePhoto': return deletePhoto_(b);
      case 'sendReminders': return sendReminders_(b);
      case 'testReminder': return testReminder_(b);
      case 'seating': return seating_();
      case 'seatCheckin': return seatCheckin_(b, usher);
      case 'seatWalkin': return seatWalkin_(b, usher);
      case 'alerts': return alerts_(b);
      case 'setMusicCode': return setMusicCode_(b);
      case 'musicCode': return { ok: true, code: getConfig_().music_code || '' };
      case 'setSeating': return setSeating_(b);
      case 'setGuestSeat': return setGuestSeat_(b);
    }
    return { ok: false, error: 'UNKNOWN_ACTION' };
}

// ---------------- RSVP ----------------
function publicData_(code) {
  const rsvps = read_('RSVP', RSVP_HEADERS);
  const g = code ? read_('Groups', GROUP_HEADERS).find(function (x) { return String(x.code) === String(code); }) : null;
  const wishes = rsvps
    .filter(function (r) { return r.message; })
    .sort(function (a, b) { return String(b.timestamp).localeCompare(String(a.timestamp)); })
    .slice(0, 100)
    .map(function (r) { return { name: r.name, message: r.message, timestamp: r.timestamp }; });
  return {
    ok: true,
    slots: slotsInfo_(rsvps),
    group: g ? { code: g.code, name: g.name, side: g.side, slot: g.slot } : null,
    wishes: wishes
  };
}

function rsvp_(d) {
  const name = clean_(d.name, 100);
  const phone = normPhone_(d.phone);
  if (!name || phone.length < 9) return { ok: false, error: 'INVALID' };
  const attending = d.attending === 'no' ? 'no' : 'yes';
  const pax = attending === 'yes' ? clampPax_(d.pax) : 0;
  const slot = attending === 'yes' ? String(d.slot || '') : '';
  if (attending === 'yes' && SLOT_IDS.indexOf(slot) < 0) return { ok: false, error: 'INVALID_SLOT' };

  const res = withLock_(function () {
    const rsvps = read_('RSVP', RSVP_HEADERS);
    const existing = findByPhone_(rsvps, phone);
    if (attending === 'yes') {
      const cap = capacities_(getConfig_())[slot];
      const used = usage_(rsvps, existing && existing.id)[slot];
      if (used + pax > cap) return { ok: false, error: 'SLOT_FULL', slots: slotsInfo_(rsvps) };
    }
    const row = Object.assign({}, existing || {}, {
      id: existing ? existing.id : newId_('r'), timestamp: now_(), name: name, phone: phone, attending: attending, pax: pax,
      side: d.side === 'bride' ? 'bride' : 'groom', relation: clean_(d.relation, 40), slot: slot,
      group: clean_(d.group, 40), message: clean_(d.message, 500)
    });
    if (!existing) { row.checkedIn = false; row.walkIn = false; }
    writeObj_('RSVP', RSVP_HEADERS, row, existing && existing._row);
    const rowNum = existing ? existing._row : sheet_('RSVP', RSVP_HEADERS).getLastRow();
    return { ok: true, id: row.id, updated: !!existing, _row: rowNum, _send: attending === 'yes' && !row.confirmSent ? row : null };
  });
  // WhatsApp confirmation + reception pass right away (outside the lock; only once per guest)
  if (res.ok && res._send) {
    try {
      const sent = sendConfirmation_(res._send);
      if (sent) setFields_('RSVP', RSVP_HEADERS, res._row, { confirmSent: sent.ok ? now_() : '', reminderStatus: sent.ok ? '' : 'confirm error: ' + sent.error });
      res.whatsapp = !!(sent && sent.ok);
    } catch (e) { res.whatsapp = false; }
  }
  delete res._send; delete res._row;
  return res;
}

function sendConfirmation_(r) {
  if (!TENANT_ || !TENANT_.flags.pass) return null;
  const cfg = twilio_();
  if (!cfg || !getConfig_().site_url) return null;
  return sendWhatsApp_(cfg, r.phone, r.name, SLOT_LABELS[r.slot], reminderLink_(r), 'confirm');
}

// ---------------- Event-hub content (story, programme, menu, floor plan) ----------------
function getContent_() {
  const raw = getConfig_().content_json;
  try { return { ok: true, content: raw ? JSON.parse(raw) : null }; } catch (e) { return { ok: true, content: null }; }
}

function setContent_(b) {
  const json = JSON.stringify(b.content || null);
  if (json.length > CONTENT_MAX_CHARS) return { ok: false, error: 'TOO_LARGE' };
  setConfig_('content_json', json);
  return { ok: true };
}

// ---------------- Seating (Majlis Prestige): QR check-in → table decided instantly ----------------
// The engine below is copied from app/seating.js (SEAT-ENGINE block) — edit it there, then re-copy.
// SEAT-ENGINE-START
var SeatEngine = (function () {
  var ZONES = ['vip', 'family', 'general'];
  var SIDES = ['any', 'bride', 'groom'];
  function truthy(v) { return v === true || v === 'TRUE' || v === 'true'; }
  function num(v, d) { var n = Number(v); return isFinite(n) && n > 0 ? n : d; }

  /** vip (flagged by the planner) · family (family & relatives) · general (everyone else) */
  function category(g) {
    if (truthy(g.vip)) return 'vip';
    return g.relation === 'family' || g.relation === 'relatives' ? 'family' : 'general';
  }

  /** Seats per table: used (checked-in people) and reserved (pinned guests not here yet). */
  function occupancy(tables, guests, exceptId) {
    var occ = {};
    tables.forEach(function (t) { occ[t.id] = { seats: num(t.seats, 0), used: 0, reserved: 0, free: 0 }; });
    guests.forEach(function (g) {
      if (String(g.id) === String(exceptId) || !g.table || !occ[g.table]) return;
      if (truthy(g.checkedIn)) occ[g.table].used += num(g.arrivedPax, num(g.pax, 1));
      else if (truthy(g.tablePinned) && g.attending === 'yes') occ[g.table].reserved += num(g.pax, 1);
    });
    Object.keys(occ).forEach(function (k) { var o = occ[k]; o.free = o.seats - o.used - o.reserved; });
    return occ;
  }

  /**
   * Hybrid auto-seating. Order of preference:
   *  1. table pinned by the planner · 2. table already given (re-scan / pax change) if it still fits
   *  3. matching zone + side → matching zone → general + side → general → any non-VIP → any
   *     (inside a tier: tables already in use first, then the tightest fit, then table order)
   *  4. nothing fits the whole party → table with the most free seats, flagged "over" with the extra chairs needed
   */
  function assign(guest, tables, guests, pax) {
    if (!tables || !tables.length) return null;
    pax = Math.max(1, Math.round(num(pax, num(guest.pax, 1))));
    var occ = occupancy(tables, guests, guest.id);
    var byId = {}, order = {};
    tables.forEach(function (t, i) { byId[t.id] = t; order[t.id] = i; });
    function result(t, how) {
      var o = occ[t.id];
      return { table: t.id, label: t.label, zone: t.zone, side: t.side || 'any', how: how,
        seats: o.seats, used: o.used + pax, over: o.free < pax, extra: Math.max(0, pax - o.free) };
    }
    if (guest.table && byId[guest.table] && truthy(guest.tablePinned)) return result(byId[guest.table], 'pinned');
    if (guest.table && byId[guest.table] && truthy(guest.checkedIn) && occ[guest.table].free >= pax) return result(byId[guest.table], 'kept');

    var cat = category(guest), side = guest.side;
    function sideOk(t) { return !t.side || t.side === 'any' || t.side === side; }
    var tiers = [
      function (t) { return t.zone === cat && sideOk(t); },
      function (t) { return t.zone === cat; },
      function (t) { return t.zone === 'general' && sideOk(t); },
      function (t) { return t.zone === 'general'; },
      function (t) { return t.zone !== 'vip'; },
      function () { return true; }
    ];
    function cmp(a, b) {
      var ua = occ[a.id].used > 0 ? 0 : 1, ub = occ[b.id].used > 0 ? 0 : 1;
      if (ua !== ub) return ua - ub;
      if (occ[a.id].free !== occ[b.id].free) return occ[a.id].free - occ[b.id].free;
      return order[a.id] - order[b.id];
    }
    var i, fit, cands;
    for (i = 0; i < tiers.length; i++) {
      fit = tables.filter(tiers[i]).filter(function (t) { return occ[t.id].free >= pax; });
      if (fit.length) return result(fit.sort(cmp)[0], 'auto');
    }
    for (i = 0; i < tiers.length; i++) {
      cands = tables.filter(tiers[i]);
      if (cands.length) {
        return result(cands.sort(function (a, b) { return occ[b.id].free - occ[a.id].free || order[a.id] - order[b.id]; })[0], 'overflow');
      }
    }
    return null;
  }

  /** Clean a table list from the dashboard (max 200 tables, 1–40 seats). */
  function normalizeTables(list) {
    var seen = {}, out = [];
    (list || []).slice(0, 200).forEach(function (t, i) {
      t = t || {};
      var id = /^t[\w-]{1,20}$/.test(String(t.id || '')) ? String(t.id) : 't' + (i + 1);
      while (seen[id]) id += 'x';
      seen[id] = true;
      out.push({
        id: id, label: String(t.label == null || t.label === '' ? i + 1 : t.label).replace(/[<>"]/g, '').slice(0, 12),
        seats: Math.min(40, Math.max(1, Math.round(num(t.seats, 10)))),
        zone: ZONES.indexOf(t.zone) >= 0 ? t.zone : 'general',
        side: SIDES.indexOf(t.side) >= 0 ? t.side : 'any'
      });
    });
    return out;
  }

  /** Quick plan: VIP tables first, then family tables per side (alternating), then general. */
  function generateTables(o) {
    var count = Math.min(200, Math.max(1, Math.round(num(o.count, 30)))), seats = Math.round(num(o.seats, 10));
    var vip = Math.min(count, Math.round(Number(o.vip) || 0)), fam = Math.round(Number(o.familyPerSide) || 0);
    var list = [];
    for (var i = 0; i < count; i++) {
      var zone = 'general', side = 'any';
      if (i < vip) zone = 'vip';
      else if (i < vip + fam * 2) { zone = 'family'; side = (i - vip) % 2 === 0 ? 'bride' : 'groom'; }
      list.push({ id: 't' + (i + 1), label: String(i + 1), seats: seats, zone: zone, side: side });
    }
    return normalizeTables(list);
  }

  return { ZONES: ZONES, SIDES: SIDES, truthy: truthy, category: category, occupancy: occupancy, assign: assign, normalizeTables: normalizeTables, generateTables: generateTables };
})();
// SEAT-ENGINE-END

const seatingOn_ = function () { return !!(TENANT_ && TENANT_.flags && TENANT_.flags.seating); };
function seatTables_() {
  try { return SeatEngine.normalizeTables((JSON.parse(getConfig_().seating_json || '{}') || {}).tables || []); } catch (e) { return []; }
}
function tableLabel_(id) { const t = seatTables_().find(function (x) { return x.id === id; }); return t ? t.label : ''; }

/** Decide this guest's table (call inside the lock). r = the guest BEFORE this check-in. */
function seatFields_(r, rsvps, pax) {
  const tables = seatTables_();
  const seat = SeatEngine.assign(r, tables, rsvps, pax);
  return { f: seat ? { table: seat.table, seatedAt: r.seatedAt || now_() } : {}, seat: seat };
}

function logEvent_(type, text, guestId, table, device) {
  writeObj_('Events', EVENT_HEADERS, { id: newId_('e'), timestamp: now_(), type: type, text: clean_(text, 200), guestId: guestId || '', table: table || '', device: clean_(device, 40) });
}
function recentEvents_(since, limit) {
  return read_('Events', EVENT_HEADERS)
    .filter(function (e) { return !since || String(e.timestamp) >= String(since); }) // inclusive: clients skip ids they already have
    .slice(-(limit || 20))
    .map(function (e) { return { id: String(e.id), timestamp: e.timestamp, type: e.type, text: e.text, table: String(e.table || ''), device: e.device }; });
}
/** New alerts since the newest one the device has seen (cursor = event time, never the clock → nothing is missed). */
function alerts_(b) {
  const ev = recentEvents_(b.since, 20);
  return { ok: true, events: ev, now: ev.length ? ev[ev.length - 1].timestamp : (b.since || '') };
}

function seatGuestView_(r) {
  return { id: String(r.id), name: r.name, phone: String(r.phone || ''), pax: Number(r.pax) || 0, arrivedPax: Number(r.arrivedPax) || 0,
    side: r.side, relation: r.relation, attending: r.attending, vip: truthy_(r.vip), table: String(r.table || ''), tablePinned: truthy_(r.tablePinned),
    checkedIn: truthy_(r.checkedIn), checkInTime: r.checkInTime || '', walkIn: truthy_(r.walkIn) };
}

/** Everything the iPad / dashboard needs to seat guests (and to predict instantly). */
function seating_() {
  const rsvps = read_('RSVP', RSVP_HEADERS);
  return { ok: true, tables: seatTables_(),
    guests: rsvps.filter(function (r) { return r.attending === 'yes' || truthy_(r.checkedIn) || truthy_(r.vip); }).map(seatGuestView_),
    events: recentEvents_('', 30), now: '' };
}

function seatResult_(res, usher) {
  const r = res.r, seat = res.seat, who = usher ? usher.name : 'Admin';
  const n = Number(r.arrivedPax) || 1;
  if (res.first && truthy_(r.vip)) logEvent_('vip', 'VIP arrived: ' + r.name + (seat ? ' · Table ' + seat.label : '') + ' (' + n + (n === 1 ? ' guest)' : ' guests)'), r.id, seat && seat.label, who);
  if (seat && seat.over) logEvent_('overflow', 'Table ' + seat.label + ' needs ' + seat.extra + ' extra chair' + (seat.extra === 1 ? '' : 's') + ' — ' + r.name, r.id, seat.label, who);
  return { ok: true, first: res.first, guest: seatGuestView_(r), seat: seat };
}

/** Scan → arrived + seated in one step. Re-scan or a new pax count keeps the table if it still fits. */
function seatCheckin_(b, usher) {
  const res = withLock_(function () {
    const rsvps = read_('RSVP', RSVP_HEADERS);
    const r = findById_(rsvps, b.id);
    if (!r) return { ok: false, error: 'NOT_FOUND' };
    const first = !truthy_(r.checkedIn);
    const f = markArrived_(r, b.pax || (first ? r.pax : r.arrivedPax));
    const s = seatFields_(r, rsvps, f.arrivedPax);
    Object.assign(f, s.f);
    setFields_('RSVP', RSVP_HEADERS, r._row, f);
    return { ok: true, first: first, r: Object.assign(r, f), seat: s.seat };
  });
  return res.ok ? seatResult_(res, usher) : res;
}

/** Guest not on the list: register + seat at once (phone optional). */
function seatWalkin_(b, usher) {
  const name = clean_(b.name, 100), phone = normPhone_(b.phone);
  if (!name || (phone && phone.length < 9)) return { ok: false, error: 'INVALID' };
  const res = withLock_(function () {
    const rsvps = read_('RSVP', RSVP_HEADERS);
    const existing = phone ? findByPhone_(rsvps, phone) : null;
    if (existing) {
      const first = !truthy_(existing.checkedIn);
      const f = markArrived_(existing, b.pax);
      const s = seatFields_(existing, rsvps, f.arrivedPax);
      Object.assign(f, s.f);
      setFields_('RSVP', RSVP_HEADERS, existing._row, f);
      return { ok: true, first: first, r: Object.assign(existing, f), seat: s.seat };
    }
    const pax = clampPax_(b.pax);
    const row = {
      id: newId_('w'), timestamp: now_(), name: name, phone: phone, attending: 'yes', pax: pax,
      side: b.side === 'bride' ? 'bride' : 'groom', relation: ['family', 'relatives'].indexOf(b.relation) >= 0 ? b.relation : 'others',
      slot: '', group: '', message: '', checkedIn: false, walkIn: true, vip: b.vip ? true : ''
    };
    const s = seatFields_(row, rsvps, pax);
    Object.assign(row, { checkedIn: true, checkInTime: now_(), arrivedPax: pax }, s.f);
    writeObj_('RSVP', RSVP_HEADERS, row);
    return { ok: true, first: true, r: row, seat: s.seat };
  });
  return res.ok ? seatResult_(res, usher) : res;
}

/** Dashboard: save the table plan. Guests on removed tables lose that table. */
function setSeating_(b) {
  const tables = SeatEngine.normalizeTables(b.tables);
  return withLock_(function () {
    setConfig_('seating_json', JSON.stringify({ tables: tables, updated: now_() }));
    const ids = tables.map(function (t) { return t.id; });
    read_('RSVP', RSVP_HEADERS).forEach(function (r) {
      if (r.table && ids.indexOf(String(r.table)) < 0) setFields_('RSVP', RSVP_HEADERS, r._row, { table: '', tablePinned: '' });
    });
    return { ok: true, tables: tables };
  });
}

/** Dashboard: VIP flag and/or pin a guest to a table ('' = back to automatic). */
function setGuestSeat_(b) {
  return withLock_(function () {
    const r = findById_(read_('RSVP', RSVP_HEADERS), b.id);
    if (!r) return { ok: false, error: 'NOT_FOUND' };
    const f = {};
    if (b.vip !== undefined) f.vip = b.vip ? true : '';
    if (b.table !== undefined) {
      const t = String(b.table || '');
      if (t && !seatTables_().some(function (x) { return x.id === t; })) return { ok: false, error: 'NO_TABLE' };
      if (t) { f.table = t; f.tablePinned = true; }
      else { f.tablePinned = ''; if (!truthy_(r.checkedIn)) f.table = ''; }
    }
    setFields_('RSVP', RSVP_HEADERS, r._row, f);
    return { ok: true, guest: seatGuestView_(Object.assign(r, f)) };
  });
}

// ---------------- Guest self-service ----------------
function guestInfo_(r) {
  return {
    id: String(r.id), name: r.name, attending: r.attending, pax: Number(r.pax) || 0, slot: r.slot, slotLabel: SLOT_LABELS[r.slot] || '',
    side: r.side, checkedIn: truthy_(r.checkedIn), checkInTime: r.checkInTime || '', arrivedPax: Number(r.arrivedPax) || 0,
    reconfirm: r.reconfirm || '', walkIn: truthy_(r.walkIn), goodies: !!r.goodies,
    tableLabel: seatingOn_() && r.table && (truthy_(r.checkedIn) || truthy_(r.tablePinned)) ? tableLabel_(r.table) : ''
  };
}

function lookup_(b) {
  const phone = normPhone_(b.phone);
  if (phone.length < 9) return { ok: false, error: 'INVALID' };
  const r = findByPhone_(read_('RSVP', RSVP_HEADERS), phone);
  return r ? { ok: true, guest: guestInfo_(r), checkinOpen: isCheckinOpen_() } : { ok: false, error: 'NOT_FOUND', checkinOpen: isCheckinOpen_() };
}

function guest_(b) {
  const r = findById_(read_('RSVP', RSVP_HEADERS), b.id);
  return r ? { ok: true, guest: guestInfo_(r), checkinOpen: isCheckinOpen_() } : { ok: false, error: 'NOT_FOUND' };
}

function reconfirm_(b) {
  const value = b.value === 'no' ? 'no' : 'yes';
  return withLock_(function () {
    const r = findById_(read_('RSVP', RSVP_HEADERS), b.id);
    if (!r) return { ok: false, error: 'NOT_FOUND' };
    const f = { reconfirm: value, reconfirmTime: now_() };
    if (value === 'no') f.attending = 'no';
    if (value === 'yes' && r.attending === 'no' && r.slot) f.attending = 'yes';
    setFields_('RSVP', RSVP_HEADERS, r._row, f);
    return { ok: true, guest: guestInfo_(Object.assign(r, f)) };
  });
}

function selfCheckin_(b) {
  if (!isCheckinOpen_()) return { ok: false, error: 'CHECKIN_CLOSED' };
  return withLock_(function () {
    const rsvps = read_('RSVP', RSVP_HEADERS);
    const r = b.id ? findById_(rsvps, b.id) : findByPhone_(rsvps, normPhone_(b.phone));
    if (!r) return { ok: false, error: 'NOT_FOUND' };
    const f = markArrived_(r, b.pax);
    if (seatingOn_()) Object.assign(f, seatFields_(r, rsvps, f.arrivedPax).f);
    setFields_('RSVP', RSVP_HEADERS, r._row, f);
    return { ok: true, guest: guestInfo_(Object.assign(r, f)) };
  });
}

function walkin_(b) {
  if (!isCheckinOpen_()) return { ok: false, error: 'CHECKIN_CLOSED' };
  const name = clean_(b.name, 100), phone = normPhone_(b.phone);
  if (!name || phone.length < 9) return { ok: false, error: 'INVALID' };
  return withLock_(function () {
    const rsvps = read_('RSVP', RSVP_HEADERS);
    const existing = findByPhone_(rsvps, phone);
    if (existing) {
      const f = markArrived_(existing, b.pax);
      if (seatingOn_()) Object.assign(f, seatFields_(existing, rsvps, f.arrivedPax).f);
      setFields_('RSVP', RSVP_HEADERS, existing._row, f);
      return { ok: true, guest: guestInfo_(Object.assign(existing, f)) };
    }
    const pax = clampPax_(b.pax);
    const row = {
      id: newId_('w'), timestamp: now_(), name: name, phone: phone, attending: 'yes', pax: pax,
      side: b.side === 'bride' ? 'bride' : 'groom', relation: clean_(b.relation, 40), slot: '', group: '', message: '',
      checkedIn: true, checkInTime: now_(), arrivedPax: pax, walkIn: true
    };
    if (seatingOn_()) Object.assign(row, seatFields_(Object.assign({}, row, { checkedIn: false }), rsvps, pax).f);
    writeObj_('RSVP', RSVP_HEADERS, row);
    return { ok: true, guest: guestInfo_(row) };
  });
}

/** Usher counter: register + check in a guest on the spot (works any time, phone optional). */
function adminWalkin_(b) {
  const name = clean_(b.name, 100), phone = normPhone_(b.phone);
  if (!name || (phone && phone.length < 9)) return { ok: false, error: 'INVALID' };
  return withLock_(function () {
    const rsvps = read_('RSVP', RSVP_HEADERS);
    const existing = phone ? findByPhone_(rsvps, phone) : null;
    if (existing) {
      const f = markArrived_(existing, b.pax);
      if (seatingOn_()) Object.assign(f, seatFields_(existing, rsvps, f.arrivedPax).f);
      setFields_('RSVP', RSVP_HEADERS, existing._row, f);
      return { ok: true, existing: true, guest: guestInfo_(Object.assign(existing, f)) };
    }
    const pax = clampPax_(b.pax);
    const row = {
      id: newId_('w'), timestamp: now_(), name: name, phone: phone, attending: 'yes', pax: pax,
      side: b.side === 'bride' ? 'bride' : 'groom', relation: clean_(b.relation, 40), slot: '', group: '', message: '',
      checkedIn: true, checkInTime: now_(), arrivedPax: pax, walkIn: true
    };
    if (seatingOn_()) Object.assign(row, seatFields_(Object.assign({}, row, { checkedIn: false }), rsvps, pax).f);
    writeObj_('RSVP', RSVP_HEADERS, row);
    return { ok: true, guest: guestInfo_(row) };
  });
}

function goodies_(b) {
  return withLock_(function () {
    const r = findById_(read_('RSVP', RSVP_HEADERS), b.id);
    if (!r) return { ok: false, error: 'NOT_FOUND' };
    const f = { goodies: b.value ? now_() : '' };
    setFields_('RSVP', RSVP_HEADERS, r._row, f);
    return { ok: true, guest: guestInfo_(Object.assign(r, f)) };
  });
}

function markArrived_(r, pax) {
  const f = { checkedIn: true, arrivedPax: clampPax_(pax || r.pax) };
  if (!truthy_(r.checkedIn)) f.checkInTime = now_();
  if (r.attending !== 'yes') f.attending = 'yes';
  return f;
}

function isCheckinOpen_() {
  const mode = getConfig_().checkin_mode || 'auto';
  if (mode === 'open') return true;
  if (mode === 'closed') return false;
  return today_() === EVENT_DATE;
}

// ---------------- Admin ----------------
function adminData_(b) {
  const cfg = getConfig_();
  if (b.siteUrl && /^https:\/\//.test(b.siteUrl) && cfg.site_url !== b.siteUrl) setConfig_('site_url', b.siteUrl);
  const props = PropertiesService.getScriptProperties(); // platform-wide Twilio sender
  const strip = function (o) { const c = Object.assign({}, o); delete c._row; delete c.session; return c; };
  return {
    ok: true,
    rsvps: read_('RSVP', RSVP_HEADERS).map(function (r) {
      const c = strip(r); c.id = String(c.id); c.phone = String(c.phone);
      c.checkedIn = truthy_(c.checkedIn); c.walkIn = truthy_(c.walkIn); return c;
    }),
    groups: read_('Groups', GROUP_HEADERS).map(strip),
    capacity: capacities_(cfg),
    defaultCapacity: Number(cfg.default_capacity) || DEFAULT_CAPACITY,
    checkinMode: cfg.checkin_mode || 'auto',
    checkinOpen: isCheckinOpen_(),
    twilioConfigured: !!(props.getProperty('TWILIO_ACCOUNT_SID') && props.getProperty('TWILIO_AUTH_TOKEN') && props.getProperty('TWILIO_WHATSAPP_FROM')),
    reminderTrigger: ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sendScheduledReminders'; }),
    reminderDaysBefore: REMINDER_DAYS_BEFORE,
    gifts: giftTotals_(),
    giftEvents: read_('Gifts', GIFT_HEADERS).map(function (g) { return { timestamp: g.timestamp, count: Number(g.count) || 0, device: g.device }; })
  };
}

function addGroup_(b) {
  const name = clean_(b.name, 60);
  if (!name) return { ok: false, error: 'INVALID' };
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 14).replace(/^-+|-+$/g, '') || 'grp';
  const g = {
    code: slug + '-' + Utilities.getUuid().slice(0, 4), name: name, side: b.side === 'bride' ? 'bride' : 'groom',
    slot: SLOT_IDS.indexOf(b.slot) >= 0 ? b.slot : '', note: clean_(b.note, 200), created: now_()
  };
  writeObj_('Groups', GROUP_HEADERS, g);
  return { ok: true, group: g };
}

function deleteRow_(sheetName, headers, field, value) {
  return withLock_(function () {
    const row = read_(sheetName, headers).find(function (r) { return String(r[field]) === String(value); });
    if (!row) return { ok: false, error: 'NOT_FOUND' };
    sheet_(sheetName, headers).deleteRow(row._row);
    return { ok: true };
  });
}

function setCapacity_(b) {
  const n = Math.max(0, parseInt(b.capacity, 10) || 0);
  if (b.slot === 'default') setConfig_('default_capacity', n);
  else if (SLOT_IDS.indexOf(b.slot) >= 0) setConfig_('capacity_' + b.slot, n);
  else return { ok: false, error: 'INVALID_SLOT' };
  return { ok: true };
}

function checkin_(b) {
  return withLock_(function () {
    const rsvps = read_('RSVP', RSVP_HEADERS);
    const r = findById_(rsvps, b.id);
    if (!r) return { ok: false, error: 'NOT_FOUND' };
    const f = b.value ? markArrived_(r, b.pax) : { checkedIn: false, checkInTime: '', arrivedPax: '' };
    if (seatingOn_() && b.value) Object.assign(f, seatFields_(r, rsvps, f.arrivedPax).f);
    if (!b.value && !truthy_(r.tablePinned)) { f.table = ''; f.seatedAt = ''; } // undo frees an automatic seat
    setFields_('RSVP', RSVP_HEADERS, r._row, f);
    return { ok: true, guest: guestInfo_(Object.assign(r, f)) };
  });
}

function setCheckinMode_(b) {
  if (['auto', 'open', 'closed'].indexOf(b.mode) < 0) return { ok: false, error: 'INVALID' };
  setConfig_('checkin_mode', b.mode);
  return { ok: true, checkinOpen: isCheckinOpen_() };
}

// ---------------- Usher devices ----------------
/** Admin: create a 6-digit pairing code (valid PAIR_MINUTES, several devices may use it). */
function pairCode_() {
  const props = TPROPS_();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  props.setProperty('PAIR_CODE', code);
  props.setProperty('PAIR_EXPIRES', String(Date.now() + PAIR_MINUTES * 60e3));
  props.setProperty('PAIR_FAILS', '0');
  return { ok: true, code: code, expires: new Date(Date.now() + PAIR_MINUTES * 60e3).toISOString() };
}

function usherPair_(b) {
  const props = TPROPS_();
  return withLock_(function () {
    const code = props.getProperty('PAIR_CODE');
    const valid = code && Number(props.getProperty('PAIR_EXPIRES')) > Date.now();
    if (!valid || String(b.code || '').trim() !== code) {
      // Brute-force guard: 10 wrong attempts kill the current code
      const fails = Number(props.getProperty('PAIR_FAILS') || 0) + 1;
      props.setProperty('PAIR_FAILS', String(fails));
      if (fails >= 10) props.deleteProperty('PAIR_CODE');
      return { ok: false, error: valid ? 'BAD_CODE' : 'CODE_EXPIRED' };
    }
    const name = clean_(b.name, 40) || 'Usher';
    const token = 'u' + Utilities.getUuid().replace(/-/g, '');
    writeObj_('Ushers', USHER_HEADERS, { token: token, name: name, deviceId: clean_(b.deviceId, 64), created: now_(), lastSeen: now_(), revoked: '' });
    return { ok: true, token: token, name: name };
  });
}

function findUsher_(token) {
  if (!token) return null;
  const u = read_('Ushers', USHER_HEADERS).find(function (x) { return x.token === token && !x.revoked; });
  return u || null;
}

function usherData_(usher) {
  if (usher && (!usher.lastSeen || Date.now() - new Date(usher.lastSeen).getTime() > 5 * 60e3)) {
    setFields_('Ushers', USHER_HEADERS, usher._row, { lastSeen: now_() });
  }
  return {
    ok: true,
    rsvps: read_('RSVP', RSVP_HEADERS).map(function (r) {
      return { id: String(r.id), name: r.name, phone: String(r.phone || ''), attending: r.attending, pax: Number(r.pax) || 0, slot: r.slot,
        checkedIn: truthy_(r.checkedIn), arrivedPax: Number(r.arrivedPax) || 0, walkIn: truthy_(r.walkIn), goodies: !!r.goodies, reconfirm: r.reconfirm || '' };
    }),
    gifts: giftTotals_(),
    giftEvents: read_('Gifts', GIFT_HEADERS).map(function (g) { return { timestamp: g.timestamp, count: Number(g.count) || 0 }; }),
    pendingPhotos: read_('Photos', PHOTO_HEADERS).filter(function (p) { return p.status === 'pending'; }).length,
    musicCode: TENANT_.flags.music ? (getConfig_().music_code || '') : ''
  };
}

/** The laptop at the sound system shares its 6-digit room code so usher tablets can join without typing it. */
function setMusicCode_(b) {
  const code = String(b.code || '');
  if (!/^\d{6}$/.test(code)) return { ok: false, error: 'INVALID' };
  setConfig_('music_code', code);
  return { ok: true };
}

// ---------------- Door gift tally ----------------
function giftTotals_() {
  const cfg = getConfig_();
  const stock = cfg.gift_stock !== undefined && cfg.gift_stock !== '' ? Number(cfg.gift_stock) : DEFAULT_GIFT_STOCK;
  const given = read_('Gifts', GIFT_HEADERS).reduce(function (a, g) { return a + (Number(g.count) || 0); }, 0);
  return { stock: stock, given: given, remaining: stock - given };
}

/**
 * Usher taps "3" = 3 gifts handed out (3 people through the door). Events come in batches from the
 * tablet's offline queue; each has a client-generated id so retries are never double counted.
 * Undo = an event with a negative count.
 */
function giftLog_(b, usher) {
  const events = [].concat(b.events || []).slice(0, 200);
  return withLock_(function () {
    const seen = {};
    read_('Gifts', GIFT_HEADERS).forEach(function (g) { seen[g.id] = true; });
    const device = usher ? usher.name : 'Admin';
    let added = 0;
    events.forEach(function (e) {
      const id = String(e.id || '');
      const count = Math.max(-50, Math.min(50, parseInt(e.count, 10) || 0));
      if (!/^[\w-]{6,64}$/.test(id) || seen[id] || !count) return;
      const ts = new Date(e.ts);
      writeObj_('Gifts', GIFT_HEADERS, { id: id, timestamp: isNaN(ts) ? now_() : ts.toISOString(), count: count, device: device });
      seen[id] = true;
      added++;
    });
    return { ok: true, added: added, gifts: giftTotals_() };
  });
}

function setGiftStock_(b) {
  const n = Math.max(0, parseInt(b.stock, 10) || 0);
  setConfig_('gift_stock', n);
  return { ok: true, gifts: giftTotals_() };
}

function listUshers_() {
  return { ok: true, ushers: read_('Ushers', USHER_HEADERS).map(function (u) { return { token: u.token, name: u.name, created: u.created, lastSeen: u.lastSeen, revoked: !!u.revoked }; }) };
}

function revokeUsher_(b) {
  const u = read_('Ushers', USHER_HEADERS).find(function (x) { return x.token === b.token; });
  if (!u) return { ok: false, error: 'NOT_FOUND' };
  setFields_('Ushers', USHER_HEADERS, u._row, { revoked: now_() });
  return { ok: true };
}

// ---------------- Photos ----------------
function albumFolder_() {
  const props = TPROPS_();
  const id = props.getProperty('ALBUM_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { /* recreate below */ } }
  const parent = TENANT_.folderId ? DriveApp.getFolderById(TENANT_.folderId) : DriveApp.getRootFolder();
  const folder = parent.createFolder(COUPLE + ' — Album');
  props.setProperty('ALBUM_FOLDER_ID', folder.getId());
  return folder;
}

function publicPhotos_() {
  const photos = read_('Photos', PHOTO_HEADERS)
    .filter(function (p) { return p.status === 'approved' && p.fileId; })
    .sort(function (a, b) { return String(b.uploaded || b.timestamp).localeCompare(String(a.uploaded || a.timestamp)); })
    .map(function (p) { return Object.assign({ id: String(p.id), fileId: p.fileId, type: p.type, name: p.name, caption: p.caption, table: p.table, timestamp: p.uploaded || p.timestamp }, mediaUrls_(p)); });
  return { ok: true, photos: photos };
}

// ---------------- Media storage: Cloudflare R2 via the edge worker ----------------
// Script properties MEDIA_BASE (e.g. https://majlisora-edge.<you>.workers.dev) + MEDIA_SECRET (same as the worker's).
// Without them, uploads fall back to Google Drive (older weddings keep working either way).
function media_() {
  const p = PropertiesService.getScriptProperties();
  const base = String(p.getProperty('MEDIA_BASE') || '').replace(/\/+$/, ''), secret = p.getProperty('MEDIA_SECRET') || '';
  return base && secret ? { base: base, secret: secret } : null;
}
const isR2_ = function (p) { return String(p.fileId || p.session || '').indexOf('r2:') === 0; };
/** Signed upload permission for one object: HMAC-SHA256("put|key|mime|size|exp") — the worker checks the same. size 0 = small thumbnail. */
function mediaSig_(m, key, mime, size, exp) { return hmacHex_(['put', key, mime, size, exp].join('|'), m.secret); }
function mediaUrls_(p) {
  if (!isR2_(p)) return {};
  const m = media_(), base = m ? m.base : '';
  const key = String(p.fileId).slice(3);
  return { src: base + '/media/' + key, thumb: p.thumb ? base + '/media/' + p.thumb : '' };
}
function mediaAdmin_(path, method) {
  const m = media_();
  const res = UrlFetchApp.fetch(m.base + path, { method: method || 'get', muteHttpExceptions: true, headers: { 'X-Media-Secret': m.secret } });
  return { code: res.getResponseCode(), json: parseJson_(res.getContentText()) || {} };
}

/** Phone finished uploading to R2 → confirm the object exists, then queue it for approval. */
function photoDone_(b) {
  const p = read_('Photos', PHOTO_HEADERS).find(function (x) { return String(x.id) === String(b.uploadId); });
  if (!p || p.deviceId !== b.deviceId || p.status !== 'uploading' || String(p.session).indexOf('r2:') !== 0) return { ok: false, error: 'NOT_FOUND' };
  const key = String(p.session).slice(3);
  const st = mediaAdmin_('/media/stat?key=' + encodeURIComponent(key));
  if (st.code !== 200 || !st.json.exists) return { ok: false, error: 'UPLOAD_MISSING' };
  if (st.json.size > Number(p.size) + 1024) { mediaAdmin_('/media/obj?key=' + encodeURIComponent(key), 'delete'); setFields_('Photos', PHOTO_HEADERS, p._row, { status: 'failed', session: '' }); return { ok: false, error: 'TOO_LARGE' }; }
  let thumb = '';
  if (b.thumb) {
    const tk = key.replace(/\.[^./]+$/, '') + '_t.jpg';
    const ts = mediaAdmin_('/media/stat?key=' + encodeURIComponent(tk));
    if (ts.code === 200 && ts.json.exists) thumb = tk;
  }
  setFields_('Photos', PHOTO_HEADERS, p._row, { status: 'pending', fileId: 'r2:' + key, session: '', uploaded: now_(), thumb: thumb });
  return { ok: true, done: true };
}

function photoInit_(b) {
  const type = b.type === 'video' ? 'video' : 'image';
  const mime = String(b.mime || '');
  const size = parseInt(b.size, 10) || 0;
  const deviceId = String(b.deviceId || '');
  if (!/^[\w-]{8,64}$/.test(deviceId) || mime.indexOf(type + '/') !== 0 || size <= 0) return { ok: false, error: 'INVALID' };
  if (size > PHOTO_MAX_BYTES[type]) return { ok: false, error: 'TOO_LARGE' };
  // Open to anyone with the table QR; limits apply per phone (device) and per RSVP guest if known
  const guest = b.guestId ? findById_(read_('RSVP', RSVP_HEADERS), b.guestId) : null;
  const name = clean_(b.name, 60) || (guest ? clean_(guest.name, 60) : '');
  if (!name) return { ok: false, error: 'INVALID' };
  const phone = guest ? normPhone_(guest.phone) : '';
  const guestId = guest ? String(guest.id) : '';

  return withLock_(function () {
    const counts = photoCounts_(read_('Photos', PHOTO_HEADERS), deviceId, phone, guestId);
    if (counts[type] >= PHOTO_LIMITS[type]) return { ok: false, error: 'LIMIT_REACHED', remaining: remaining_(counts) };

    const id = newId_('p');
    const ext = (String(b.filename || '').match(/\.[A-Za-z0-9]{2,5}$/) || [type === 'video' ? '.mp4' : '.jpg'])[0];
    const m = media_();
    if (m) {
      const key = TENANT_.slug + '/' + id + ext.toLowerCase(), thumbKey = TENANT_.slug + '/' + id + '_t.jpg';
      const exp = Math.floor(Date.now() / 1000) + 2 * 3600;
      writeObj_('Photos', PHOTO_HEADERS, {
        id: id, timestamp: now_(), deviceId: deviceId, name: name, phone: phone, caption: clean_(b.caption, 300),
        table: clean_(b.table, 10), type: type, mime: mime, size: size, status: 'uploading', fileId: '', session: 'r2:' + key, uploaded: '', guestId: guestId, thumb: ''
      });
      counts[type]++;
      return { ok: true, uploadId: id, remaining: remaining_(counts),
        media: { base: m.base, key: key, exp: exp, sig: mediaSig_(m, key, mime, size, exp), thumbKey: thumbKey, thumbSig: mediaSig_(m, thumbKey, 'image/jpeg', 0, exp) } };
    }
    const fileName = Utilities.formatDate(new Date(), TZ, 'HHmmss') + ' ' + name.replace(/[\\/:*?"<>|]/g, '') + ' ' + id + ext;
    const res = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id', {
      method: 'post',
      contentType: 'application/json; charset=UTF-8',
      payload: JSON.stringify({ name: fileName, parents: [albumFolder_().getId()], mimeType: mime, description: name + (b.caption ? ' — ' + clean_(b.caption, 300) : '') }),
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), 'X-Upload-Content-Type': mime, 'X-Upload-Content-Length': String(size) },
      muteHttpExceptions: true
    });
    const headers = res.getHeaders();
    const session = headers.Location || headers.location;
    if (res.getResponseCode() !== 200 || !session) return { ok: false, error: 'DRIVE_INIT_FAILED' };

    writeObj_('Photos', PHOTO_HEADERS, {
      id: id, timestamp: now_(), deviceId: deviceId, name: name, phone: phone, caption: clean_(b.caption, 300),
      table: clean_(b.table, 10), type: type, mime: mime, size: size, status: 'uploading', fileId: '', session: session, uploaded: '', guestId: guestId
    });
    counts[type]++;
    return { ok: true, uploadId: id, remaining: remaining_(counts) };
  });
}

function photoChunk_(b) {
  const p = read_('Photos', PHOTO_HEADERS).find(function (x) { return String(x.id) === String(b.uploadId); });
  if (!p || p.deviceId !== b.deviceId || p.status !== 'uploading' || !p.session || isR2_(p)) return { ok: false, error: 'NOT_FOUND' };
  const bytes = Utilities.base64Decode(String(b.data || ''));
  const offset = parseInt(b.offset, 10) || 0;
  const total = Number(p.size);
  if (!bytes.length || offset + bytes.length > total) return { ok: false, error: 'INVALID' };
  const res = UrlFetchApp.fetch(p.session, {
    method: 'put',
    contentType: p.mime,
    payload: bytes,
    headers: { 'Content-Range': 'bytes ' + offset + '-' + (offset + bytes.length - 1) + '/' + total },
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code === 308) {
    const range = res.getHeaders().Range || res.getHeaders().range || '';
    return { ok: true, done: false, next: range ? parseInt(range.split('-')[1], 10) + 1 : offset + bytes.length };
  }
  if (code === 200 || code === 201) {
    const fileId = JSON.parse(res.getContentText()).id;
    try { DriveApp.getFileById(fileId).setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { /* sharing restricted */ }
    setFields_('Photos', PHOTO_HEADERS, p._row, { status: 'pending', fileId: fileId, session: '', uploaded: now_() });
    return { ok: true, done: true };
  }
  if (code === 404 || code === 410) setFields_('Photos', PHOTO_HEADERS, p._row, { status: 'failed', session: '' });
  return { ok: false, error: 'UPLOAD_FAILED', code: code };
}

function photoCounts_(photos, deviceId, phone, guestId) {
  const counts = { image: 0, video: 0 };
  const stale = Date.now() - 2 * 3600e3;
  photos.forEach(function (p) {
    const mine = p.deviceId === deviceId || (guestId && String(p.guestId) === guestId) || (phone && normPhone_(p.phone) === phone);
    if (!mine || p.status === 'failed') return;
    if (p.status === 'uploading' && new Date(p.timestamp).getTime() < stale) return;
    if (counts[p.type] !== undefined) counts[p.type]++;
  });
  return counts;
}

function remaining_(counts) {
  return { image: Math.max(0, PHOTO_LIMITS.image - counts.image), video: Math.max(0, PHOTO_LIMITS.video - counts.video) };
}

function photosAdmin_() {
  return {
    ok: true,
    photos: read_('Photos', PHOTO_HEADERS).map(function (p) {
      const c = Object.assign({}, p, mediaUrls_(p)); delete c._row; delete c.session; c.id = String(c.id); c.phone = String(c.phone); return c;
    }),
    albumUrl: media_() ? '' : albumFolder_().getUrl()
  };
}

function setPhotoStatus_(b) {
  if (['approved', 'hidden', 'pending'].indexOf(b.status) < 0) return { ok: false, error: 'INVALID' };
  const ids = [].concat(b.ids || b.id || []).map(String);
  return withLock_(function () {
    let n = 0;
    read_('Photos', PHOTO_HEADERS).forEach(function (p) {
      if (ids.indexOf(String(p.id)) >= 0 && p.fileId) { setFields_('Photos', PHOTO_HEADERS, p._row, { status: b.status }); n++; }
    });
    return { ok: true, updated: n };
  });
}

function deletePhoto_(b) {
  const p = read_('Photos', PHOTO_HEADERS).find(function (x) { return String(x.id) === String(b.id); });
  if (!p) return { ok: false, error: 'NOT_FOUND' };
  if (isR2_(p) && media_()) {
    const key = String(p.fileId || p.session).slice(3);
    [key, p.thumb].filter(String).forEach(function (k) { mediaAdmin_('/media/obj?key=' + encodeURIComponent(k), 'delete'); });
  } else if (p.fileId) { try { DriveApp.getFileById(p.fileId).setTrashed(true); } catch (e) { /* already gone */ } }
  return deleteRow_('Photos', PHOTO_HEADERS, 'id', p.id);
}

// ---------------- WhatsApp reminders (Twilio) ----------------
function twilio_() {
  const p = PropertiesService.getScriptProperties();
  const cfg = { sid: p.getProperty('TWILIO_ACCOUNT_SID'), token: p.getProperty('TWILIO_AUTH_TOKEN'), from: p.getProperty('TWILIO_WHATSAPP_FROM'), contentSid: p.getProperty('TWILIO_CONTENT_SID'), confirmSid: p.getProperty('TWILIO_CONFIRM_CONTENT_SID') };
  if (!cfg.sid || !cfg.token || !cfg.from) return null;
  if (cfg.from.indexOf('whatsapp:') !== 0) cfg.from = 'whatsapp:' + cfg.from;
  return cfg;
}

function reminderLink_(r) {
  const site = getConfig_().site_url;
  return site ? site.replace(/\/?$/, '/') + 'guest.html?w=' + encodeURIComponent(TENANT_.slug) + '&id=' + encodeURIComponent(r.id) : '';
}

/** kind: 'reminder' (3 days before) or 'confirm' (right after RSVP, with the reception pass link). */
function sendWhatsApp_(cfg, phone, name, slotLabel, link, kind) {
  const to = 'whatsapp:+6' + normPhone_(phone);
  const payload = { From: cfg.from, To: to };
  const contentSid = kind === 'confirm' ? cfg.confirmSid : cfg.contentSid;
  if (contentSid) {
    payload.ContentSid = contentSid;
    payload.ContentVariables = JSON.stringify({ 1: name, 2: slotLabel || '-', 3: link });
  } else if (kind === 'confirm') {
    payload.Body = 'Assalamualaikum ' + name + ',\n\nTerima kasih kerana sudi hadir ke Majlis Walimatul Urus ' + COUPLE + '.\n' +
      EVENT_TEXT + (slotLabel ? '\nSlot anda: ' + slotLabel : '') +
      '\n\nPas majlis anda:\n' + link +
      '\n\nPada hari majlis: terus hadir, cenderahati di pintu masuk, imbas QR di meja untuk album & menu.\nJika tidak dapat hadir, buka pas dan tekan "Tidak Hadir".';
  } else {
    payload.Body = 'Assalamualaikum ' + name + ',\n\nPeringatan mesra: Majlis Walimatul Urus ' + COUPLE + ' pada ' + EVENT_TEXT + '.' +
      (slotLabel ? '\nSlot kehadiran anda: ' + slotLabel : '') +
      '\n\nMohon sahkan semula kehadiran anda (1 klik):\n' + link + '\n\nTerima kasih!';
  }
  const res = UrlFetchApp.fetch('https://api.twilio.com/2010-04-01/Accounts/' + cfg.sid + '/Messages.json', {
    method: 'post', payload: payload, muteHttpExceptions: true,
    headers: { Authorization: 'Basic ' + Utilities.base64Encode(cfg.sid + ':' + cfg.token) }
  });
  const body = JSON.parse(res.getContentText() || '{}');
  return res.getResponseCode() < 300 ? { ok: true, sid: body.sid } : { ok: false, error: body.message || ('HTTP ' + res.getResponseCode()) };
}

function sendReminders_(b) {
  const cfg = twilio_();
  if (!cfg) return { ok: false, error: 'TWILIO_NOT_CONFIGURED' };
  if (!getConfig_().site_url) return { ok: false, error: 'SITE_URL_UNKNOWN' };
  const ids = b.ids ? [].concat(b.ids).map(String) : null;
  const eligible = read_('RSVP', RSVP_HEADERS).filter(function (r) {
    if (ids) return ids.indexOf(String(r.id)) >= 0;
    return r.attending === 'yes' && !r.reconfirm && !r.reminderSent && !truthy_(r.walkIn) && !truthy_(r.checkedIn);
  });
  let sent = 0, failed = 0;
  eligible.slice(0, REMINDER_BATCH).forEach(function (r) {
    const res = sendWhatsApp_(cfg, r.phone, r.name, SLOT_LABELS[r.slot], reminderLink_(r));
    setFields_('RSVP', RSVP_HEADERS, r._row, { reminderSent: now_(), reminderStatus: res.ok ? 'sent ' + res.sid : 'error: ' + res.error });
    res.ok ? sent++ : failed++;
  });
  return { ok: true, sent: sent, failed: failed, remaining: Math.max(0, eligible.length - REMINDER_BATCH) };
}

function testReminder_(b) {
  const cfg = twilio_();
  if (!cfg) return { ok: false, error: 'TWILIO_NOT_CONFIGURED' };
  const phone = normPhone_(b.phone);
  if (phone.length < 9) return { ok: false, error: 'INVALID' };
  const site = getConfig_().site_url || '';
  return sendWhatsApp_(cfg, phone, 'Ujian', SLOT_LABELS[SLOT_IDS[0]] || '', site + 'guest.html?w=' + TENANT_.slug + '&id=TEST');
}

// ---------------- Sheet helpers ----------------
const SHEET_CACHE_ = {};
function sheet_(name, headers) {
  const ss = SS_ || SpreadsheetApp.getActiveSpreadsheet();
  const ck = ss.getId() + '/' + name;
  if (SHEET_CACHE_[ck]) return SHEET_CACHE_[ck];
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  } else {
    // Add any new columns (keeps existing data when this script is updated)
    const head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
    const missing = headers.filter(function (h) { return head.indexOf(h) < 0; });
    if (missing.length) sh.getRange(1, head.filter(String).length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
  }
  SHEET_CACHE_[ck] = sh;
  return sh;
}

function head_(sh) { return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]; }

function read_(name, headers) {
  const values = sheet_(name, headers).getDataRange().getValues();
  const head = values.shift() || headers;
  return values.map(function (r, i) {
    const o = { _row: i + 2 };
    head.forEach(function (h, j) { if (h) o[h] = r[j] instanceof Date ? r[j].toISOString() : r[j]; });
    return o;
  });
}

function cell_(h, v) {
  if (v === undefined || v === null) return '';
  if (h === 'phone' && v !== '') return "'" + v;
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; // neutralise formula injection
}

function writeObj_(name, headers, obj, rowNum) {
  const sh = sheet_(name, headers);
  const row = head_(sh).map(function (h) { return cell_(h, obj[h]); });
  if (rowNum) sh.getRange(rowNum, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
}

function setFields_(name, headers, rowNum, fields) {
  const sh = sheet_(name, headers), head = head_(sh);
  Object.keys(fields).forEach(function (k) {
    const c = head.indexOf(k);
    if (c >= 0) sh.getRange(rowNum, c + 1).setValue(cell_(k, fields[k]));
  });
}

function getConfig_() {
  const o = {};
  read_('Config', CONFIG_HEADERS).forEach(function (r) { if (r.key) o[r.key] = r.value; });
  return o;
}

function setConfig_(key, value) {
  const row = read_('Config', CONFIG_HEADERS).find(function (r) { return r.key === key; });
  if (row) setFields_('Config', CONFIG_HEADERS, row._row, { value: value });
  else writeObj_('Config', CONFIG_HEADERS, { key: key, value: value });
}

function capacities_(cfg) {
  const def = cfg.default_capacity !== undefined && cfg.default_capacity !== '' ? Number(cfg.default_capacity) : DEFAULT_CAPACITY;
  const o = {};
  SLOT_IDS.forEach(function (s) {
    const v = cfg['capacity_' + s];
    o[s] = v !== undefined && v !== '' ? Number(v) : def;
  });
  return o;
}

function usage_(rsvps, excludeId) {
  const o = {};
  SLOT_IDS.forEach(function (s) { o[s] = 0; });
  rsvps.forEach(function (r) {
    if (r.attending === 'yes' && r.id !== excludeId && o[r.slot] !== undefined) o[r.slot] += Number(r.pax) || 0;
  });
  return o;
}

function slotsInfo_(rsvps) {
  const cap = capacities_(getConfig_());
  const used = usage_(rsvps || read_('RSVP', RSVP_HEADERS));
  const o = {};
  SLOT_IDS.forEach(function (s) { o[s] = { used: used[s], capacity: cap[s] }; });
  return o;
}

// ---------------- Misc helpers ----------------
function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function findByPhone_(rsvps, phone) { return phone ? rsvps.find(function (r) { return normPhone_(r.phone) === phone; }) : null; }
function findById_(rsvps, id) { return id ? rsvps.find(function (r) { return String(r.id) === String(id); }) : null; }
function clampPax_(v) { return Math.min(MAX_PAX, Math.max(1, parseInt(v, 10) || 1)); }
function truthy_(v) { return v === true || v === 'TRUE' || v === 'true'; }
function newId_(prefix) { return prefix + Utilities.getUuid().replace(/-/g, '').slice(0, 9); }
function now_() { return new Date().toISOString(); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

function normPhone_(p) {
  let s = String(p || '').replace(/\D/g, '');
  if (s.indexOf('60') === 0) s = '0' + s.slice(2);
  return s;
}

function clean_(v, n) { return String(v == null ? '' : v).trim().slice(0, n); }

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// =====================================================================================
//  PLATFORM — sales, payments (Billplz / ToyyibPay), wedding links & domains, provisioning, emails, seller dashboard
// =====================================================================================
// Prices are decided HERE (never trust the browser). Keep names/prices in sync with platform-config.js.
// domains: path = <site>/<link-name> · sub = <link-name>.<SUBDOMAIN_ROOT> · custom = couple's own domain
const PLANS_ = {
  kenangan: { name: 'Kenangan', price: 129, flags: { invite: false, pass: false, album: true, hub: false, usher: false, live: false, music: false }, domains: { sub: false, custom: false, customAddon: false } },
  majlis: { name: 'Majlis', price: 249, flags: { invite: true, pass: true, album: true, hub: true, usher: false, live: false, music: false }, domains: { sub: true, custom: false, customAddon: true } },
  pro: { name: 'Majlis Pro', price: 449, flags: { invite: true, pass: true, album: true, hub: true, usher: true, live: true, seating: false, music: true }, domains: { sub: true, custom: true, customAddon: false } },
  prestige: { name: 'Majlis Prestige', price: 899, flags: { invite: true, pass: true, album: true, hub: true, usher: true, live: true, seating: true, music: true }, domains: { sub: true, custom: true, customAddon: false } }
};
// Plan ids sold before the Dec 2026 pilot pricing
const LEGACY_PLANS_ = { asas: 'majlis', premium: 'majlis', platinum: 'pro' };
const planDef_ = function (id) { return PLANS_[id] || PLANS_[LEGACY_PLANS_[id]] || PLANS_.kenangan; };
const DOMAIN_ADDON_PRICE = 79; // own domain for Majlis (Majlis Pro: included)
// Launch offer "Pasangan Perintis": the first SLOTS paid orders get PCT % off the plan price (not the domain add-on).
// Keep in sync with PROMO in platform-config.js. Switch off any time with script property PROMO_OFF = 1.
const PROMO_ = { id: 'perintis', slots: 20, pct: 40 };
// Link names that would clash with site pages / folders
const RESERVED_SLUGS_ = ['app', 'assets', 'api', 'admin', 'www', 'setup', 'checkout', 'owner', 'terms', 'thankyou', 'pay-demo', 'index', 'majlisora', 'mail', 'edge', 'demo', 'help', 'support', 'account', 'signin', 'login'];
// Keep in sync with app/themes.js (30 themes: simple · premium · timeless)
const THEME_IDS_ = ['gading-minimal', 'monokrom', 'linen-putih', 'oat-karamel', 'taman-sage', 'biru-kabus', 'blush-rose', 'lilac-lembut', 'kenanga-mentega', 'pasir-pantai',
  'peranakan-kaca', 'malam-purnama', 'beludu-hitam', 'marmar-emas', 'champagne-vellum', 'zamrud-islamik', 'lampu-kristal', 'delima-mahkota', 'biru-diraja', 'lavender-senja',
  'songket-diraja', 'tenun-nila', 'batik-sutera', 'ukiran-kayu', 'peranakan-klasik', 'renda-vintaj', 'warkah-kasih', 'andalusia', 'terakota-rustik', 'emas-klasik'];
const ORDER_HEADERS = ['orderId', 'created', 'plan', 'amount', 'name', 'email', 'phone', 'coupleNames', 'weddingDate', 'theme',
  'status', 'billCode', 'refno', 'paidAt', 'setupToken', 'slug', 'emailLog', 'note', 'siteBase', 'lang', 'gateway', 'domainAddon', 'promo', 'listPrice'];
const TENANT_HEADERS = ['slug', 'orderId', 'plan', 'created', 'sheetId', 'folderId', 'email', 'eventDate', 'status', 'config', 'domain', 'domainStatus', 'domainMode'];
const WEDDING_SHEETS_ = [['RSVP', RSVP_HEADERS], ['Groups', GROUP_HEADERS], ['Config', CONFIG_HEADERS], ['Photos', PHOTO_HEADERS], ['Ushers', USHER_HEADERS], ['Gifts', GIFT_HEADERS], ['Events', EVENT_HEADERS]];
const MS_DAYS_ = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const MS_MONTHS_ = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'];

/** Run once after pasting (and after updates): creates the platform sheets, keys and Drive folder. */
function platformSetup() {
  const props = PropertiesService.getScriptProperties();
  withSS_(platformSS_(), function () { sheet_('Orders', ORDER_HEADERS); sheet_('Tenants', TENANT_HEADERS); });
  if (!props.getProperty('OWNER_KEY')) props.setProperty('OWNER_KEY', Utilities.getUuid().replace(/-/g, '').slice(0, 16));
  if (!props.getProperty('WEDDINGS_FOLDER_ID')) props.setProperty('WEDDINGS_FOLDER_ID', DriveApp.createFolder(brand_() + ' — Weddings').getId());
  if (props.getProperty('BILLPLZ_SECRET') && !props.getProperty('BILLPLZ_COLLECTION')) {
    const res = UrlFetchApp.fetch(bpBase_() + '/collections', { method: 'post', muteHttpExceptions: true, headers: bpAuth_(), payload: { title: brand_() + ' Wedding Packages' } });
    const j = parseJson_(res.getContentText());
    if (j && j.id) props.setProperty('BILLPLZ_COLLECTION', j.id);
    Logger.log('Billplz collection: ' + (props.getProperty('BILLPLZ_COLLECTION') || 'FAILED — ' + res.getContentText()));
  }
  if (props.getProperty('TOYYIBPAY_SECRET') && !props.getProperty('TOYYIBPAY_CATEGORY')) {
    const res = UrlFetchApp.fetch(tpBase_() + '/index.php/api/createCategory', {
      method: 'post', muteHttpExceptions: true,
      payload: { catname: brand_().replace(/[^\w ]/g, '').slice(0, 30) || 'Wedding', catdescription: 'Wedding packages', userSecretKey: props.getProperty('TOYYIBPAY_SECRET') }
    });
    const j = parseJson_(res.getContentText());
    if (j && j[0] && j[0].CategoryCode) props.setProperty('TOYYIBPAY_CATEGORY', j[0].CategoryCode);
    Logger.log('ToyyibPay category: ' + (props.getProperty('TOYYIBPAY_CATEGORY') || 'FAILED — ' + res.getContentText()));
  }
  ScriptApp.getOAuthToken();
  MailApp.getRemainingDailyQuota();
  Logger.log('Seller dashboard key (OWNER_KEY): ' + props.getProperty('OWNER_KEY'));
  Logger.log('Web app URL (after deploying): ' + (ScriptApp.getService().getUrl() || 'deploy first'));
}

/** Run once: hourly job for WhatsApp reminders (all weddings) + daily email automation. */
function installPlatformTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'platformHourly') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('platformHourly').timeBased().everyHours(1).create();
  Logger.log('Platform trigger installed.');
}

function platformHourly() {
  const tenants = withSS_(platformSS_(), function () { return read_('Tenants', TENANT_HEADERS); });
  tenants.filter(function (t) { return t.status === 'live'; }).forEach(function (t) {
    try { bindTenant_(t.slug); sendScheduledReminders_(); } catch (e) { Logger.log(t.slug + ': ' + e); }
  });
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('LAST_DAILY') !== today_()) { props.setProperty('LAST_DAILY', today_()); dailyEmails_(); }
}

// ---------------- HTTP entry points ----------------
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    if (p.w) { bindTenant_(p.w); return json_(weddingGet_(p)); }
    return json_(platformGet_(p));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    // Payment gateways notify us server-to-server with form-encoded posts (not JSON)
    if (p.x_signature && p.id && p.collection_id) return ContentService.createTextOutput(bpCallback_(p));
    if (p.billcode && p.hash && p.refno !== undefined) return ContentService.createTextOutput(tpCallback_(p));
    const b = JSON.parse(e.postData.contents);
    if (b.w) { bindTenant_(b.w); return weddingPost_(b); }
    return json_(platformPost_(b));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function platformGet_(p) {
  if (p.action === 'plans') return { ok: true, plans: PLANS_, promo: promoInfo_() };
  if (p.action === 'resolveHost') return resolveHost_(p.host);
  if (p.action === 'checkSlug') return checkSlug_(p.slug, p.token);
  return { ok: true, service: brand_() };
}

function platformPost_(b) {
  switch (b.action) {
    case 'createOrder': return createOrder_(b);
    case 'orderStatus': return orderStatus_(b);
    case 'setupLoad': return setupLoad_(b);
    case 'saveSetup': return saveSetup_(b);
    case 'checkSlug': return checkSlug_(b.slug, b.token);
    case 'askLog': return askLog_(b);
    case 'signInStart': return signInStart_(b);
    case 'signInVerify': return signInVerify_(b);
    case 'myWeddings': return myWeddings_(b);
  }
  if (!b.ownerKey || b.ownerKey !== PropertiesService.getScriptProperties().getProperty('OWNER_KEY')) return { ok: false, error: 'UNAUTHORIZED' };
  switch (b.action) {
    case 'ownerData': return ownerData_();
    case 'ownerMarkPaid': return ownerMarkPaid_(b);
    case 'ownerResend': return ownerResend_(b);
    case 'ownerTenantStatus': return ownerTenantStatus_(b);
    case 'ownerDomain': return ownerDomain_(b);
  }
  return { ok: false, error: 'UNKNOWN_ACTION' };
}

// ---------------- Tenants ----------------
function platformSS_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function withSS_(ss, fn) { const prev = SS_; SS_ = ss; try { return fn(); } finally { SS_ = prev; } }

/** Per-wedding "script properties" (admin key, album folder, usher pairing) live in that wedding's Config sheet. */
function TPROPS_() {
  return {
    getProperty: function (k) { const v = getConfig_()['prop_' + k]; return v === undefined || v === '' ? null : String(v); },
    setProperty: function (k, v) { setConfig_('prop_' + k, v); },
    deleteProperty: function (k) { setConfig_('prop_' + k, ''); }
  };
}

function findTenant_(slug) {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('t:' + slug);
  if (hit) return JSON.parse(hit);
  const t = withSS_(platformSS_(), function () { return read_('Tenants', TENANT_HEADERS).find(function (r) { return String(r.slug) === slug; }); });
  if (!t) return null;
  const rec = { slug: String(t.slug), orderId: t.orderId, plan: t.plan, sheetId: t.sheetId, folderId: t.folderId, status: t.status, config: parseJson_(t.config) || {},
    domain: String(t.domain || ''), domainStatus: String(t.domainStatus || ''), domainMode: String(t.domainMode || '') };
  cache.put('t:' + slug, JSON.stringify(rec), 300);
  return rec;
}

function bindTenant_(slug) {
  const t = findTenant_(String(slug || '').toLowerCase().replace(/[^a-z0-9-]/g, ''));
  if (!t || t.status === 'disabled') throw new Error('TENANT_NOT_FOUND');
  TENANT_ = t;
  TENANT_.flags = planDef_(t.plan).flags;
  SS_ = SpreadsheetApp.openById(t.sheetId);
  const c = t.config;
  SLOT_IDS = (c.slots || []).map(function (s) { return s.id; });
  SLOT_LABELS = {};
  (c.slots || []).forEach(function (s) { SLOT_LABELS[s.id] = s.label.ms; });
  EVENT_DATE = c.date;
  COUPLE = (c.host === 'bride' ? [c.bride.short, c.groom.short] : [c.groom.short, c.bride.short]).join(' & ');
  EVENT_TEXT = dateMs_(c.date) + ' · ' + c.venue.name;
  return t;
}

/** What the wedding pages are allowed to see (no ids, keys or emails). */
function publicTenantConfig_() {
  const c = JSON.parse(JSON.stringify(TENANT_.config));
  c.plan = TENANT_.plan;
  if (tenantExpired_()) c.expired = true;
  delete c.firstDate;
  return c;
}

// ---------------- One plan = one wedding ----------------
const ACTIVE_DAYS_AFTER_ = 90;     // guest pages close this many days after the wedding (Terms §1)
const NAME_LOCK_DAYS_ = 14;        // couple names can be corrected freely for 14 days or until the first RSVP
const DATE_MOVE_DAYS_ = 365;       // a postponement may move the date up to 12 months from the original
const dayMs_ = 86400000;
const isoDay_ = function (iso) { const p = String(iso || '').split('-').map(Number); return p.length === 3 ? Date.UTC(p[0], p[1] - 1, p[2]) : NaN; };
const todayUtc_ = function () { const d = new Date(Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd') + 'T00:00:00Z'); return d.getTime(); };
function tenantExpired_() {
  const d = isoDay_((TENANT_.config || {}).date);
  return !isNaN(d) && todayUtc_() > d + ACTIVE_DAYS_AFTER_ * dayMs_;
}
/** What the couple may still change in the setup wizard. */
function setupLocks_(tRow, cfg, rsvpCount) {
  const first = cfg.firstDate || cfg.date, firstMs = isoDay_(first), today = todayUtc_();
  const created = new Date(tRow.created).getTime();
  return {
    passed: !isNaN(isoDay_(cfg.date)) && today > isoDay_(cfg.date),
    names: rsvpCount > 0 || (!isNaN(created) && Date.now() - created > NAME_LOCK_DAYS_ * dayMs_),
    firstDate: first,
    minDate: Utilities.formatDate(new Date(Math.max(today, firstMs - DATE_MOVE_DAYS_ * dayMs_)), 'UTC', 'yyyy-MM-dd'),
    maxDate: Utilities.formatDate(new Date(firstMs + DATE_MOVE_DAYS_ * dayMs_), 'UTC', 'yyyy-MM-dd')
  };
}
function tenantRow_(slug) { return withSS_(platformSS_(), function () { return read_('Tenants', TENANT_HEADERS).find(function (r) { return String(r.slug) === slug; }); }); }
function lockInfo_(slug) {
  const row = tenantRow_(slug);
  if (!row) return null;
  bindTenant_(slug);
  return setupLocks_(row, parseJson_(row.config) || {}, read_('RSVP', RSVP_HEADERS).length);
}

// ---------------- Orders & ToyyibPay ----------------
function tpBase_() { return PropertiesService.getScriptProperties().getProperty('TOYYIBPAY_SANDBOX') === '0' ? 'https://toyyibpay.com' : 'https://dev.toyyibpay.com'; }
function brand_() { return PropertiesService.getScriptProperties().getProperty('BRAND') || 'MAJLISORA'; }
const tpText_ = function (s, n) { return String(s || '').replace(/[^A-Za-z0-9 _]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); };
const isUrl_ = function (u) { return /^https:\/\/[^\s"'<>]+$/.test(u) || /^http:\/\/localhost(:\d+)?\/[^\s"'<>]*$/.test(u); };

function createOrder_(b) {
  const plan = PLANS_[b.plan];
  const name = clean_(b.name, 80), email = clean_(b.email, 120).toLowerCase(), phone = normPhone_(b.phone);
  if (!plan || !name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || phone.length < 9) return { ok: false, error: 'INVALID' };
  const siteBase = String(b.siteBase || '');
  if (!isUrl_(siteBase)) return { ok: false, error: 'INVALID_SITE' };
  const addon = !!b.domainAddon && plan.domains.customAddon;
  const promo = promoInfo_();
  const planPrice = promo ? promoPrice_(plan.price) : plan.price;
  const amount = planPrice + (addon ? DOMAIN_ADDON_PRICE : 0);
  const orderId = 'OR' + Utilities.formatDate(new Date(), TZ, 'yyMMdd') + Utilities.getUuid().replace(/-/g, '').slice(0, 6).toUpperCase();
  const gw = gateway_();
  if (!gw) return { ok: false, error: 'PAYMENT_NOT_CONFIGURED' };
  const bill = gw === 'billplz' ? bpCreateBill_(orderId, plan, amount, name, email, phone, siteBase, b.lang) : tpCreateBill_(orderId, plan, amount, name, email, phone, siteBase, b.lang);
  if (!bill.ok) return bill;
  withSS_(platformSS_(), function () {
    writeObj_('Orders', ORDER_HEADERS, {
      orderId: orderId, created: now_(), plan: b.plan, amount: amount, name: name, email: email, phone: phone,
      coupleNames: clean_(b.coupleNames, 80), weddingDate: clean_(b.weddingDate, 10), theme: THEME_IDS_.indexOf(b.theme) >= 0 ? b.theme : THEME_IDS_[0],
      status: 'pending', billCode: bill.billCode, refno: '', paidAt: '', setupToken: '', slug: '', emailLog: '', note: '', siteBase: siteBase,
      lang: b.lang === 'en' ? 'en' : 'ms', gateway: gw, domainAddon: addon, promo: promo ? PROMO_.id : '', listPrice: plan.price
    });
  });
  return { ok: true, orderId: orderId, paymentUrl: bill.paymentUrl, amount: amount, promo: promo ? PROMO_.id : '' };
}

// ---------------- Sign in with email (6-digit code → 60-day signed session) ----------------
const SIGNIN_CODE_MIN_ = 10, SIGNIN_TRIES_ = 5, SESSION_DAYS_ = 60;
function sessionSecret_() {
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty('SESSION_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); props.setProperty('SESSION_SECRET', s); }
  return s;
}
const hmac_ = function (msg) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(msg, sessionSecret_())).replace(/=+$/, ''); };
const cleanEmail_ = function (e) { e = clean_(e, 120).toLowerCase(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) ? e : ''; };
const buyerOrders_ = function (email) {
  return withSS_(platformSS_(), function () { return read_('Orders', ORDER_HEADERS); })
    .filter(function (o) { return String(o.email).toLowerCase() === email && ['paid', 'live'].indexOf(o.status) >= 0; });
};
/** Always answers ok (never reveals whether an email has bought). Sends a code only to real buyers. */
function signInStart_(b) {
  const email = cleanEmail_(b.email);
  if (!email) return { ok: false, error: 'INVALID' };
  const cache = CacheService.getScriptCache(), rk = 'sir:' + email, n = Number(cache.get(rk) || 0);
  if (n >= 5) return { ok: true };                      // max 5 codes per 15 minutes per email
  cache.put(rk, String(n + 1), 900);
  const orders = buyerOrders_(email);
  if (!orders.length) return { ok: true };
  const code = String(Math.floor(100000 + Math.random() * 900000));
  cache.put('sic:' + email, JSON.stringify({ h: hmac_('code|' + email + '|' + code), n: 0 }), SIGNIN_CODE_MIN_ * 60);
  const o = orders[orders.length - 1];
  sendEmail_(email, T_(o, 'Kod log masuk MAJLISORA: ', 'Your MAJLISORA sign-in code: ') + code, emailShell_(T_(o, 'Kod log masuk anda', 'Your sign-in code'),
    '<p style="font:600 34px Arial,sans-serif;letter-spacing:.3em;margin:8px 0 16px;color:#141210">' + code + '</p>' +
    '<p>' + T_(o, 'Masukkan kod ini di halaman log masuk. Sah selama ' + SIGNIN_CODE_MIN_ + ' minit.', 'Enter this code on the sign-in page. It is valid for ' + SIGNIN_CODE_MIN_ + ' minutes.') + '</p>' +
    '<p style="font-size:13px;color:#6b645c">' + T_(o, 'Bukan anda? Abaikan emel ini — tiada siapa boleh log masuk tanpa kod ini.', 'Not you? Ignore this email — nobody can sign in without this code.') + '</p>', o), null, '');
  return { ok: true };
}
function signInVerify_(b) {
  const email = cleanEmail_(b.email), code = String(b.code || '').replace(/\D/g, '');
  if (!email || code.length !== 6) return { ok: false, error: 'INVALID' };
  const cache = CacheService.getScriptCache(), key = 'sic:' + email, rec = parseJson_(cache.get(key));
  if (!rec || rec.n >= SIGNIN_TRIES_) return { ok: false, error: 'CODE_EXPIRED' };
  if (rec.h !== hmac_('code|' + email + '|' + code)) { rec.n++; cache.put(key, JSON.stringify(rec), SIGNIN_CODE_MIN_ * 60); return { ok: false, error: 'BAD_CODE' }; }
  cache.remove(key);
  const exp = Date.now() + SESSION_DAYS_ * dayMs_;
  const body = Utilities.base64EncodeWebSafe(email + '|' + exp).replace(/=+$/, '');
  return { ok: true, email: email, token: body + '.' + hmac_('session|' + body), expires: new Date(exp).toISOString() };
}
function sessionEmail_(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 2 || hmac_('session|' + parts[0]) !== parts[1]) return '';
  const raw = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0] + '==='.slice((parts[0].length + 3) % 4))).getDataAsString().split('|');
  return Number(raw[1]) > Date.now() ? raw[0] : '';
}
/** Everything the buyer owns: one card per paid order (set up or not). */
function myWeddings_(b) {
  const email = sessionEmail_(b.token);
  if (!email) return { ok: false, error: 'SIGNED_OUT' };
  const weddings = buyerOrders_(email).reverse().map(function (o) {
    const out = { orderId: o.orderId, plan: o.plan, planName: planDef_(o.plan).name, paidAt: o.paidAt, setupUrl: setupUrl_(o), slug: String(o.slug || ''),
      couple: o.coupleNames, date: o.weddingDate };
    if (!o.slug) return out;
    const t = findTenant_(String(o.slug));
    if (!t) return out;
    bindTenant_(t.slug);
    const c = t.config || {};
    out.couple = (c.host === 'bride' ? [c.bride.short, c.groom.short] : [c.groom.short, c.bride.short]).join(' & ');
    out.date = c.date; out.expired = tenantExpired_(); out.status = t.status;
    out.adminKey = TPROPS_().getProperty('ADMIN_KEY');
    out.links = weddingLinks_(String(o.siteBase || '') + 'app/', t.slug, o.plan, t, o.siteBase);
    return out;
  });
  return { ok: true, email: email, weddings: weddings };
}

// ---------------- Help assistant (Ora): questions it couldn't answer → "Questions" sheet ----------------
const QUESTION_HEADERS = ['timestamp', 'kind', 'question', 'topic', 'score', 'lang', 'page'];
function askLog_(b) {
  const q = clean_(b.q, 300);
  if (!q || ['unanswered', 'not_helpful'].indexOf(b.kind) < 0) return { ok: false, error: 'INVALID' };
  // Flood guard: at most 120 entries per 10 minutes for the whole site
  const cache = CacheService.getScriptCache(), n = Number(cache.get('asklog') || 0);
  if (n >= 120) return { ok: true, skipped: true };
  cache.put('asklog', String(n + 1), 600);
  withSS_(platformSS_(), function () {
    writeObj_('Questions', QUESTION_HEADERS, { timestamp: now_(), kind: b.kind, question: q, topic: clean_(b.topic, 40),
      score: Number(b.score) || 0, lang: b.lang === 'en' ? 'en' : 'ms', page: clean_(b.page, 60) });
  });
  return { ok: true };
}

// ---------------- Launch offer (Pasangan Perintis) ----------------
const promoPrice_ = function (price) { return Math.round(price * (100 - PROMO_.pct) / 100); };
/** Places left, counted on PAID promo orders (abandoned payments don't use a place). null = offer finished or switched off. */
function promoInfo_() {
  if (PropertiesService.getScriptProperties().getProperty('PROMO_OFF') === '1') return null;
  const used = withSS_(platformSS_(), function () {
    return read_('Orders', ORDER_HEADERS).filter(function (o) { return o.promo === PROMO_.id && o.status === 'paid'; }).length;
  });
  const left = Math.max(0, PROMO_.slots - used);
  return left ? { id: PROMO_.id, pct: PROMO_.pct, slots: PROMO_.slots, left: left } : null;
}

/** Billplz if its secret key is set (default), else ToyyibPay. Force with script property PAYMENT_GATEWAY. */
function gateway_() {
  const props = PropertiesService.getScriptProperties();
  const forced = props.getProperty('PAYMENT_GATEWAY');
  const bp = props.getProperty('BILLPLZ_SECRET') && props.getProperty('BILLPLZ_COLLECTION');
  const tp = props.getProperty('TOYYIBPAY_SECRET') && props.getProperty('TOYYIBPAY_CATEGORY');
  if (forced === 'toyyibpay') return tp ? 'toyyibpay' : '';
  if (forced === 'billplz') return bp ? 'billplz' : '';
  return bp ? 'billplz' : tp ? 'toyyibpay' : '';
}

// ---------------- Billplz (API v3) ----------------
function bpBase_() { return PropertiesService.getScriptProperties().getProperty('BILLPLZ_SANDBOX') === '0' ? 'https://www.billplz.com/api/v3' : 'https://www.billplz-sandbox.com/api/v3'; }
function bpAuth_() { return { Authorization: 'Basic ' + Utilities.base64Encode(PropertiesService.getScriptProperties().getProperty('BILLPLZ_SECRET') + ':') }; }

function bpCreateBill_(orderId, plan, amount, name, email, phone, siteBase, lang) {
  const res = UrlFetchApp.fetch(bpBase_() + '/bills', {
    method: 'post', muteHttpExceptions: true, headers: bpAuth_(),
    payload: {
      collection_id: PropertiesService.getScriptProperties().getProperty('BILLPLZ_COLLECTION'),
      email: email, mobile: '6' + phone, name: name.slice(0, 255), amount: String(amount * 100),
      description: (brand_() + ' — ' + (lang === 'en' ? plan.name + ' wedding plan' : 'Pakej majlis ' + plan.name) + ' (' + orderId + ')').slice(0, 200),
      // CALLBACK_URL (optional) = https://majlisora.com/billplz-callback once the edge worker runs
      callback_url: PropertiesService.getScriptProperties().getProperty('CALLBACK_URL') || ScriptApp.getService().getUrl(),
      redirect_url: siteBase + 'thankyou.html?order_id=' + orderId,
      reference_1_label: 'Order', reference_1: orderId
    }
  });
  const j = parseJson_(res.getContentText());
  if (!j || !j.id || !j.url) return { ok: false, error: 'PAYMENT_ERROR', detail: String(res.getContentText()).slice(0, 200) };
  return { ok: true, billCode: j.id, paymentUrl: j.url };
}

const hmacHex_ = function (s, key) {
  return Utilities.computeHmacSha256Signature(s, key, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
};
/** Billplz X Signature: every key+value (except x_signature), sorted case-insensitively, joined with "|", HMAC-SHA256. */
function bpSignature_(params, key) {
  const parts = Object.keys(params).filter(function (k) { return k !== 'x_signature'; })
    .map(function (k) { return k + String(params[k] == null ? '' : params[k]); })
    .sort(function (a, b) { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; });
  return hmacHex_(parts.join('|'), key);
}

function bpCallback_(p) {
  const key = PropertiesService.getScriptProperties().getProperty('BILLPLZ_XSIGN') || '';
  if (!key || String(p.x_signature).toLowerCase() !== bpSignature_(p, key)) return 'INVALID';
  const order = findOrder_(function (o) { return o.billCode === p.id; });
  if (!order) return 'UNKNOWN';
  if (String(p.paid) === 'true') markPaid_(order, p.transaction_id || p.id, 'billplz');
  else if (order.status === 'pending') updateOrder_(order, { status: 'failed', note: clean_(p.transaction_status || 'unpaid', 120) });
  return 'OK';
}

function bpBill_(id) {
  const res = UrlFetchApp.fetch(bpBase_() + '/bills/' + encodeURIComponent(id), { method: 'get', muteHttpExceptions: true, headers: bpAuth_() });
  return parseJson_(res.getContentText()) || {};
}

// ---------------- ToyyibPay (alternative gateway) ----------------
function tpCreateBill_(orderId, plan, amount, name, email, phone, siteBase, lang) {
  const props = PropertiesService.getScriptProperties();
  const res = UrlFetchApp.fetch(tpBase_() + '/index.php/api/createBill', {
    method: 'post', muteHttpExceptions: true,
    payload: {
      userSecretKey: props.getProperty('TOYYIBPAY_SECRET'), categoryCode: props.getProperty('TOYYIBPAY_CATEGORY'),
      billName: tpText_(brand_() + ' ' + plan.name, 30), billDescription: tpText_('Pakej ' + plan.name + ' majlis perkahwinan ' + orderId, 100),
      billPriceSetting: 1, billPayorInfo: 1, billAmount: amount * 100,
      billReturnUrl: siteBase + 'thankyou.html', billCallbackUrl: ScriptApp.getService().getUrl(),
      billExternalReferenceNo: orderId, billTo: name, billEmail: email, billPhone: phone,
      billSplitPayment: 0, billSplitPaymentArgs: '', billPaymentChannel: '2', billChargeToCustomer: '', billExpiryDays: 3,
      billContentEmail: lang === 'en' ? 'Thank you! Your wedding setup link will be emailed once payment is confirmed.' : 'Terima kasih! Pautan setup majlis anda akan dihantar ke emel ini sebaik bayaran disahkan.'
    }
  });
  const j = parseJson_(res.getContentText());
  const billCode = j && j[0] && j[0].BillCode;
  if (!billCode) return { ok: false, error: 'PAYMENT_ERROR', detail: (j && j.msg) || String(res.getContentText()).slice(0, 200) };
  return { ok: true, billCode: billCode, paymentUrl: tpBase_() + '/' + billCode };
}

const md5Hex_ = function (s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
};

/** ToyyibPay callback: verify MD5(secret + status + order_id + refno + "ok") before trusting it. */
function tpCallback_(p) {
  const secret = PropertiesService.getScriptProperties().getProperty('TOYYIBPAY_SECRET') || '';
  const expected = md5Hex_(secret + p.status + p.order_id + p.refno + 'ok');
  if (!secret || String(p.hash).toLowerCase() !== expected) return 'INVALID';
  const order = findOrder_(function (o) { return o.orderId === p.order_id && o.billCode === p.billcode; });
  if (!order) return 'UNKNOWN';
  if (String(p.status) === '1') markPaid_(order, p.refno, 'toyyibpay');
  else if (String(p.status) === '3' && order.status === 'pending') updateOrder_(order, { status: 'failed', note: clean_(p.reason, 120) });
  return 'OK';
}

/** Return page: confirm status (asks ToyyibPay directly if the callback hasn't arrived yet). */
function orderStatus_(b) {
  const order = findOrder_(function (o) { return o.orderId === b.orderId && o.billCode === b.billCode; });
  if (!order) return { ok: false, error: 'NOT_FOUND' };
  if (order.status === 'pending' || order.status === 'failed') {
    if (order.gateway === 'billplz') {
      const bill = bpBill_(order.billCode);
      if (bill.paid === true || bill.state === 'paid') markPaid_(order, bill.id, 'billplz-check');
    } else {
      const tx = tpTransactions_(order.billCode);
      const paid = tx.find(function (t) { return String(t.billpaymentStatus) === '1'; });
      if (paid) markPaid_(order, paid.billpaymentInvoiceNo || '', 'toyyibpay-check');
    }
  }
  const o = findOrder_(function (x) { return x.orderId === order.orderId; });
  const done = ['paid', 'live'].indexOf(o.status) >= 0;
  return { ok: true, status: o.status, plan: o.plan, email: o.email, setupToken: done ? o.setupToken : '', amount: Number(o.amount) || 0, promo: o.promo || '' };
}

function tpTransactions_(billCode) {
  const secret = PropertiesService.getScriptProperties().getProperty('TOYYIBPAY_SECRET');
  const res = UrlFetchApp.fetch(tpBase_() + '/index.php/api/getBillTransactions', { method: 'post', muteHttpExceptions: true, payload: { billCode: billCode, userSecretKey: secret } });
  const j = parseJson_(res.getContentText());
  return Array.isArray(j) ? j : [];
}

function markPaid_(order, refno, via) {
  const updated = withLock_(function () {
    const o = findOrder_(function (x) { return x.orderId === order.orderId; });
    if (!o || ['paid', 'live'].indexOf(o.status) >= 0) return null; // already processed (callback + return page race)
    const f = { status: 'paid', refno: clean_(refno, 60), paidAt: now_(), setupToken: 'st' + Utilities.getUuid().replace(/-/g, ''), note: via };
    updateOrder_(o, f);
    return Object.assign(o, f);
  });
  if (updated) {
    sendEmail_(updated.email, T_(updated, 'Pembayaran diterima — mula setup majlis anda', 'Payment received — set up your wedding'), emailPaid_(updated), updated, 'paid');
    const owner = PropertiesService.getScriptProperties().getProperty('OWNER_EMAIL') || Session.getEffectiveUser().getEmail();
    if (owner) sendEmail_(owner, 'Jualan baharu: ' + planDef_(updated.plan).name + ' RM' + updated.amount + ' (' + updated.orderId + ')', emailOwnerSale_(updated), null, '');
  }
  return updated;
}

function findOrder_(pred) { return withSS_(platformSS_(), function () { return read_('Orders', ORDER_HEADERS).find(pred) || null; }); }
function updateOrder_(o, fields) { withSS_(platformSS_(), function () { setFields_('Orders', ORDER_HEADERS, o._row, fields); }); }

// ---------------- Setup wizard → wedding provisioning ----------------
function setupLoad_(b) {
  const o = findOrder_(function (x) { return x.setupToken && x.setupToken === b.token; });
  if (!o) return { ok: false, error: 'NOT_FOUND' };
  const t = o.slug ? findTenant_(String(o.slug)) : null;
  return {
    ok: true, plan: o.plan, slug: o.slug || '', config: t ? t.config : null, locks: t ? lockInfo_(String(o.slug)) : null,
    domains: domainRights_(o), subRoot: subRoot_(),
    domain: t ? { name: t.domain || '', status: t.domainStatus || '', mode: t.domainMode || '' } : null,
    order: { name: o.name, email: o.email, coupleNames: o.coupleNames, weddingDate: o.weddingDate, theme: o.theme }
  };
}

function buildSlots_(start, end, len) {
  const toMin = function (hm) { return Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5)); };
  const toHM = function (m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); };
  const ms = function (hm) { const m = toMin(hm), h = Math.floor(m / 60); return (h > 12 ? h - 12 : h || 12) + '.' + ('0' + (m % 60)).slice(-2) + ' ' + (h < 12 ? 'pagi' : h === 12 ? 'tengah hari' : h < 19 ? 'petang' : 'malam'); };
  const en = function (hm) { const m = toMin(hm), h = Math.floor(m / 60); return (h % 12 || 12) + ':' + ('0' + (m % 60)).slice(-2) + ' ' + (h < 12 ? 'AM' : 'PM'); };
  const out = [];
  for (let m = toMin(start), i = 1; m < toMin(end) && i <= 12; m += len, i++) {
    const s = toHM(m), e = toHM(Math.min(m + len, toMin(end)));
    out.push({ id: 's' + i, start: s, end: e, label: { ms: ms(s) + ' – ' + ms(e), en: en(s) + ' – ' + en(e) } });
  }
  return out;
}

function dateMs_(iso) {
  const p = String(iso).split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  return MS_DAYS_[d.getUTCDay()] + ', ' + p[2] + ' ' + MS_MONTHS_[p[1] - 1] + ' ' + p[0];
}

function cleanPerson_(x, n) { x = x || {}; return { full: clean_(x.full, n || 100), short: clean_(x.short, 30) }; }
function cleanParents_(x) { x = x || {}; return { father: clean_(x.father, 100), mother: clean_(x.mother, 100) }; }

function saveSetup_(b) {
  const o = findOrder_(function (x) { return x.setupToken && x.setupToken === b.token; });
  if (!o || ['paid', 'live'].indexOf(o.status) < 0) return { ok: false, error: 'NOT_FOUND' };
  const d = b.data || {};
  const hm = /^([01]\d|2[0-3]):[0-5]\d$/;
  const cfg = {
    theme: THEME_IDS_.indexOf(d.theme) >= 0 ? d.theme : THEME_IDS_[0],
    host: d.host === 'bride' ? 'bride' : 'groom', hashtag: clean_(d.hashtag, 40),
    groom: cleanPerson_(d.groom), bride: cleanPerson_(d.bride),
    groomParents: cleanParents_(d.groomParents), brideParents: cleanParents_(d.brideParents),
    date: /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : '',
    startTime: hm.test(d.startTime) ? d.startTime : '11:00', endTime: hm.test(d.endTime) ? d.endTime : '16:00',
    slotMinutes: [30, 45, 60, 90, 120, 180, 240].indexOf(Number(d.slotMinutes)) >= 0 ? Number(d.slotMinutes) : 60,
    totalPax: Math.max(10, Math.min(5000, parseInt(d.totalPax, 10) || 500)),
    venue: { name: clean_((d.venue || {}).name, 100), address: clean_((d.venue || {}).address, 200), mapsQuery: clean_((d.venue || {}).mapsQuery, 200) },
    contacts: { groom: [], bride: [] }
  };
  ['groom', 'bride'].forEach(function (side) {
    [].concat((d.contacts || {})[side] || []).slice(0, 3).forEach(function (c) {
      const ph = normPhone_(c.phone);
      if (clean_(c.name, 40) && ph.length >= 9) cfg.contacts[side].push({ name: clean_(c.name, 40), phone: '6' + ph, role: side === 'groom' ? { ms: 'Pihak Pengantin Lelaki', en: "Groom's side" } : { ms: 'Pihak Pengantin Perempuan', en: "Bride's side" } });
    });
  });
  if (!cfg.groom.short || !cfg.bride.short || !cfg.groom.full || !cfg.bride.full || !cfg.date || !cfg.venue.name || cfg.startTime >= cfg.endTime) return { ok: false, error: 'INVALID' };
  cfg.slots = buildSlots_(cfg.startTime, cfg.endTime, cfg.slotMinutes);
  const appBase = String(b.appBase || '');
  if (!isUrl_(appBase)) return { ok: false, error: 'INVALID_SITE' };

  const story = clean_(d.story, 2000);
  let slug = String(o.slug || '');
  let created = false;
  const props = PropertiesService.getScriptProperties();
  const rights = domainRights_(o);
  const wantDomain = rights.custom ? cleanDomain_(b.domain) : '';
  if (b.domain && rights.custom && !wantDomain) return { ok: false, error: 'INVALID_DOMAIN' };
  if (!slug) {
    // ---- Provision: own spreadsheet + Drive folder for this wedding ----
    const chosen = slugify_(b.slug || '');
    if (b.slug) {
      const chk = checkSlug_(chosen, b.token);
      if (!chk.available) return { ok: false, error: 'SLUG_TAKEN', reason: chk.reason };
      slug = chosen;
    } else {
      slug = slugify_(cfg.groom.short + '-' + cfg.bride.short).slice(0, 26) + '-' + Utilities.getUuid().slice(0, 4);
    }
    const parent = DriveApp.getFolderById(props.getProperty('WEDDINGS_FOLDER_ID'));
    const folder = parent.createFolder(cfg.groom.short + ' & ' + cfg.bride.short + ' (' + cfg.date + ') ' + slug);
    const ss = SpreadsheetApp.create('Majlis ' + cfg.groom.short + ' & ' + cfg.bride.short + ' — ' + cfg.date);
    DriveApp.getFileById(ss.getId()).moveTo(folder);
    withSS_(ss, function () {
      WEDDING_SHEETS_.forEach(function (x) { sheet_(x[0], x[1]); });
      const first = ss.getSheets().find(function (sh) { return WEDDING_SHEETS_.every(function (x) { return x[0] !== sh.getName(); }); });
      if (first) ss.deleteSheet(first);
      setConfig_('prop_ADMIN_KEY', Utilities.getUuid().replace(/-/g, '').slice(0, 12));
      setConfig_('site_url', appBase);
    });
    withSS_(platformSS_(), function () {
      cfg.firstDate = cfg.date;
      writeObj_('Tenants', TENANT_HEADERS, { slug: slug, orderId: o.orderId, plan: o.plan, created: now_(), sheetId: ss.getId(), folderId: folder.getId(), email: o.email, eventDate: cfg.date, status: 'live', config: JSON.stringify(cfg),
        domain: '', domainStatus: '', domainMode: '' });
    });
    updateOrder_(o, { slug: slug, status: 'live' });
    created = true;
  } else {
    const row = tenantRow_(slug), prev = parseJson_(row.config) || {};
    const locks = lockInfo_(slug);
    if (locks.passed) return { ok: false, error: 'WEDDING_PASSED' };
    const same = function (a, b) { return String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase(); };
    const namesChanged = ['groom', 'bride'].some(function (k) { return !same((prev[k] || {}).full, cfg[k].full) || !same((prev[k] || {}).short, cfg[k].short); });
    if (locks.names && namesChanged) return { ok: false, error: 'NAMES_LOCKED' };
    if (cfg.date !== prev.date && (cfg.date < locks.minDate || cfg.date > locks.maxDate)) return { ok: false, error: 'DATE_LIMIT', minDate: locks.minDate, maxDate: locks.maxDate };
    cfg.firstDate = locks.firstDate;
    withSS_(platformSS_(), function () { setFields_('Tenants', TENANT_HEADERS, row._row, { config: JSON.stringify(cfg), eventDate: cfg.date }); });
  }
  CacheService.getScriptCache().remove('t:' + slug);
  bindTenant_(slug);
  setConfig_('default_capacity', Math.ceil(cfg.totalPax / cfg.slots.length));
  if (story && !getConfig_().content_json) {
    setConfig_('content_json', JSON.stringify({ story: [{ when: { ms: 'Kisah kami', en: 'Our story' }, title: { ms: 'Kisah Kami', en: 'Our Story' }, text: { ms: story, en: story } }] }));
  }
  // Own-domain request (Majlis Pro, or Majlis + add-on) — you connect it, then activate it in the seller dashboard
  let tenant = findTenant_(slug);
  if (wantDomain && (wantDomain !== (tenant.domain || '') || !tenant.domainStatus)) {
    setTenantFields_(slug, { domain: wantDomain, domainStatus: 'requested', domainMode: b.domainMode === 'own' ? 'own' : 'buy' });
    const owner = PropertiesService.getScriptProperties().getProperty('OWNER_EMAIL') || Session.getEffectiveUser().getEmail();
    if (owner) sendEmail_(owner, 'Permintaan domain: ' + wantDomain + ' (' + slug + ')', emailShell_('Permintaan domain baharu',
      '<p><b>' + wantDomain + '</b> — ' + (b.domainMode === 'own' ? 'pasangan sudah memiliki domain' : 'perlu didaftarkan oleh MAJLISORA') + '<br>Majlis: ' + slug + ' · ' + o.email + '</p>', null), null, '');
    tenant = findTenant_(slug);
  }
  // Pass / reminder links use the nicest address this wedding has
  setConfig_('site_url', guestBase_(tenant, appBase));
  const adminKey = TPROPS_().getProperty('ADMIN_KEY');
  const links = weddingLinks_(appBase, slug, o.plan, tenant, o.siteBase);
  if (created) sendEmail_(o.email, T_(o, 'Majlis anda sudah siap! — ', 'Your wedding is live! — ') + COUPLE, emailLive_(o, links, adminKey), o, 'live');
  return { ok: true, slug: slug, adminKey: adminKey, links: links, created: created, domain: { name: tenant.domain || '', status: tenant.domainStatus || '' } };
}

// ---------------- Wedding links & domains ----------------
function subRoot_() { return String(PropertiesService.getScriptProperties().getProperty('SUBDOMAIN_ROOT') || '').toLowerCase().replace(/^\.+|\/.*$/g, ''); }
function slugify_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30); }
function cleanDomain_(d) {
  d = String(d || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
  return /^(?=.{4,63}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d) ? d : '';
}
function domainRights_(o) {
  const d = planDef_(o.plan).domains;
  return { path: true, sub: d.sub && !!subRoot_(), custom: d.custom || (d.customAddon && truthy_(o.domainAddon)), customAddon: d.customAddon && !truthy_(o.domainAddon) };
}

/** Is this link name free? (token = the buyer's own setup token, so re-checking their own name is fine) */
function checkSlug_(slug, token) {
  slug = slugify_(slug);
  if (slug.length < 3) return { ok: true, slug: slug, available: false, reason: 'SHORT' };
  if (RESERVED_SLUGS_.indexOf(slug) >= 0 || /^demo/.test(slug)) return { ok: true, slug: slug, available: false, reason: 'RESERVED' };
  const t = withSS_(platformSS_(), function () { return read_('Tenants', TENANT_HEADERS).find(function (r) { return String(r.slug) === slug; }); });
  if (t) {
    const mine = token && findOrder_(function (x) { return x.setupToken === token && String(x.slug) === slug; });
    return { ok: true, slug: slug, available: !!mine, reason: mine ? '' : 'TAKEN' };
  }
  return { ok: true, slug: slug, available: true };
}

/** Which wedding does this hostname belong to? (used by the Cloudflare edge worker) */
function resolveHost_(host) {
  host = String(host || '').toLowerCase().replace(/:\d+$/, '').replace(/^www\./, '');
  const root = subRoot_();
  const tenants = withSS_(platformSS_(), function () { return read_('Tenants', TENANT_HEADERS); });
  const custom = tenants.find(function (t) { return t.domainStatus === 'active' && String(t.domain) === host && t.status === 'live'; });
  if (custom) return { ok: true, slug: String(custom.slug), kind: 'custom' };
  if (root && host.length > root.length + 1 && host.slice(-(root.length + 1)) === '.' + root) {
    const label = host.slice(0, -(root.length + 1));
    const t = tenants.find(function (r) { return String(r.slug) === label && r.status === 'live'; });
    if (t && planDef_(t.plan).domains.sub) return { ok: true, slug: label, kind: 'sub' };
  }
  return { ok: false, error: 'NOT_FOUND' };
}

function setTenantFields_(slug, fields) {
  withSS_(platformSS_(), function () {
    const t = read_('Tenants', TENANT_HEADERS).find(function (r) { return String(r.slug) === slug; });
    setFields_('Tenants', TENANT_HEADERS, t._row, fields);
  });
  CacheService.getScriptCache().remove('t:' + slug);
}

/** Root address guests use for passes/reminders: own domain > subdomain > app folder */
function guestBase_(t, appBase) {
  if (t.domain && t.domainStatus === 'active') return 'https://' + t.domain + '/';
  const root = subRoot_();
  if (root && planDef_(t.plan).domains.sub) return 'https://' + t.slug + '.' + root + '/';
  return appBase;
}

function ownerDomain_(b) {
  const t = findTenant_(String(b.slug || ''));
  if (!t) return { ok: false, error: 'NOT_FOUND' };
  const domain = b.domain !== undefined ? cleanDomain_(b.domain) : t.domain;
  const status = b.status === 'active' ? 'active' : b.status === 'none' ? '' : 'requested';
  if (status && !domain) return { ok: false, error: 'INVALID_DOMAIN' };
  setTenantFields_(t.slug, { domain: status ? domain : '', domainStatus: status });
  const fresh = bindTenant_(t.slug);
  const o = findOrder_(function (x) { return String(x.slug) === fresh.slug; });
  if (o) setConfig_('site_url', guestBase_(fresh, o.siteBase + 'app/'));
  if (status === 'active' && o) {
    sendEmail_(o.email, T_(o, 'Domain anda sudah aktif: ', 'Your domain is live: ') + domain, emailShell_(T_(o, 'Domain anda sudah aktif!', 'Your domain is live!'),
      '<p>' + T_(o, 'Jemputan anda kini boleh dibuka di:', 'Your invitation now opens at:') + '</p>' + btn_('https://' + domain + '/', 'https://' + domain) +
      '<p style="font-size:13px;color:#6b645c">' + T_(o, 'Pautan lama masih berfungsi.', 'Your previous links still work.') + '</p>', o), o, 'domain');
  }
  return { ok: true, domain: status ? domain : '', status: status };
}

function weddingLinks_(appBase, slug, plan, t, siteBase) {
  const q = '?w=' + encodeURIComponent(slug);
  const P = planDef_(plan), f = P.flags;
  const root = subRoot_();
  const short = (siteBase || appBase.replace(/app\/$/, '')) + slug;            // GitHub Pages: 404.html routes it
  const sub = root && P.domains.sub ? 'https://' + slug + '.' + root + '/' : '';
  const custom = t && t.domain && t.domainStatus === 'active' ? 'https://' + t.domain + '/' : '';
  return {
    invite: custom || sub || short, short: short, sub: sub, custom: custom, app: appBase + 'index.html' + q,
    domainRequested: t && t.domainStatus === 'requested' ? t.domain : '',
    dashboard: appBase + 'dashboard.html' + q,
    album: f.album ? appBase + 'photos.html' + q : '', print: f.album ? appBase + 'print.html' + q : '',
    usher: f.usher ? appBase + 'kaunter.html' + q : '', screen: f.album ? appBase + 'slideshow.html' + q : '',
    concierge: f.seating ? appBase + 'concierge.html' + q : '', audio: f.music ? appBase + 'audio.html' + q : ''
  };
}

// ---------------- Email automation ----------------
function sendEmail_(to, subject, html, order, tag) {
  try {
    MailApp.sendEmail({ to: to, subject: subject, htmlBody: html, name: brand_() });
    if (order && tag) updateOrder_(order, { emailLog: (order.emailLog ? order.emailLog + ',' : '') + tag + '@' + today_() });
    return true;
  } catch (e) { Logger.log('email failed: ' + e); return false; }
}

// Emails follow the buyer's language (order.lang: 'ms' | 'en')
const T_ = function (o, ms, en) { return o && o.lang === 'en' ? en : ms; };

function emailShell_(title, body, o) {
  return '<div style="background:#f3efe7;padding:24px;font-family:Georgia,serif;color:#141210">' +
    '<div style="max-width:560px;margin:auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e6ddcd">' +
    '<div style="background:#0B0B0B;color:#fff;padding:20px 24px;font:600 18px Arial,sans-serif;letter-spacing:.32em">' + brand_().toUpperCase() +
    '<div style="font:italic 13px Georgia,serif;letter-spacing:0;color:#E6D8B8;margin-top:4px">' + T_(o, 'Majlis anda, tersusun indah.', 'Your majlis, beautifully in order.') + '</div></div>' +
    '<div style="padding:24px"><h2 style="margin:0 0 12px;font-weight:500;color:#141210">' + title + '</h2>' + body + '</div>' +
    '<div style="padding:14px 24px;background:#f7f3ec;font-size:12px;color:#6b645c">' + T_(o, 'Ada soalan? Balas emel ini atau WhatsApp kami.', 'Questions? Reply to this email or WhatsApp us.') + '</div></div></div>';
}
const btn_ = function (href, label) { return '<p><a href="' + href + '" style="display:inline-block;background:#141210;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif;border:1px solid #B89B5E">' + label + '</a></p>'; };
const setupUrl_ = function (o) { return String(o.siteBase || '') + 'setup.html?token=' + encodeURIComponent(o.setupToken); };

function emailPaid_(o) {
  return emailShell_(T_(o, 'Terima kasih, ', 'Thank you, ') + o.name + '!',
    '<p>' + T_(o, 'Pembayaran <b>RM' + o.amount + '</b> untuk pakej <b>' + planDef_(o.plan).name + '</b> telah diterima.',
      'Your payment of <b>RM' + o.amount + '</b> for the <b>' + planDef_(o.plan).name + '</b> plan has been received.') + '</p>' +
    '<p>' + T_(o, 'No. pesanan', 'Order no.') + ': <b>' + o.orderId + '</b><br>' + T_(o, 'Rujukan bayaran', 'Payment reference') + ': ' + (o.refno || '-') + '</p>' +
    '<p>' + T_(o, 'Langkah seterusnya — isi maklumat majlis (lebih kurang 10 minit). Jemputan anda siap serta-merta:', 'Next — fill in your wedding details (about 10 minutes). Your invitation goes live instantly:') + '</p>' +
    btn_(setupUrl_(o), T_(o, 'Mula Setup Majlis', 'Start Wedding Setup')) +
    '<p style="font-size:13px;color:#6b645c">' + T_(o, 'Tak perlu simpan emel ini — log masuk bila-bila masa di ', 'No need to keep this email — sign in anytime at ') + '<a href="' + String(o.siteBase || '') + 'account.html">' + String(o.siteBase || '').replace(/^https?:\/\//, '') + 'account</a> ' + T_(o, 'dengan emel ini.', 'with this email.') + '</p>', o);
}

function emailLive_(o, links, adminKey) {
  const row = function (label, url) { return url ? '<tr><td style="padding:6px 10px 6px 0;color:#6b645c">' + label + '</td><td><a href="' + url + '">' + url + '</a></td></tr>' : ''; };
  return emailShell_(T_(o, 'Majlis ' + COUPLE + ' sudah siap!', COUPLE + ' — your wedding is live!'),
    '<p>' + T_(o, 'Tahniah! Ini pautan anda:', 'Congratulations! Here are your links:') + '</p><table style="font-size:14px">' +
    row(T_(o, 'Jemputan (kongsi kepada tetamu)', 'Invitation (share with guests)'), links.invite) + row(T_(o, 'Dashboard anda', 'Your dashboard'), links.dashboard) +
    row(T_(o, 'Album & menu (QR meja)', 'Album & menu (table QR)'), links.album) + row(T_(o, 'Cetak QR meja', 'Print table QR'), links.print) +
    row(T_(o, 'Aplikasi Usher (urus majlis di lokasi)', 'Usher App (manage the majlis onsite)'), links.usher) + row(T_(o, 'Skrin dewan', 'Hall screen'), links.screen) +
    row(T_(o, 'Prestige Check-in (iPad: imbas QR → meja automatik)', 'Prestige Check-in (iPad: scan QR → automatic table)'), links.concierge) +
    row(T_(o, 'Konsol Audio (laptop di sistem bunyi — kawal dari iPad)', 'Audio Console (laptop at the sound system — control from an iPad)'), links.audio) + '</table>' +
    (links.domainRequested ? '<p>' + T_(o, 'Domain <b>' + links.domainRequested + '</b> sedang disediakan — kami akan emel anda sebaik ia aktif (biasanya 1–2 hari bekerja).',
      'Your domain <b>' + links.domainRequested + '</b> is being set up — we’ll email you as soon as it’s live (usually 1–2 working days).') + '</p>' : '') +
    '<p>' + T_(o, 'Kunci dashboard anda', 'Your dashboard key') + ': <b style="font-size:18px;letter-spacing:.1em">' + adminKey + '</b> (' + T_(o, 'rahsiakan', 'keep it private') + ')</p>' +
    '<p>' + T_(o, '<b>3 langkah mudah:</b><br>1. Buka dashboard → Links → kongsi jemputan melalui WhatsApp.<br>2. Pantau RSVP & slot masa.<br>3. Hari majlis: QR meja untuk album, Aplikasi Usher untuk urus majlis di lokasi.',
      '<b>3 easy steps:</b><br>1. Open the dashboard → Links → share the invitation on WhatsApp.<br>2. Track RSVPs & time slots.<br>3. On the day: table QR for the album, Usher App to manage the majlis onsite.') + '</p>' +
    btn_(links.invite, T_(o, 'Lihat Jemputan', 'View Invitation')) +
    '<p style="font-size:13px;color:#6b645c">' + T_(o, 'Log masuk bila-bila masa di ', 'Sign in anytime at ') + '<a href="' + String(o.siteBase || '') + 'account.html">' + String(o.siteBase || '').replace(/^https?:\/\//, '') + 'account</a> ' + T_(o, 'dengan emel ini — semua pautan & dashboard di satu tempat.', 'with this email — all links & your dashboard in one place.') + '</p>', o);
}

function emailOwnerSale_(o) {
  return emailShell_('Jualan baharu / New sale', '<p>' + o.name + ' (' + o.email + ', ' + o.phone + ')<br>' + planDef_(o.plan).name + ' · RM' + o.amount + '<br>' + o.orderId + ' · ' + (o.lang || 'ms') + '</p>', null);
}

/** Daily: nudge paid-but-not-set-up, tips 7 days before, thank-you after the wedding. */
function dailyEmails_() {
  const today = today_();
  const days = function (iso) { return Math.round((new Date(iso + 'T00:00:00+08:00') - new Date(today + 'T00:00:00+08:00')) / 864e5); };
  const orders = withSS_(platformSS_(), function () { return read_('Orders', ORDER_HEADERS); });
  orders.forEach(function (o) {
    const log = String(o.emailLog || '');
    if (o.status === 'paid' && log.indexOf('nudge') < 0 && o.paidAt && Date.now() - new Date(o.paidAt).getTime() > 864e5) {
      sendEmail_(o.email, T_(o, 'Peringatan: majlis anda belum di-setup', 'Reminder: your wedding isn’t set up yet'),
        emailShell_(T_(o, 'Hanya 10 minit lagi!', 'Just 10 more minutes!'), '<p>' + T_(o, 'Pembayaran anda telah diterima tetapi maklumat majlis belum diisi.', 'We received your payment, but your wedding details aren’t filled in yet.') + '</p>' +
          btn_(setupUrl_(o), T_(o, 'Sambung Setup', 'Continue Setup')), o), o, 'nudge');
    }
    if (o.status !== 'live' || !o.slug) return;
    const t = findTenant_(String(o.slug));
    if (!t || !t.config.date) return;
    const dd = days(t.config.date);
    if (dd === 7 && log.indexOf('tips7') < 0) {
      sendEmail_(o.email, T_(o, 'Seminggu lagi! Senarai semak hari majlis', 'One week to go! Your wedding-day checklist'), emailShell_(T_(o, '7 hari lagi!', '7 days to go!'),
        '<p>' + T_(o, '1. Cetak QR meja.<br>2. Daftar peranti Aplikasi Usher.<br>3. Tetapkan stok cenderahati.<br>4. Semak slot yang hampir penuh.',
          '1. Print the table QR cards.<br>2. Pair your Usher App devices.<br>3. Set your door-gift stock.<br>4. Check slots that are nearly full.') + '</p>', o), o, 'tips7');
    }
    if (dd === -1 && log.indexOf('after') < 0) {
      sendEmail_(o.email, T_(o, 'Selamat pengantin baru! Kenangan anda', 'Congratulations! Your memories'), emailShell_(T_(o, 'Selamat pengantin baru!', 'Congratulations, newlyweds!'),
        '<p>' + T_(o, 'Semua gambar & video tetamu tersimpan dalam folder Google Drive anda. Kami amat menghargai jika anda berkongsi testimoni ringkas dengan membalas emel ini.',
          'Every guest photo & video is saved in your Google Drive folder. We’d love a short testimonial — just reply to this email.') + '</p>', o), o, 'after');
    }
  });
}

// ---------------- Seller dashboard ----------------
function ownerData_() {
  return withSS_(platformSS_(), function () {
    const strip = function (o) { const c = Object.assign({}, o); delete c._row; return c; };
    return {
      ok: true, plans: PLANS_, subRoot: subRoot_(), gateway: gateway_(),
      orders: read_('Orders', ORDER_HEADERS).map(strip),
      tenants: read_('Tenants', TENANT_HEADERS).map(function (t) { const c = strip(t); delete c.config; delete c.sheetId; return c; })
    };
  });
}

function ownerMarkPaid_(b) {
  const o = findOrder_(function (x) { return x.orderId === b.orderId; });
  if (!o) return { ok: false, error: 'NOT_FOUND' };
  const done = markPaid_(o, clean_(b.ref, 60) || 'manual', 'manual');
  return { ok: true, already: !done };
}

function ownerResend_(b) {
  const o = findOrder_(function (x) { return x.orderId === b.orderId; });
  if (!o || ['paid', 'live'].indexOf(o.status) < 0) return { ok: false, error: 'NOT_PAID' };
  return { ok: sendEmail_(o.email, T_(o, 'Pautan setup majlis anda', 'Your wedding setup link'), emailPaid_(o), o, 'resend') };
}

function ownerTenantStatus_(b) {
  return withSS_(platformSS_(), function () {
    const t = read_('Tenants', TENANT_HEADERS).find(function (r) { return String(r.slug) === String(b.slug); });
    if (!t) return { ok: false, error: 'NOT_FOUND' };
    setFields_('Tenants', TENANT_HEADERS, t._row, { status: b.status === 'disabled' ? 'disabled' : 'live' });
    CacheService.getScriptCache().remove('t:' + t.slug);
    return { ok: true };
  });
}

function parseJson_(s) { try { return JSON.parse(s); } catch (e) { return null; } }
