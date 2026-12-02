// one-off (Dec 2): copy customer files of the last 30 days that Meta still has → Storage waIn/{chat}/{msgId}; Ariel CV copies too.
// Prints counts / codes only.
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 900)}`);
const G = 'https://graph.facebook.com/v23.0/', KEEP = ['image', 'document', 'audio', 'video'];
(async () => {
  let bucket = null;
  for (const n of ['hotel-shifts.firebasestorage.app', 'hotel-shifts.appspot.com']) { try { const [ex] = await admin.storage().bucket(n).exists(); note('bucket ' + n, String(ex)); if (ex && !bucket) bucket = admin.storage().bucket(n); } catch (e) { note('bucket ' + n, 'err ' + e.message.slice(0, 100)); } }
  const w = (await db.doc('wacfg/main').get()).data() || {};
  const since = Date.now() - 31 * 864e5, cs = await db.collection('waChats').where('lastAt', '>=', since).get();
  const c = { chats: cs.size, media: 0, already: 0, ok: 0, cv: 0, err: {} };
  const keep = async (chat, id, buf, mime, src) => { const path = 'waIn/' + chat + '/' + id; let where = 'storage', parts = 0;
    if (bucket) await bucket.file(path).save(buf, { contentType: mime || 'application/octet-stream', resumable: false });
    else { where = 'fs'; const b64 = buf.toString('base64'); parts = Math.ceil(b64.length / 700000);
      for (let k = 0; k < parts; k++) await db.doc('waInFiles/' + chat + '__' + id + '__' + k).set({ chat, msg: id, k, n: parts, data: b64.slice(k * 700000, (k + 1) * 700000), at: Date.now() }); }
    await db.doc('waChats/' + chat + '/msgs/' + id).set({ stored: { path, where, parts, size: buf.length, mime: mime || '', at: Date.now(), src }, storeErr: admin.firestore.FieldValue.delete() }, { merge: true }); };
  for (const ch of cs.docs) {
    const chat = ch.id, cd = ch.data() || {};
    let cvMsg = '', cvBuf = null;
    if (cd.leadId) { const cand = (await db.doc('candidates/' + cd.leadId).get()).data() || {}; if (cand.cv && cand.cv.msgId) cvMsg = cand.cv.msgId; }
    const ms = await db.collection('waChats/' + chat + '/msgs').where('at', '>=', since).get();
    for (const d of ms.docs) {
      const m = d.data() || {}; if (m.dir !== 'in' || !m.media || !KEEP.includes(m.type)) continue; c.media++;
      if (m.stored) { c.already++; continue; }
      try {
        const r = await fetch(G + m.media, { headers: { Authorization: 'Bearer ' + w.token } }), j = await r.json().catch(() => ({}));
        if (!j.url) { const e = j.error || {}; throw Object.assign(new Error('meta'), { k: e.code + '/' + (e.error_subcode || '') }); }
        if (+j.file_size > 15e6 || !/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|fbcdn|whatsapp)\.(com|net)\//i.test(j.url)) throw Object.assign(new Error('x'), { k: 'big/url' });
        const r2 = await fetch(j.url, { headers: { Authorization: 'Bearer ' + w.token } }); if (!r2.ok) throw Object.assign(new Error('dl'), { k: 'dl' + r2.status });
        await keep(chat, d.id, Buffer.from(await r2.arrayBuffer()), j.mime_type || m.mime, 'backfill'); c.ok++;
      } catch (e) {
        if (d.id === cvMsg) { // Meta lost it, but Ariel kept the CV
          const q = await db.collection('candidateCv').where('leadId', '==', cd.leadId).get(); const ps = q.docs.map((x) => x.data()).sort((a, b) => a.k - b.k);
          if (ps.length && ps.length === (+ps[0].n || ps.length)) { await keep(chat, d.id, Buffer.from(ps.map((p) => p.data).join(''), 'base64'), 'application/pdf', 'cv'); c.cv++; continue; }
        }
        const k = e.k || 'err'; c.err[k] = (c.err[k] || 0) + 1;
      }
    }
  }
  note('backfill', JSON.stringify(c));
  const sh = await db.collection('waChats/972526105607/msgs').get();
  note('Shany check', JSON.stringify(sh.docs.map((d) => d.data()).filter((m) => m.dir === 'in' && m.media).map((m) => ({ type: m.type, stored: !!m.stored, src: m.stored && m.stored.src, where: m.stored && m.stored.where }))));
  process.exit(0);
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
