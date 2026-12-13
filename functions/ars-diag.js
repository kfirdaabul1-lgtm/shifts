// temp diag (Dec 13): hotel of Arsona requests vs the hotel their reservation is in. Hotel names/ids/counts only.
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1800)}`);
(async () => {
  const hs = {}; (await db.collection('hotels').get()).forEach((d) => hs[d.id] = d.data().name);
  const since = Date.now() - 4 * 864e5, rq = await db.collection('guestReqs').where('at', '>=', since).get();
  const bks = await db.collection('bookings').get(), byNum = {};
  bks.forEach((d) => { const b = d.data(); [b.conf, b.voucher].filter(Boolean).forEach((n) => { (byNum[String(n).toUpperCase()] = byNum[String(n).toUpperCase()] || new Set()).add(b.hotel); }); });
  let n = 0, wrong = 0;
  for (const d of rq.docs) { const r = d.data(); n++;
    const nums = (String(r.summary || '') + ' ' + String(r.raw || '') + ' ' + (r.conf || '')).toUpperCase().match(/\b[A-Z0-9-]{6,}\b/g) || [];
    const hits = new Set(); nums.forEach((x) => (byNum[x] || []).forEach((h) => hits.add(h)));
    const sum = String(r.summary || '');
    const mention = /hostel|180/i.test(sum) ? 'hostel' : /gutman/i.test(sum) ? 'gutman' : /seas/i.test(sum) ? 'seas' : /7even|seven|sola/i.test(sum) ? '7even' : '-';
    const bad = hits.size && !hits.has(r.hotel); if (bad) wrong++;
    note('req ' + d.id.slice(-6), `hotel=${hs[r.hotel] || r.hotel || '-'} hotelTxt="${String(r.hotelTxt || '').slice(0, 60)}" src=${r.src || ''} mentions=${mention} bookingHotel=${[...hits].map((h) => hs[h] || h).join('/') || 'none'}${bad ? ' WRONG' : ''}`);
  }
  note('summary', `${n} requests in 4 days, ${wrong} where the booking is in another hotel`);
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
