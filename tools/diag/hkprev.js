// Read-only (Dec 28): Seven Seas tomorrow's hk board marks vs bookings. Counts + room numbers only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1900)}`);
const isoAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
(async () => {
  const hid = 'hq4tapo0a', today = new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10), day = isoAdd(today, 1);
  const st = (await db.doc('optimaState/sevenseas').get()).data() || {}, full = +st.fullAt || 0;
  const D = (await db.doc('hk/' + hid + '__' + day).get()).data() || {};
  const bq = await db.collection('bookings').where('hotel', '==', hid).get(), B = {};
  bq.forEach((d) => { B[d.id] = d.data() || {}; });
  const miss = (b) => b.src === 'optima' && b.status !== 'cancelled' && full && (full - (+b.optSeenAt || 0) > 3 * 36e5);
  const occ = D.occ || {}, src = D.bkSrc || {}, out = { resRooms: [], coRooms: [] };
  const bad = { fromMissing: [], fromCancelled: [], noSource: [] };
  for (const [r, v] of Object.entries(occ)) { const L = String(v).split(','); if (!L.includes('res') && !L.includes('co')) continue;
    const by = String(((D.occBy || {})[r]) || ''), conf = (by.match(/הזמנה\s+(\S+)/) || [])[1], bid = conf ? hid + '__' + conf : src[r], b = bid && B[bid];
    if (!b) bad.noSource.push(r + '(' + (by ? by.slice(0, 12) : '-') + ')'); else if (b.status === 'cancelled') bad.fromCancelled.push(r); else if (miss(b)) bad.fromMissing.push(r); }
  // what live, seen bookings say about tomorrow
  const want = { res: new Set(), co: new Set() };
  for (const b of Object.values(B)) { if (b.status === 'cancelled' || miss(b)) continue;
    for (const l of b.rooms || []) { if (!l.room || l.stay === 'cancelled') continue; const ci = l.ci || b.ci, co = l.co || b.co;
      if (ci === day && !['in', 'out'].includes(l.stay || b.stay)) want.res.add(l.room); if (co === day) want.co.add(l.room); } }
  const has = (r, k) => String(occ[r] || '').split(',').includes(k);
  const lackRes = [...want.res].filter((r) => !has(r, 'res')), lackCo = [...want.co].filter((r) => !has(r, 'co'));
  const extraRes = Object.keys(occ).filter((r) => has(r, 'res') && !want.res.has(r)), extraCo = Object.keys(occ).filter((r) => has(r, 'co') && !want.co.has(r));
  note('day', day + ' · board doc exists ' + !!Object.keys(D).length + ' · fullAt ' + (full ? new Date(full).toISOString() : '-'));
  note('wrong RES/CO by source', JSON.stringify({ missing: bad.fromMissing.length, cancelled: bad.fromCancelled.length, noSource: bad.noSource.length }) + ' ' + JSON.stringify(bad));
  note('RES', JSON.stringify({ should: want.res.size, lacking: lackRes, extra: extraRes }));
  note('C/O', JSON.stringify({ should: want.co.size, lacking: lackCo, extra: extraCo }));
  const fl = {}; for (const k of ['bk', 'grp', 'pax', 'vip', 'twin', 'cot']) fl[k] = Object.keys(D[k] || {}).length; note('flags', JSON.stringify(fl) + ' bkSrc ' + Object.keys(src).length);
  let fromMiss = 0; for (const [r, bid] of Object.entries(src)) if (B[bid] && miss(B[bid])) fromMiss++; note('flag rooms whose source booking is missing', fromMiss);
})().catch((e) => { console.log('::error title=hk::' + e.message); process.exit(1); });
