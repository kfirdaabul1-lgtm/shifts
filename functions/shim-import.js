// One-off import (Dec 1): Shimurey Eichut invoices 08–11/2026 → supplier + kitchen items in every hotel. Prints counts only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 900)}`);
const NOTE = 'חשבוניות שימורי איכות 08–11/2026';
const ITEMS = require('fs').readFileSync(__dirname + '/shim-items.txt', 'utf8').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
  const [a, p] = l.split(' | '); const m = a.split(' · '); return { name: m[0].trim(), code: (m[1] || '').trim(), price: +p }; });
const norm = (s) => String(s || '').replace(/[\s"'׳״`]/g, '').toLowerCase();
(async () => {
  if (ITEMS.some((x) => !x.name || !(x.price > 0))) throw new Error('bad item line');
  const hs = []; (await db.collection('hotels').get()).forEach((d) => { if (d.id !== 'chain') hs.push(d.id); });
  note('Hotels', hs.length + ' · items ' + ITEMS.length);
  const NAME = 'שימורי איכות בע״מ', now = Date.now(); let sid = null;
  (await db.collection('suppliers').get()).forEach((d) => { if (!sid && norm(d.data().name) === norm(NAME)) sid = d.id; });
  if (sid) { await db.doc('suppliers/' + sid).update({ hotels: hs, updatedAt: now }); note('Supplier', 'existing · hotels set to all'); }
  else { sid = 'sshimurey'; await db.doc('suppliers/' + sid).set({ name: NAME, companyId: '511075434', category: 'מזון ומשקאות', contact: '', phone: '03-5566047', email: 'shimurey@gmail.com', address: 'המכתש 6, חולון',
      terms: 'eom30', payMethod: 'transfer', bank: '', branch: '', account: '', notes: 'הזמנות בוואטסאפ: 050-2331962', minOrder: 0, hotels: hs, active: true, regular: true, createdAt: now, updatedAt: now, updatedBy: 'import' }, { merge: true }); note('Supplier', 'created'); }
  const res = {};
  for (const h of hs) { const have = {}; (await db.collection('inventory').where('hotel', '==', h).get()).forEach((d) => { have[norm(d.data().name)] = { id: d.id, x: d.data() }; });
    let add = 0, skip = 0, upd = 0; const b = db.batch();
    ITEMS.forEach((it, i) => { const ex = have[norm(it.name)];
      if (ex) { skip++; const u = {}; if (!ex.x.supplier) { u.supplier = sid; u.supplierName = NAME; } if (!(+ex.x.price > 0)) u.price = it.price; if (Object.keys(u).length) { u.updatedAt = now; b.update(db.doc('inventory/' + ex.id), u); upd++; } return; }
      have[norm(it.name)] = { x: {} }; add++;
      b.set(db.doc('inventory/pshim_' + h + '_' + String(i + 1).padStart(2, '0')), { hotel: h, dept: 'kitchen', name: it.name, code: it.code, unit: 'יח׳', qty: 0, min: 0, price: it.price, supplier: sid, supplierName: NAME, note: NOTE, createdAt: now, updatedAt: now, updatedBy: 'import' }); });
    await b.commit(); res[h] = { added: add, skipped: skip, filledMissing: upd }; }
  note('Items', JSON.stringify(res));
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
