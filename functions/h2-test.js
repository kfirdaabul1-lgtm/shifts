// Live test of secondary hotels (Dec 10): temporary users/docs ztest_* (removed at the end). Prints PASS/FAIL only.
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore(), P = 'hotel-shifts', KEY = 'AIzaSyAvI0CfZXIiiNql51SYTdGJT7XdPbWUOaA';
const BASE = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents`;
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' · ' + extra : '')); };
async function tok(uid) {
  const ct = await admin.auth().createCustomToken(uid);
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=${KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: ct, returnSecureToken: true }) });
  const j = await r.json(); if (!j.idToken) throw new Error('sign-in failed ' + r.status); return j.idToken;
}
const val = (v) => Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : typeof v === 'number' ? { integerValue: String(v) } : typeof v === 'object' ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } } : { stringValue: String(v) };
async function query(t, coll, filters) {
  const f = filters.map(([field, op, v]) => ({ fieldFilter: { field: { fieldPath: field }, op, value: val(v) } }));
  const where = !f.length ? undefined : f.length === 1 ? f[0] : { compositeFilter: { op: 'AND', filters: f } };
  const r = await fetch(`${BASE}:runQuery`, { method: 'POST', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: coll }], ...(where ? { where } : {}), limit: 50 } }) });
  if (!r.ok) return -1; const j = await r.json(); return j.filter((x) => x.document).length;
}
async function get(t, path) { const r = await fetch(`${BASE}/${path}`, { headers: { authorization: 'Bearer ' + t } }); return r.status; }
async function patch(t, path, fields) {
  const fl = {}; for (const [k, v] of Object.entries(fields)) fl[k] = val(v);
  const mask = Object.keys(fields).map((k) => 'updateMask.fieldPaths=' + k).join('&');
  const r = await fetch(`${BASE}/${path}?${mask}`, { method: 'PATCH', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ fields: fl }) });
  return r.status;
}
const A = 'ztestA', B = 'ztestB', U = { M: 'ztest_mgrB', E1: 'ztest_e1', E2: 'ztest_e2', H: 'ztest_hrA' };
(async () => {
  try {
    await db.doc('roles/' + U.M).set({ apps: { shifts: true }, hotels: [B], name: 'ztest' });
    await db.doc('roles/' + U.H).set({ apps: { hr: true }, hotels: [A], name: 'ztest' });
    await db.doc('employees/' + U.E1).set({ name: 'ztest', hotel: A, hotels2: [B], depts: ['reception'] });
    await db.doc('employees/' + U.E2).set({ name: 'ztest', hotel: A, depts: ['reception'] });
    for (const u of [U.E1, U.E2]) { await db.doc('avail/' + u).set({ hotel: A, slots: {}, note: '' }); await db.doc('mgr/' + u).set({ hotel: A, rate: 1 }); }
    await db.doc('schedule/2030-01-06_' + B).set({ assign: {}, published: false, hotel: B });
    const T = {}; for (const [k, u] of Object.entries(U)) T[k] = await tok(u);
    ok('B manager lists secondary employees', (await query(T.M, 'employees', [['hotels2', 'ARRAY_CONTAINS_ANY', [B]]])) >= 1);
    ok('B manager gets E1 (secondary)', (await get(T.M, 'employees/' + U.E1)) === 200);
    ok('B manager refused E2 (not secondary)', (await get(T.M, 'employees/' + U.E2)) === 403);
    ok('B manager reads E1 availability', (await get(T.M, 'avail/' + U.E1)) === 200);
    ok('B manager refused E2 availability', (await get(T.M, 'avail/' + U.E2)) === 403);
    ok('B manager reads E1 pay', (await get(T.M, 'mgr/' + U.E1)) === 200);
    ok('B manager refused E2 pay', (await get(T.M, 'mgr/' + U.E2)) === 403);
    ok('B manager writes E1 availability', (await patch(T.M, 'avail/' + U.E1, { note: 'x', hotel: A })) === 200);
    ok('B manager cannot move E1 availability hotel', (await patch(T.M, 'avail/' + U.E1, { hotel: B })) === 403);
    ok('E1 reads hotel B schedule', (await get(T.E1, 'schedule/2030-01-06_' + B)) === 200);
    ok('E2 refused hotel B schedule', (await get(T.E2, 'schedule/2030-01-06_' + B)) === 403);
    ok('E1 cannot set own hotels2', (await patch(T.E1, 'employees/' + U.E1, { hotels2: [B, 'ztestC'] })) === 403);
    ok('hr of A cannot add a hotel outside scope', (await patch(T.H, 'employees/' + U.E2, { hotels2: [B] })) === 403);
    ok('hr of A can keep/edit name with hotels2 unchanged', (await patch(T.H, 'employees/' + U.E1, { name: 'ztest2' })) === 200);
  } catch (e) { fail++; console.log('ERROR ' + String(e.message || e).slice(0, 200)); }
  finally {
    for (const u of [U.E1, U.E2]) for (const c of ['employees', 'avail', 'mgr']) await db.doc(c + '/' + u).delete().catch(() => {});
    await db.doc('schedule/2030-01-06_' + B).delete().catch(() => {});
    for (const u of Object.values(U)) { await db.doc('roles/' + u).delete().catch(() => {}); await admin.auth().deleteUser(u).catch(() => {}); }
    console.log(`::notice title=Secondary hotels test::${pass} passed, ${fail} failed`);
    process.exit(fail ? 1 : 0);
  }
})();
