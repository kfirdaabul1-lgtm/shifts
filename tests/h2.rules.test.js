// Rules test on the LOCAL Firestore emulator only (project demo-*: never touches the real Firebase, no functions, no pushes).
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const fs = require('fs');
const { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs } = require('firebase/firestore');
let pass = 0, fail = 0;
async function t(name, p) { try { await p; pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' · ' + String(e.message || e).slice(0, 160)); } }
(async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-rules', firestore: { rules: fs.readFileSync(__dirname + '/../firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
  const A = 'hA', B = 'hB';
  await env.withSecurityRulesDisabled(async (c) => {
    const d = c.firestore();
    await setDoc(doc(d, 'orgcfg/main'), { ownerEmail: 'owner@example.com' });
    await setDoc(doc(d, 'roles/mgrB'), { apps: { shifts: true }, hotels: [B] });
    await setDoc(doc(d, 'roles/hrA'), { apps: { hr: true }, hotels: [A] });
    await setDoc(doc(d, 'employees/e1'), { name: 'e1', hotel: A, hotels2: [B], depts: ['reception'] });
    await setDoc(doc(d, 'employees/e2'), { name: 'e2', hotel: A, depts: ['reception'] });
    for (const u of ['e1', 'e2']) { await setDoc(doc(d, 'avail/' + u), { hotel: A, slots: {}, note: '' }); await setDoc(doc(d, 'mgr/' + u), { hotel: A, rate: 1 }); }
    await setDoc(doc(d, 'schedule/2030-01-06_' + B), { assign: {}, published: false, hotel: B });
  });
  const M = env.authenticatedContext('mgrB').firestore(), H = env.authenticatedContext('hrA').firestore();
  const E1 = env.authenticatedContext('e1').firestore(), E2 = env.authenticatedContext('e2').firestore();
  await t('B manager lists secondary employees', assertSucceeds(getDocs(query(collection(M, 'employees'), where('hotels2', 'array-contains-any', [B])))));
  await t('B manager gets E1', assertSucceeds(getDoc(doc(M, 'employees/e1'))));
  await t('B manager refused E2', assertFails(getDoc(doc(M, 'employees/e2'))));
  await t('B manager reads E1 availability', assertSucceeds(getDoc(doc(M, 'avail/e1'))));
  await t('B manager refused E2 availability', assertFails(getDoc(doc(M, 'avail/e2'))));
  await t('B manager reads E1 pay', assertSucceeds(getDoc(doc(M, 'mgr/e1'))));
  await t('B manager refused E2 pay', assertFails(getDoc(doc(M, 'mgr/e2'))));
  await t('B manager writes E1 availability', assertSucceeds(updateDoc(doc(M, 'avail/e1'), { note: 'x' })));
  await t('B manager cannot move E1 availability hotel', assertFails(updateDoc(doc(M, 'avail/e1'), { hotel: B })));
  await t('E1 reads hotel B schedule', assertSucceeds(getDoc(doc(E1, 'schedule/2030-01-06_' + B))));
  await t('E2 refused hotel B schedule', assertFails(getDoc(doc(E2, 'schedule/2030-01-06_' + B))));
  await t('E1 cannot set own hotels2', assertFails(updateDoc(doc(E1, 'employees/e1'), { hotels2: [B, 'hC'] })));
  await t('hr of A cannot add a hotel outside scope', assertFails(updateDoc(doc(H, 'employees/e2'), { hotels2: [B] })));
  await t('hr of A edits name with hotels2 unchanged', assertSucceeds(updateDoc(doc(H, 'employees/e1'), { name: 'e1b' })));
  await env.cleanup();
  console.log(`::notice title=Rules test (emulator)::${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('ERROR ' + String(e.message || e).slice(0, 300)); process.exit(1); });
