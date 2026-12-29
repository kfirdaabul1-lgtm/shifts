// one-off: send a test push to one employee (matched by sha256 of the name without spaces); prints counts/codes only
const admin = require('firebase-admin'); const crypto = require('crypto');
admin.initializeApp(); const db = admin.firestore();
const H = process.env.HASH; const n = (s) => String(s || '').replace(/\s+/g, '');
const h = (s) => crypto.createHash('sha256').update(n(s)).digest('hex');
(async () => {
  const es = await db.collection('employees').get();
  const m = es.docs.filter((d) => h(d.data().name) === H);
  console.log('::notice::employees ' + es.size + ' matched ' + m.length);
  for (const d of m) {
    const e = d.data();
    const t = await db.doc('pushTokens/' + d.id).get();
    const tok = t.exists ? (t.data().tokens || {}) : {};
    const ks = Object.keys(tok);
    console.log('::notice::hotel ' + e.hotel + ' active ' + (e.active !== false) + ' tokens ' + ks.length + ' ' + ks.map((k) => (tok[k].ios ? 'ios' : 'other') + '@' + String(tok[k].at || '').slice(0, 10)).join(' '));
    if (!ks.length) continue;
    const res = await admin.messaging().sendEachForMulticast({ tokens: ks,
      data: { title: 'בדיקת התראות', body: 'זו הודעת בדיקה מהמערכת. אם קיבלת אותה, ההתראות עובדות ✓', url: 'https://app.sevencollection.co.il/#mine', tag: 'test' },
      webpush: { headers: { Urgency: 'high', TTL: '86400' }, notification: { title: 'בדיקת התראות', body: 'זו הודעת בדיקה מהמערכת. אם קיבלת אותה, ההתראות עובדות ✓', icon: 'https://app.sevencollection.co.il/icon-192.png', dir: 'rtl', lang: 'he' }, fcmOptions: { link: 'https://app.sevencollection.co.il/#mine' } } });
    res.responses.forEach((r, j) => console.log('::notice::token ' + (j + 1) + ' ' + (r.success ? 'sent ok' : 'error ' + (r.error && r.error.code))));
    const dead = []; res.responses.forEach((r, j) => { const c = r.error && r.error.code; if (c === 'messaging/registration-token-not-registered' || c === 'messaging/invalid-registration-token') dead.push(ks[j]); });
    for (const k of dead) await t.ref.update({ ['tokens.' + k]: admin.firestore.FieldValue.delete() });
    if (dead.length) console.log('::notice::removed dead ' + dead.length);
  }
})().catch((e) => { console.log('::notice::err ' + e.message); process.exit(1); });
