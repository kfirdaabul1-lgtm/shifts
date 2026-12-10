// Read-only: finds leftovers of test data (ids starting with ztest, or name 'ztest'). Prints ids/counts only.
const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
(async () => {
  const colls = ['employees', 'roles', 'pushTokens', 'joinCodes', 'avail', 'mgr', 'schedule', 'usernames', 'leads', 'quotes', 'tasks', 'waChats', 'candidates'];
  for (const c of colls) {
    const s = await db.collection(c).get(); const ids = [];
    s.forEach((d) => { const x = d.data() || {}; if (/^ztest/i.test(d.id) || x.name === 'ztest' || x.name === 'ztest2' || /ztest/i.test(String(x.hotel || ''))) ids.push(d.id); });
    console.log(`${c}: ${ids.length}${ids.length ? ' → ' + ids.join(', ') : ''}`);
  }
  const sch = await db.collection('schedule').where(admin.firestore.FieldPath.documentId(), '>=', '2030').get();
  console.log('schedule 2030*: ' + sch.size);
  let au = []; let tok; do { const r = await admin.auth().listUsers(1000, tok); r.users.forEach((u) => { if (/^ztest/i.test(u.uid)) au.push(u.uid); }); tok = r.pageToken; } while (tok);
  console.log('auth users ztest*: ' + au.length + (au.length ? ' → ' + au.join(', ') : ''));
  const sent = await db.collection('pushOnce').get(); let n = 0; sent.forEach((d) => { if (/ztest/i.test(d.id)) n++; }); console.log('pushOnce ztest: ' + n);
})().then(() => process.exit(0), (e) => { console.log('ERROR ' + String(e.message || e).slice(0, 200)); process.exit(1); });
