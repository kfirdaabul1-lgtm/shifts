// Run the group rooming sync from Optima (Nov 28). WRITE=1 writes, otherwise dry. Counts only (public logs).
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
require('./grpopt.js')(admin.firestore(), { write: process.env.WRITE === '1' })
  .then((o) => console.log('::notice title=Group rooms from Optima (' + (process.env.WRITE === '1' ? 'write' : 'dry') + ')::' + JSON.stringify(o)))
  .catch((e) => { console.log('::error title=grpopt::' + e.message); process.exit(1); });
