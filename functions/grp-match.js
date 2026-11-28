// Run the Optima → groups sync (Nov 28). WRITE=1 writes, otherwise dry. Counts only (public logs) + the owner's test group.
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
(async () => {
  const W = process.env.WRITE === '1';
  // test group (owner): group codes of 7EVEN Optima bookings overlapping 26.11–2.12 (codes only, no guest data)
  const H = 'hezj3h4cj', bq = await db.collection('bookings').where('hotel', '==', H).get(), codes = {};
  bq.forEach((d) => { const b = d.data() || {}; if (b.src === 'optima' && b.group && b.ci < '2026-12-02' && (b.co || b.ci) > '2026-11-26') { const c = codes[b.group] = codes[b.group] || { n: 0, rooms: 0, withNo: 0 }; c.n++; (b.rooms || []).forEach((r) => { if (r.stay !== 'cancelled') { c.rooms++; if (r.room) c.withNo++; } }); } });
  console.log('::notice title=7EVEN Optima group codes 26.11–2.12::' + JSON.stringify(codes));
  const o = await require('./grpopt.js')(db, { write: W });
  console.log('::notice title=Optima → groups (' + (W ? 'write' : 'dry') + ')::' + JSON.stringify(o));
  const gq = await db.collection('groups').where('hotel', '==', H).get();
  gq.forEach((d) => { const g = d.data() || {}; if (/tm\s*vl/i.test(g.name || '')) console.log('::notice title=Group ' + d.id + '::' + JSON.stringify({ name: g.name, ci: g.ci, co: g.co, status: g.status, optimaGroup: g.optimaGroup || '', roomsSrc: g.roomsSrc || '', rooms: (g.guideRooms || '').split(' ').filter(Boolean).length, guideRooms: g.guideRooms || '', optRooms: (g.optRooms || {}).rooms || '' })); });
  const hd = (await db.doc('hkday/' + H).get()).data() || {}, hk = (await db.doc('hk/' + H + '__' + (hd.date || '')).get()).data() || {};
  console.log('::notice title=7EVEN hk board ' + (hd.date || '') + '::grp rooms: ' + Object.keys(hk.grp || {}).sort().join(' '));
})().catch((e) => { console.log('::error title=grpopt::' + e.message); process.exit(1); });
