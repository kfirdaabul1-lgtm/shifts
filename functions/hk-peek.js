// One-off read-only (Dec 13): what one housekeeping worker sees today. Output is RSA+AES encrypted (public key from env PUB); nothing printed in clear.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore(); const crypto = require('crypto');
const Q = String(process.env.Q || 'אלאא').toLowerCase();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(new Date());
(async () => {
  const es = (await db.collection('employees').get()).docs.map((d) => ({ id: d.id, ...d.data() })).filter((e) => [e.name, e.nameEn].some((n) => String(n || '').toLowerCase().includes(Q)) || /ala+|alaa/i.test(String(e.name || '')));
  const out = { today, people: [] };
  for (const e of es) {
    const h = e.hotel, hd = (await db.doc('hkday/' + h).get()).data() || {}, day = hd.date || today;
    const D = (await db.doc(`hk/${h}__${day}`).get()).data() || {}, mine = Object.keys(D.asg || {}).filter((r) => D.asg[r] === e.id);
    const pick = (k) => Object.fromEntries(mine.filter((r) => (D[k] || {})[r] != null).map((r) => [r, D[k][r]]));
    const hn = ((await db.doc('hotels/' + h).get()).data() || {}).name || h;
    const role = (await db.doc('roles/' + e.id).get()).data() || {}, tok = (await db.doc('pushTokens/' + e.id).get()).exists;
    const sch = (await db.doc('schedule/' + weekOf(today) + (h === 'main' ? '' : '_' + h)).get()).data() || {};
    const onShift = Object.entries(sch.assign || {}).filter(([k, v]) => k.startsWith(today) && (v || []).includes(e.id)).map(([k]) => k.split('_').slice(1, 3).join('_'));
    out.people.push({ name: e.name, hotel: hn, depts: e.depts, active: e.active, mgmt: e.mgmt || '', apps: role.apps || {}, push: tok, boardDay: day, onShift, published: !!sch.published,
      rooms: mine, clean: pick('clean'), start: pick('start'), done: pick('done'), occ: pick('occ'), pri: pick('pri'), vip: pick('vip'), bk: pick('bk'), grp: pick('grp'), pax: pick('pax'), twin: pick('twin'), cot: pick('cot'), trt: pick('trt'), trtDone: pick('trtDone'), note: pick('note'), dnd: pick('dnd'), wine: pick('wine'), bal: pick('bal'), chk: pick('chk') });
  }
  const key = crypto.randomBytes(32), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([c.update(JSON.stringify(out)), c.final()]), tag = c.getAuthTag();
  const ek = crypto.publicEncrypt({ key: process.env.PUB, oaepHash: 'sha256' }, key);
  console.log('ENC:' + [ek, iv, tag, enc].map((b) => b.toString('base64')).join('.'));
  console.log('::notice title=peek::people ' + out.people.length);
})().catch((e) => { console.log('::error title=x::' + e.message); process.exit(1); });
function weekOf(iso) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d.toISOString().slice(0, 10); }
