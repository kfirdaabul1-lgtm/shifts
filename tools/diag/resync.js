// Queue the one-off hk resync job and wait for it (Dec 28). Prints counts only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
(async () => { const ref = await db.collection('optimaJobs').add({ kind: process.env.KIND || 'hkresync', at: Date.now() });
  for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 5000)); const d = (await ref.get()).data() || {}; if (d.done) { console.log('::notice title=resync::' + JSON.stringify(d.out)); return; } }
  console.log('::warning title=resync::no answer'); })().catch((e) => { console.log('::error title=resync::' + e.message); process.exit(1); });
