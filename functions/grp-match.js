// Dry check (Nov 28): how Optima group bookings would match the app's groups. Counts only (public logs).
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 900)}`);
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9֐-׿]/g, '');
(async () => {
  const today = new Date().toISOString().slice(0, 10), end = new Date(Date.now() + 120 * 864e5).toISOString().slice(0, 10), out = {};
  for (const [sh, hid] of Object.entries({ sola: 'hezj3h4cj', sevenseas: 'hq4tapo0a', boheme: 'h9xtmhzkm', hostel: 'main' })) {
    const bq = await db.collection('bookings').where('hotel', '==', hid).get(), og = {};
    bq.forEach((d) => { const b = d.data() || {}; if (b.src !== 'optima' || !b.group || b.status === 'cancelled' || (b.co || b.ci) < today || b.ci > end) return;
      const k = norm(b.group); const o = og[k] = og[k] || { ci: b.ci, co: b.co, bk: 0, rooms: 0, withNo: 0, ppl: 0 };
      o.bk++; if (b.ci < o.ci) o.ci = b.ci; if ((b.co || '') > (o.co || '')) o.co = b.co;
      (b.rooms || []).forEach((r) => { o.rooms++; if (r.room) o.withNo++; o.ppl += +r.people || 0; }); });
    const gq = await db.collection('groups').where('hotel', '==', hid).get(), c = { optGroups: Object.keys(og).length, appGroups: 0, matched: 0, appNoMatch: 0, optNoMatch: 0, multi: 0, appHasRooms: 0, optRoomsWithNo: 0, optRooms: 0 };
    const used = new Set();
    gq.forEach((d) => { const g = d.data() || {}; if (!['confirmed', 'option'].includes(g.status) || !g.ci || (g.co || g.ci) < today || g.ci > end) return;
      c.appGroups++; if (String(g.guideRooms || '').trim()) c.appHasRooms++;
      const n = norm(g.name); const hits = Object.entries(og).filter(([k, o]) => n && k && (k === n || k.includes(n) || n.includes(k)) && o.ci < (g.co || g.ci) && (o.co || o.ci) > g.ci);
      if (!hits.length) { c.appNoMatch++; return; } if (hits.length > 1) c.multi++;
      c.matched++; hits.forEach(([k, o]) => { used.add(k); c.optRooms += o.rooms; c.optRoomsWithNo += o.withNo; }); });
    c.optNoMatch = Object.keys(og).filter((k) => !used.has(k)).length;
    out[sh] = c;
  }
  note('Group match (next 120 days)', JSON.stringify(out));
})().catch((e) => { console.log('::error title=match::' + e.message); process.exit(1); });
