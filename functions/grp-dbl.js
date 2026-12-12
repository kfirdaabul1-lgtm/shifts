// Read-only (Dec 12): which app groups overlap Optima group bookings at a hotel on a day. Ids/counts/hashes only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const crypto = require('crypto'); const hs = (s) => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 6);
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1800)}`);
const gN = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const H = process.env.HID || 'hezj3h4cj', D = process.env.DAY || '2026-12-13';
(async () => {
  const bq = await db.collection('bookings').where('hotel', '==', H).get(), codes = {};
  bq.forEach((x) => { const b = x.data() || {}; if (b.src !== 'optima' || !b.group || b.status === 'cancelled') return;
    const n = (b.rooms || []).filter((l) => (l.ci || b.ci) <= D && D < (l.co || b.co)).length; if (!n) return;
    const k = hs(gN(b.group)); codes[k] = codes[k] || { lines: 0, ci: b.ci, co: b.co }; codes[k].lines += n; });
  note('optima group codes on ' + D, JSON.stringify(codes));
  const gq = await db.collection('groups').where('hotel', '==', H).get();
  gq.forEach((x) => { const g = x.data() || {}; if (!g.ci || !(g.ci <= D && D < (g.co || g.ci))) return;
    note('group ' + x.id, JSON.stringify({ status: g.status, ci: g.ci, co: g.co, rooms: g.rooms, pax: g.pax, segs: (g.segs || []).length,
      optimaGroup: g.optimaGroup ? hs(gN(g.optimaGroup)) : '', by: g.optimaGroupBy ? (g.optimaGroupBy === 'auto' ? 'auto' : 'person') : '',
      name: hs(gN(g.name)), roomsSrc: g.roomsSrc || '', optRooms: (g.optRooms && g.optRooms.rooms || []).length, optSync: g.optSync || null, src: g.source || '' })); });
})().catch((e) => { console.log('::error title=x::' + e.message); process.exit(1); });
