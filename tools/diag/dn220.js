// Read-only (Dec 30): 7EVEN dinner per group per night vs Optima 220. Hashes/counts only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const crypto = require('crypto'); const hs = (s) => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 6);
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1900)}`);
const isoAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const H = process.env.HID || 'hezj3h4cj';
(async () => {
  const fc = (await db.doc('optimaForecast/' + H).get()).data() || {};
  const rk = Object.keys(fc.rows || {}); const dnRow = rk.find((k) => /dinner/i.test(k)), bfRow = rk.find((k) => /breakfast/i.test(k));
  const days = Array.from({ length: 10 }, (_, i) => isoAdd(fc.start, i));
  note('file', fc.start + ' at ' + (fc.at && fc.at.toDate ? fc.at.toDate().toISOString() : fc.at) + ' rows ' + rk.join('|'));
  const bq = await db.collection('bookings').where('hotel', '==', H).get();
  const per = {}; days.forEach((d) => per[d] = {});
  let emptyB = 0, mixed = 0;
  bq.forEach((x) => { const b = x.data() || {}; if (b.status === 'cancelled' || b.optMissing || !b.ci) return;
    (b.rooms || []).forEach((l) => { const ci = l.ci || b.ci, co = l.co || b.co; const bd = String(l.board || '').toLowerCase(); if (!bd) emptyB++;
      days.forEach((d) => { if (ci <= d && d < co) { const k = (b.group ? 'g' + hs(b.group) : 'single') + ':' + (bd || '-'); per[d][k] = (per[d][k] || 0) + (+l.people || 0); } }); });
    if (String(b.board || '').includes('/')) mixed++; });
  note('lines', 'empty board lines ' + emptyB + ' · mixed bookings ' + mixed);
  days.forEach((d, i) => { const o = (fc.rows[dnRow] || [])[i], ob = (fc.rows[bfRow] || [])[i];
    const t = Object.entries(per[d]).filter(([k]) => /:(hb|fb)$/.test(k)).reduce((a, [, v]) => a + v, 0);
    note('dn ' + d, 'optima dn ' + o + ' bf ' + ob + ' · app hb/fb ' + t + ' · ' + Object.entries(per[d]).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + '=' + v).join(' ')); });
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
