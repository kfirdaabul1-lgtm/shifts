// One-off import (Dec 1): Landwer coffee invoice 93:26501823 (31.10.26) → supplier + bar items at 7EVEN. Prints counts only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 900)}`);
const H = 'hezj3h4cj', NOTE = 'חשבונית לנדוור 26501823 (31.10.26)';
const ITEMS = [
  ['קפה טורקי (המקורי) מנות 7 גרם · 400 יח׳', '1115007', 180, 1],
  ['קפסולות אספרסו סופרימו לנדוור · 10 יח׳', '1161010', 12.5, 12],
  ['קפסולות אספרסו קליה כפולה לנדוור · 10 יח׳', '1161014', 12.5, 12],
  ['קפסולות אספרסו תערובת הבית לנדוור · 10 יח׳', '1161015', 12.5, 12],
  ['פולי אספרסו אינטנסו לנדוור 1 ק״ג', '1241096', 75, 5],
  ['קפה נמס מנות נס קפה 1.8 גרם · 50 יח׳', '3340604', 17.95, 12],
  ['קפה נמס טסטר צ׳ויס 200 גרם', '3340606', 41, 12],
  ['כוס חמה 8 לנדוור · 1000 יח׳', '7193993', 130, 1],
  ['תה ויסוצקי לימונית ולואיזה · 25 יח׳', '7354612', 18.2, 8],
  ['תה ויסוצקי קמומיל · 25 יח׳', '7354613', 15.35, 8],
  ['תה ויסוצקי פירות יער · 25 יח׳', '7354614', 15.35, 8],
  ['תה ויסוצקי קלאסיק · 25 יח׳', '7354615', 5.2, 8],
  ['ממתיק סוויטי · 1000 יח׳', '7792003', 49.9, 1],
  ['סוכר מנות לבן · 1000 יח׳', '7795030', 38, 1],
  ['סוכר מנות חום · 1000 יח׳', '7795031', 46, 1],
  ['מטליות X90', '9900619', 300, 1],
];
const norm = (s) => String(s || '').replace(/[\s"'׳״`]/g, '').toLowerCase();
(async () => {
  const now = Date.now(); let sid = null, sx = null;
  (await db.collection('suppliers').get()).forEach((d) => { if (!sid && /לנדוור|landwer/i.test(String(d.data().name || ''))) { sid = d.id; sx = d.data(); } });
  const NAME = sx ? sx.name : 'קפה לנדוור בע״מ';
  if (sid) { const hs = sx.hotels || []; if (hs.length && !hs.includes(H)) await db.doc('suppliers/' + sid).update({ hotels: [...hs, H], updatedAt: now }); note('Supplier', 'existing'); }
  else { sid = 'slandwer'; await db.doc('suppliers/' + sid).set({ name: NAME, companyId: '510983836', category: 'מזון ומשקאות', contact: '', phone: '', email: '', address: '',
      terms: 'eom30', payMethod: 'transfer', bank: 'לאומי (10)', branch: '767', account: '59200/27', notes: '', minOrder: 0, hotels: [H], active: true, regular: true, createdAt: now, updatedAt: now, updatedBy: 'import' }, { merge: true }); note('Supplier', 'created'); }
  const have = {}; (await db.collection('inventory').where('hotel', '==', H).get()).forEach((d) => { have[norm(d.data().name)] = { id: d.id, x: d.data() }; });
  let add = 0, skip = 0, upd = 0; const b = db.batch();
  ITEMS.forEach(([name, code, price, pc], i) => { const ex = have[norm(name)];
    if (ex) { skip++; const u = {}; if (!ex.x.supplier) { u.supplier = sid; u.supplierName = NAME; } if (!(+ex.x.price > 0)) u.price = price; if (Object.keys(u).length) { u.updatedAt = now; b.update(db.doc('inventory/' + ex.id), u); upd++; } return; }
    add++; b.set(db.doc('inventory/plw_' + String(i + 1).padStart(2, '0')), { hotel: H, dept: 'bar', name, code, unit: 'יח׳', perCarton: pc, qty: 0, min: 0, price, supplier: sid, supplierName: NAME,
      note: NOTE + (pc > 1 ? ` · ${pc} יח׳ בקרטון` : ''), createdAt: now, updatedAt: now, updatedBy: 'import' }); });
  await b.commit(); note('Items', JSON.stringify({ added: add, skipped: skip, filledMissing: upd }));
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
