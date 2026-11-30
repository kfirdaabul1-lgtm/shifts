// One-off import (Nov 30): Peamit price quote PPQ2407970 (22/12/24) → supplier + Hostel 180 housekeeping items. Prints counts only.
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 900)}`);
const H = 'main', NOTE = 'הצעת מחיר PPQ2407970 22/12/24';
const ITEMS = [
['שמפו 1/170',0.76],['ג׳ל רחצה 1/170',0.76],['מרכך שיער 1/170',0.76],['קרם גוף 1/170',0.76],['סבון עגול 30 גרם 1/400',0.43],
['כובע רחצה 1/500',0.32],['כלי תפירה 1/1000',0.32],['סט דנטלי 1/96',2.95],['ערכת טיפוח 1/500',0.46],
['סוסו פרימיום שמפו 50 מ״ל (200 בקרטון) · 89-100-1531',0.76],['סוסו פרימיום ג׳ל רחצה 50 מ״ל (200 בקרטון) · 89-100-1532',0.76],
['סוסו פרימיום מרכך שיער 50 מ״ל (200 בקרטון) · 89-100-1533',0.76],['סוסו פרימיום תחליב לחות 50 מ״ל (200 בקרטון) · 89-100-1534',0.76],
['דיספנסר 1 לבקבוק 500 מ״ל (10 בקרטון)',11],['דיספנסר 2 לבקבוק 500 מ״ל (10 בקרטון)',15],['דיספנסר 3 לבקבוק 500 מ״ל (10 בקרטון)',24],
['סוסו לדיספנסר שמפו 500 מ״ל + משאבה (25 בקרטון)',5.3],['סוסו לדיספנסר ג׳ל רחצה 500 מ״ל + משאבה (25 בקרטון)',5.3],
['סוסו לדיספנסר מרכך שיער 500 מ״ל + משאבה (25 בקרטון)',5.3],['סוסו לדיספנסר קרם גוף 500 מ״ל + משאבה (25 בקרטון)',5.3],
['סבון ידיים בבקבוק הוטל 500 מ״ל + משאבה (6 בקרטון)',5.3],['שמפו ומרכך DSM מיכל 4 ליטר (4 בקרטון) · 89-100-1054',31],
['ג׳ל רחצה DSM מיכל 4 ליטר (4 בקרטון)',31]];
const norm = (s) => String(s || '').replace(/[\s"'׳״`]/g, '').toLowerCase();
(async () => {
  const hs = await db.doc('hotels/' + H).get(); note('Hotel main exists', hs.exists + ' · ' + /180|הוסטל|hostel/i.test((hs.data() || {}).name || ''));
  const NAME = 'פעמית תבניכל שיווק בע״מ', now = Date.now();
  const sups = await db.collection('suppliers').get();
  let sid = null; sups.forEach((d) => { if (!sid && norm(d.data().name) === norm(NAME)) sid = d.id; });
  if (sid) { await db.doc('suppliers/' + sid).update({ hotels: admin.firestore.FieldValue.arrayUnion(H), updatedAt: now }); note('Supplier', 'existing · hostel added'); }
  else { sid = 'speamit'; await db.doc('suppliers/' + sid).set({ name: NAME, companyId: '511749780', category: 'משק', contact: '', phone: '02-9937000', email: 'peamit@peamit.co.il', address: '',
      terms: 'eom30', payMethod: 'transfer', bank: '', branch: '', account: '', notes: 'אתר: peamit.co.il', minOrder: 0, hotels: [H], active: true, regular: true, createdAt: now, updatedAt: now, updatedBy: 'import' }, { merge: true });
    note('Supplier', 'created'); }
  const inv = await db.collection('inventory').where('hotel', '==', H).get();
  const have = new Set(); inv.forEach((d) => have.add(norm(d.data().name)));
  let add = 0, skip = 0; const b = db.batch();
  ITEMS.forEach(([name, price], i) => { if (have.has(norm(name))) { skip++; return; } have.add(norm(name)); add++;
    b.set(db.doc('inventory/ppeamit' + String(i + 1).padStart(2, '0')), { hotel: H, dept: 'housekeeping', name, unit: 'יח׳', qty: 0, min: 0, price, supplier: sid, supplierName: NAME, note: NOTE, createdAt: now, updatedAt: now, updatedBy: 'import' }); });
  await b.commit(); note('Items', JSON.stringify({ added: add, skipped: skip, total: ITEMS.length }));
})().catch((e) => { console.log('::error::' + e.message); process.exit(1); });
