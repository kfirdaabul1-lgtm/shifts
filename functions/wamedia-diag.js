// one-off (Dec 2): what Meta answers for incoming media ids. Prints only statuses / error codes / counts.
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 900)}`);
(async () => {
  const w = (await db.doc('wacfg/main').get()).data() || {};
  note('cfg', JSON.stringify({ provider: w.provider || 'meta', token: !!w.token, phoneId: !!w.phoneId }));
  const chat = '972526105607', cs = await db.doc('waChats/' + chat).get();
  note('chat', JSON.stringify({ exists: cs.exists, recruit: !!(cs.data() || {}).recruit, leadId: !!(cs.data() || {}).leadId }));
  const ms = await db.collection('waChats/' + chat + '/msgs').get();
  const meds = ms.docs.map((d) => ({ id: d.id, ...d.data() })).filter((m) => m.dir === 'in' && m.media);
  note('media msgs', String(meds.length));
  for (const m of meds) {
    const r = await fetch('https://graph.facebook.com/v23.0/' + m.media, { headers: { Authorization: 'Bearer ' + w.token } });
    const j = await r.json().catch(() => ({})); const e = j.error || {};
    let dl = '';
    if (j.url) { const r2 = await fetch(j.url, { headers: { Authorization: 'Bearer ' + w.token } }); dl = r2.status + ' ' + (await r2.arrayBuffer()).byteLength; }
    note('media', JSON.stringify({ type: m.type, mime: m.mime, at: new Date(m.at).toISOString(), mediaLen: String(m.media).length, http: r.status, url: !!j.url, size: j.file_size, code: e.code, sub: e.error_subcode, type2: e.type, msg: String(e.message || '').slice(0, 200), dl }));
  }
  const lid = (cs.data() || {}).leadId; if (lid) { const cv = (await db.doc('candidates/' + lid).get()).data() || {}; note('cv', JSON.stringify({ has: !!cv.cv, parts: cv.cv && cv.cv.parts, msgMatch: cv.cv && meds.some((m) => m.id === cv.cv.msgId) })); }
  // overall: how many incoming media in the last 30 days still open at Meta (sample 40)
  const since = Date.now() - 30 * 864e5; let ok = 0, bad = {}, n = 0;
  const cg = await db.collectionGroup('msgs').where('at', '>=', since).get().catch((e) => ({ docs: [], err: e.message }));
  const all = cg.docs.map((d) => d.data()).filter((m) => m.dir === 'in' && m.media).slice(-40);
  for (const m of all) { n++; const r = await fetch('https://graph.facebook.com/v23.0/' + m.media, { headers: { Authorization: 'Bearer ' + w.token } }); const j = await r.json().catch(() => ({})); if (j.url) ok++; else { const k = (j.error || {}).code + '/' + ((j.error || {}).error_subcode || ''); bad[k] = (bad[k] || 0) + 1; } }
  note('sample 30d', JSON.stringify({ n, ok, bad, cgErr: cg.err || '' }));
  process.exit(0);
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
