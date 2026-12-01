// One-off: housekeeping worker view data for one worker (room numbers + marks only).
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 3000)}`);
(async () => {
  const es = await db.collection('employees').get(); const hit = [];
  es.forEach((d) => { const e = d.data() || {}; if (/^מל|מלו|malu|malo|molu|moloko|mulu/i.test(String(e.name || '').trim())) hit.push({ uid: d.id, name: e.name, hotel: e.hotel, depts: e.depts, active: e.active }); });
  note('Workers', JSON.stringify(hit));
  for (const w of hit) { const dd = (await db.doc('hkday/' + w.hotel).get()).data() || {}; const day = dd.date;
    const D = (await db.doc('hk/' + w.hotel + '__' + day).get()).data() || {}; const rooms = Object.keys(D.asg || {}).filter((r) => D.asg[r] === w.uid);
    const F = ['pri','vip','bk','grp','pax','twin','cot','trt','trtDone','wine','bal','dnd','note','start','done','occ'];
    note('Rooms ' + w.uid.slice(0,4) + ' ' + day, JSON.stringify(rooms.map((r) => { const o = { r, c: (D.clean || {})[r] || '' }; F.forEach((k) => { const v = (D[k] || {})[r]; if (v) o[k] = k === 'note' ? String(v).slice(0, 60) : v; }); return o; })));
    const tot = {}; Object.values(D.asg || {}).forEach((u) => tot[u] = (tot[u] || 0) + 1); note('Assigned per worker count', JSON.stringify(Object.values(tot))); }
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
