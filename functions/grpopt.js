// Optima group bookings → groups (owner, Nov 28).
// MATCH: an Optima booking with a non-empty `group` belongs to a group of the same hotel when
//   (a) groups.optimaGroup equals bookings.group (normalised), or
//   (b) the group has no optimaGroup and its name equals bookings.group after normalising (no spaces/punctuation, lower case);
//   in both cases the dates must overlap. An automatic match (b) saves optimaGroup on the group (optimaGroupBy 'auto').
// ROOMING LINES: rooms per people-in-room (adults + children) REPLACE the guest lines ("Optima decides"); staff lines stay.
// ROOMS: guideRooms = every room number of the group's non-cancelled booking lines, roomPax = people per room, roomsSrc 'optima' +
//   roomsAt. When reception picked the rooms by hand (roomsSrc 'manual') nothing is overwritten — only optRooms {rooms, pax, at}
//   is kept up to date so the app can offer "update from Optima". onGroupRooms then marks the rooms on the housekeeping board.
// UNLINKED: Optima group names (current/future) that matched no group → optimaUnlinked/{hotelId} {items, at}.
// DEC 12 (owner: "Optima decides"): after the match, per hotel that has Optima group bookings:
//   LINK: an Optima group code that matched nothing is linked to the ONE unlinked app group of the hotel whose stay overlaps it
//     (≥ half of the shorter stay) and whose name contains / is contained in the code, or that has exactly the same dates;
//   DEDUPE: an unlinked app group that looks like a duplicate of a group Optima holds (same hotel, overlap ≥ half, and one name
//     inside the other, or same agent + same dates) is cancelled (status cancelled, dupOf, dupCancelBy 'optima') unless dupOk;
//   CREATE: an Optima group code still unmatched (current/future, ≥ 2 rooms) becomes a new group `opt_<hotel>_<hash>` (source
//     'optima', no agent/prices) — created once (create() by id), so cancelling it keeps it cancelled.
//   After a link/create the hotel is run once more so the rooming lines / rooms come in the same run.
module.exports = async function grpOptSync(db, { write = false, today, hotel, _again = false } = {}) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9֐-׿]/g, '');
  const day = today || new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10);
  const out = { groups: 0, matched: 0, autoLinked: 0, linesChanged: 0, roomsSet: 0, manualKept: 0, unlinked: 0, written: 0, dateLinked: 0, dupCancelled: 0, created: 0 };
  const again = new Set();
  const byHotel = {}, add = (d) => { const g = d.data() || {}; if (!['confirmed', 'option'].includes(g.status) || !g.hotel || !g.ci || (g.co || g.ci) < day) return; (byHotel[g.hotel] = byHotel[g.hotel] || []).push({ id: d.id, ref: d.ref, g }); };
  if (hotel) { (await db.collection('groups').where('hotel', '==', hotel).get()).forEach(add); byHotel[hotel] = byHotel[hotel] || []; }
  else (await db.collection('groups').where('status', 'in', ['confirmed', 'option']).get()).forEach(add);
  if (!hotel) for (const h of ['hezj3h4cj', 'h9xtmhzkm', 'hq4tapo0a', 'main']) byHotel[h] = byHotel[h] || [];
  const ov = (b, gci, gco) => b.ci < (gco > gci ? gco : gci + 'z') && (b.co || b.ci) > gci || b.ci === gci;
  const pprOf = (r) => Math.max(1, Math.min(12, (+r.adults || 0) + (+r.children || 0) || +r.people || 0)) || 2;
  for (const [hid, list] of Object.entries(byHotel)) {
    const bq = await db.collection('bookings').where('hotel', '==', hid).get(), bks = [];
    bq.forEach((d) => { const b = d.data() || {}; if (b.src === 'optima' && b.group && b.status !== 'cancelled' && !b.optMissing && b.ci) bks.push({ id: d.id, k: norm(b.group), b }); });
    const used = new Set(), matchedG = new Set();
    for (const { id: gid, ref, g } of list) {
      out.groups++;
      const key = norm(g.optimaGroup) || norm(g.name), gci = g.ci, gco = g.co && g.co > g.ci ? g.co : g.ci;
      if (!key) continue;
      const mine = bks.filter(({ k, b }) => k === key && ov(b, gci, gco));
      if (!mine.length) {
        // Dec 30 (7seas: a group's Optima code no longer has any booking for its stay, its old room numbers kept the group mark on
        // rooms now held by single guests): Optima decides — rooms that came from Optima are cleared; rooms reception picked by hand stay
        if (g.optimaGroup && g.roomsSrc === 'optima' && (g.guideRooms || (g.optRooms || {}).rooms)) {
          out.roomsGone = (out.roomsGone || 0) + 1;
          if (write) { await ref.update({ guideRooms: '', roomPax: {}, roomCat: {}, optRooms: { rooms: '', pax: {}, at: Date.now() }, roomsAt: Date.now(), optGoneAt: Date.now(), updatedAt: Date.now() }); out.written++; }
        }
        continue;
      }
      out.matched++; matchedG.add(gid); mine.forEach((m) => used.add(m.id));
      const up = {};
      if (!g.optimaGroup) { const c = {}; mine.forEach(({ b }) => { c[b.group] = (c[b.group] || 0) + 1; }); up.optimaGroup = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; up.optimaGroupBy = 'auto'; out.autoLinked++; }
      // rooming lines
      const cnt = {}, rm = {};
      for (const { b } of mine) for (const r of (b.rooms || [])) {
        if (r.stay === 'cancelled') continue;
        const p = pprOf(r); cnt[p] = (cnt[p] || 0) + 1;
        if (r.room) rm[r.room] = Math.max(rm[r.room] || 0, +r.people || p);
      }
      const old = Array.isArray(g.lines) ? g.lines : [], staff = old.filter((l) => (l.cat || 'guest') !== 'guest');
      for (const l of staff) { const p = +l.ppr || 2; if (cnt[p]) cnt[p] = Math.max(0, cnt[p] - (+l.rooms || 0)); }
      const sizes = Object.keys(cnt).map(Number).filter((p) => cnt[p] > 0).sort((a, b) => a - b);
      const oldGuest = old.filter((l) => (l.cat || 'guest') === 'guest');
      const sig = (L) => L.map((l) => (+l.ppr || 2) + 'x' + (+l.rooms || 0)).sort().join(',');
      if (sizes.length) {
        const guest = sizes.map((p) => { const o = oldGuest.find((l) => (+l.ppr || 2) === p) || {}; return { cat: 'guest', ...(o.type ? { type: o.type } : {}), ppr: p, rooms: cnt[p], price: +o.price || 0 }; });
        if (sig(guest) !== sig(oldGuest.filter((l) => +l.rooms))) {
          const lines = [...guest, ...staff];
          Object.assign(up, { lines, rooms: lines.reduce((a, l) => a + (+l.rooms || 0), 0), pax: lines.reduce((a, l) => a + (+l.rooms || 0) * (+l.ppr || 2), 0), optSync: { at: Date.now(), bookings: mine.length, rooms: guest.reduce((a, l) => a + l.rooms, 0) } });
          out.linesChanged++;
        }
      }
      // room numbers
      const roomsL = Object.keys(rm).sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
      if (roomsL.length) {
        const rs = roomsL.join(' '), o = g.optRooms || {};
        if (o.rooms !== rs || JSON.stringify(o.pax || {}) !== JSON.stringify(rm)) up.optRooms = { rooms: rs, pax: rm, at: Date.now() };
        if (g.roomsSrc === 'manual') out.manualKept++;
        else if ((g.guideRooms || '') !== rs || JSON.stringify(g.roomPax || {}) !== JSON.stringify(rm) || g.roomsSrc !== 'optima') {
          const rc = {}; for (const [r, c] of Object.entries(g.roomCat || {})) if (rm[r]) rc[r] = c;
          Object.assign(up, { guideRooms: rs, roomPax: rm, roomCat: rc, roomsSrc: 'optima', roomsAt: Date.now() });
          out.roomsSet++;
        }
      }
      if (!Object.keys(up).length) continue;
      if (write) { await ref.update({ ...up, updatedAt: Date.now() }); out.written++; }
    }
    // Optima groups that matched nothing (current / future only)
    const un = {};
    for (const { id, b } of bks) {
      if (used.has(id) || (b.co || b.ci) < day) continue;
      const u = un[b.group] = un[b.group] || { group: b.group, ci: b.ci, co: b.co || b.ci, bookings: 0, rooms: 0 };
      u.bookings++; u.rooms += (b.rooms || []).filter((r) => r.stay !== 'cancelled').length;
      if (b.ci < u.ci) u.ci = b.ci; if ((b.co || b.ci) > u.co) u.co = b.co || b.ci;
    }
    // DEC 12: link / dedupe / create (only for hotels that have Optima group bookings)
    if (bks.length) {
      const nts = (a, b) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 864e5));
      const ovH = (a1, a2, b1, b2) => { const s = a1 > b1 ? a1 : b1, e = a2 < b2 ? a2 : b2; return s < e && nts(s, e) * 2 >= Math.min(nts(a1, a2), nts(b1, b2)); };
      const nIn = (x, y) => { const a = norm(x), b = norm(y); return a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a)); };
      const gco = (g) => (g.co && g.co > g.ci ? g.co : g.ci);
      // LINK
      for (const u of Object.values(un)) {
        const C = list.filter(({ id, g }) => !matchedG.has(id) && !g.optimaGroup && ovH(g.ci, gco(g), u.ci, u.co) && (nIn(u.group, g.name) || (g.ci === u.ci && gco(g) === u.co)));
        if (C.length !== 1) continue;
        const { id, ref, g } = C[0]; matchedG.add(id); g.optimaGroup = u.group; u.done = true; out.dateLinked++; again.add(hid);
        if (write) await ref.update({ optimaGroup: u.group, optimaGroupBy: 'auto-dates', updatedAt: Date.now() });
      }
      // DEDUPE
      const held = list.filter(({ id }) => matchedG.has(id));
      for (const { id, ref, g } of list) {
        if (matchedG.has(id) || g.optimaGroup) continue;
        const m = held.find(({ id: mid, g: mg }) => mid !== id && !(g.dupOk || []).includes(mid) && !(mg.dupOk || []).includes(id) && ovH(g.ci, gco(g), mg.ci, gco(mg)) &&
          (nIn(g.name, mg.name) || nIn(g.name, mg.optimaGroup) || (!!g.agentId && g.agentId === mg.agentId && g.ci === mg.ci && gco(g) === gco(mg))));
        if (!m) continue;
        out.dupCancelled++;
        if (write) await ref.update({ status: 'cancelled', dupOf: m.id, dupCancelAt: Date.now(), dupCancelBy: 'optima', updatedAt: Date.now() });
      }
      // CREATE
      const BD = (v) => { const t = String(v || '').toUpperCase(); return /FB|FULL/.test(t) ? 'fb' : /HB|HALF/.test(t) ? 'hb' : /B\/?B|BREAKFAST/.test(t) ? 'bb' : /RO|ROOM ONLY/.test(t) ? 'ro' : ''; };
      for (const u of Object.values(un)) {
        if (u.done || u.rooms < 2 || u.co < day) continue;
        const bc = {}; bks.forEach(({ b }) => { if (b.group === u.group) (b.rooms || []).forEach((r) => { const x = BD(r.board || b.board); if (x) bc[x] = (bc[x] || 0) + 1; }); });
        const board = Object.entries(bc).sort((a, b) => b[1] - a[1])[0];
        const id = 'opt_' + hid + '_' + require('crypto').createHash('sha1').update(u.group + '|' + u.ci).digest('hex').slice(0, 12);
        const doc = { name: u.group, hotel: hid, ci: u.ci, co: u.co, status: 'confirmed', source: 'optima', optimaGroup: u.group, optimaGroupBy: 'auto-create',
          agentId: '', agentName: '', contact: '', origin: '', lines: [], rooms: 0, pax: 0, cur: 'ils', board: board ? board[0] : '', deposit: 0, comm: 0,
          notes: 'נפתחה אוטומטית מ-Optima', createdAt: Date.now(), createdBy: 'optima', createdByName: 'Optima', updatedAt: Date.now() };
        if (!write) { out.created++; u.done = true; continue; }
        try { await db.doc('groups/' + id).create(doc); out.created++; u.done = true; again.add(hid); } catch (e) { if (e.code !== 6 && !/already exists/i.test(e.message)) console.warn('grp create', e.message); }
      }
    }
    const items = Object.values(un).filter((u) => !u.done).sort((a, b) => (a.ci < b.ci ? -1 : 1)).slice(0, 200);
    out.unlinked += items.length;
    if (write) {
      const ur = db.doc('optimaUnlinked/' + hid), cur = (await ur.get()).data() || {};
      if (JSON.stringify(cur.items || []) !== JSON.stringify(items)) await ur.set({ hotel: hid, items, at: Date.now() });
    }
  }
  if (write && !_again) for (const h of again) { const o2 = await grpOptSync(db, { write, today: day, hotel: h, _again: true }); for (const k of ['linesChanged', 'roomsSet', 'written']) out[k] += o2[k]; }
  return out;
};
