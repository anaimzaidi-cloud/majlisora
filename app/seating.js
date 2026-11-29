// MAJLISORA seating engine (Majlis Prestige).
// The block between SEAT-ENGINE-START/END is copied verbatim into apps-script/Code.gs, so the iPad can show
// the table instantly (prediction) and the server makes the same decision (truth). Keep it plain ES5-style.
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
if (typeof window !== 'undefined') window.SeatEngine = SeatEngine;
