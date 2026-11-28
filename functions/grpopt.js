// Group rooming lines from Optima (Nov 28, owner): for every confirmed/option group still ahead, the Optima GROUP bookings of the
// same hotel whose group name matches and whose dates overlap the group are counted per people-in-room (adults + children; babies
// sleep in a cot) and REPLACE the group's guest lines ("Optima decides"). Staff lines (il/fo) stay as typed and their rooms are taken
// out of the Optima count of the same size. Prices: an existing guest line of the same size keeps its price; a new size starts at 0
// (in price-list mode the app prices it from the list). Only room counts and people per room are taken — nothing else.
module.exports = async function grpOptSync(db, { write = false, today } = {}) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9֐-׿]/g, '');
  const day = today || new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10);
  const out = { groups: 0, matched: 0, changed: 0, same: 0, noRooms: 0, written: 0 };
  const gq = await db.collection('groups').where('status', 'in', ['confirmed', 'option']).get();
  const byHotel = {};
  gq.forEach((d) => { const g = d.data() || {}; if (!g.hotel || !g.ci || (g.co || g.ci) < day || !norm(g.name)) return; (byHotel[g.hotel] = byHotel[g.hotel] || []).push({ id: d.id, ref: d.ref, g }); });
  for (const [hid, list] of Object.entries(byHotel)) {
    const bq = await db.collection('bookings').where('hotel', '==', hid).get(), bks = [];
    bq.forEach((d) => { const b = d.data() || {}; if (b.src === 'optima' && b.group && b.status !== 'cancelled' && b.ci) bks.push({ k: norm(b.group), b }); });
    for (const { ref, g } of list) {
      out.groups++;
      const n = norm(g.name), gci = g.ci, gco = g.co && g.co > g.ci ? g.co : g.ci;
      const mine = bks.filter(({ k, b }) => k && (k === n || k.includes(n) || n.includes(k)) && b.ci < (gco === gci ? gci + 'z' : gco) && (b.co || b.ci) > gci);
      if (!mine.length) continue; out.matched++;
      const cnt = {};
      for (const { b } of mine) for (const r of (b.rooms || [])) {
        if (r.stay === 'cancelled') continue;
        const ppr = Math.max(1, Math.min(12, (+r.adults || 0) + (+r.children || 0) || +r.people || 0)) || 2;
        cnt[ppr] = (cnt[ppr] || 0) + 1;
      }
      const old = Array.isArray(g.lines) ? g.lines : [], staff = old.filter((l) => (l.cat || 'guest') !== 'guest');
      for (const l of staff) { const p = +l.ppr || 2; if (cnt[p]) cnt[p] = Math.max(0, cnt[p] - (+l.rooms || 0)); }
      const sizes = Object.keys(cnt).map(Number).filter((p) => cnt[p] > 0).sort((a, b) => a - b);
      if (!sizes.length) { out.noRooms++; continue; }
      const oldGuest = old.filter((l) => (l.cat || 'guest') === 'guest');
      const guest = sizes.map((p) => { const o = oldGuest.find((l) => (+l.ppr || 2) === p) || {}; return { cat: 'guest', ...(o.type ? { type: o.type } : {}), ppr: p, rooms: cnt[p], price: +o.price || 0 }; });
      const sig = (L) => L.map((l) => (+l.ppr || 2) + 'x' + (+l.rooms || 0)).sort().join(',');
      if (sig(guest) === sig(oldGuest.filter((l) => +l.rooms))) { out.same++; continue; }
      out.changed++;
      if (!write) continue;
      const lines = [...guest, ...staff], rooms = lines.reduce((a, l) => a + (+l.rooms || 0), 0), pax = lines.reduce((a, l) => a + (+l.rooms || 0) * (+l.ppr || 2), 0);
      await ref.update({ lines, rooms, pax, optSync: { at: Date.now(), bookings: mine.length, rooms: guest.reduce((a, l) => a + l.rooms, 0) }, updatedAt: Date.now() });
      out.written++;
    }
  }
  return out;
};
