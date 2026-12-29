const admin = require('firebase-admin'); const crypto = require('crypto');
admin.initializeApp(); const db = admin.firestore();
const hs = (s) => crypto.createHash('sha256').update(String(s || '').trim().toLowerCase()).digest('hex');
const H = process.env.HASH.split(',');
(async () => {
  const es = await db.collection('employees').get(); const E = {}; es.docs.forEach((d) => E[d.id] = d.data());
  const hn = {}; (await db.collection('hotels').get()).docs.forEach((d) => hn[d.id] = d.data().name);
  const m = es.docs.filter((d) => H.includes(hs(String(d.data().name || '').split(/\s+/)[0])));
  console.log('::notice::matched ' + m.length);
  for (const d of m) {
    const e = d.data(); const r = await db.doc('roles/' + d.id).get(); const R = r.exists ? r.data() : {};
    console.log('::notice::home ' + (hn[e.hotel] || e.hotel) + ' depts ' + (e.depts || []).join('/') + ' mgmt ' + (e.mgmt || '') + ' apps ' + Object.keys(R.apps || {}).filter((k) => R.apps[k]).join(',') + ' hotels ' + (R.hotels || []).map((h) => hn[h] || h).join('/') + ' roleDepts ' + (R.depts || []).join('/') + ' extraHotels ' + (R.extraHotels || []).map((h) => hn[h] || h).join('/') + ' job ' + (R.jobName || ''));
  }
  const rec = es.docs.filter((d) => (d.data().depts || []).includes('reception') && d.data().active !== false);
  const by = {}; rec.forEach((d) => { const e = d.data(); const k = (hn[e.hotel] || e.hotel) + ' h2:' + (e.hotels2 || []).map((h) => hn[h] || h).join('/'); by[k] = (by[k] || 0) + 1; });
  Object.entries(by).forEach(([k, v]) => console.log('::notice::reception ' + k + ' = ' + v));
})().catch((e) => { console.log('::notice::err ' + e.message); process.exit(1); });
