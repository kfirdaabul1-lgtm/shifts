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
module.exports = async function grpOptSync(db, { write = false, today, hotel } = {}) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9֐-׿]/g, '');
  const day = today || new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10);
  const out = { groups: 0, matched: 0, autoLinked: 0, linesChanged: 0, roomsSet: 0, manualKept: 0, unlinked: 0, written: 0 };
  const byHotel = {}, add = (d) => { const g = d.data() || {}; if (!['confirmed', 'option'].includes(g.status) || !g.hotel || !g.ci || (g.co || g.ci) < day) return; (byHotel[g.hotel] = byHotel[g.hotel] || []).push({ id: d.id, ref: d.ref, g }); };
  if (hotel) { (await db.collection('groups').where('hotel', '==', hotel).get()).forEach(add); byHotel[hotel] = byHotel[hotel] || []; }
  else (await db.collection('groups').where('status', 'in', ['confirmed', 'option']).get()).forEach(add);
  if (!hotel) for (const h of ['hezj3h4cj', 'h9xtmhzkm', 'hq4tapo0a', 'main']) byHotel[h] = byHotel[h] || [];
  const ov = (b, gci, gco) => b.ci < (gco > gci ? gco : gci + 'z') && (b.co || b.ci) > gci || b.ci === gci;
  const pprOf = (r) => Math.max(1, Math.min(12, (+r.adults || 0) + (+r.children || 0) || +r.people || 0)) || 2;
  for (const [hid, list] of Object.entries(byHotel)) {
    const bq = await db.collection('bookings').where('hotel', '==', hid).get(), bks = [];
    bq.forEach((d) => { const b = d.data() || {}; if (b.src === 'optima' && b.group && b.status !== 'cancelled' && b.ci) bks.push({ id: d.id, k: norm(b.group), b }); });
    const used = new Set();
    for (const { ref, g } of list) {
      out.groups++;
      const key = norm(g.optimaGroup) || norm(g.name), gci = g.ci, gco = g.co && g.co > g.ci ? g.co : g.ci;
      if (!key) continue;
      const mine = bks.filter(({ k, b }) => k === key && ov(b, gci, gco));
      if (!mine.length) continue;
      out.matched++; mine.forEach((m) => used.add(m.id));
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
    const items = Object.values(un).sort((a, b) => (a.ci < b.ci ? -1 : 1)).slice(0, 200);
    out.unlinked += items.length;
    if (write) {
      const ur = db.doc('optimaUnlinked/' + hid), cur = (await ur.get()).data() || {};
      if (JSON.stringify(cur.items || []) !== JSON.stringify(items)) await ur.set({ hotel: hid, items, at: Date.now() });
    }
  }
  return out;
};
