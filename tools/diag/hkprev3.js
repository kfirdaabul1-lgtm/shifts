// Read-only (Dec 30): channels + group rooms vs Optima at Seven Seas. Counts / room numbers only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1900)}`);
const isoAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const rp = (s) => String(s || '').split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
const gN = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
(async () => {
  const today = new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10), day = isoAdd(today, 1);
  for (const hid of ['hq4tapo0a', 'hezj3h4cj', 'h9xtmhzkm', 'main']) {
    const bq = await db.collection('bookings').where('hotel', '==', hid).get(); const ch = {}, mails = {};
    bq.forEach((x) => { const b = x.data() || {}; if (b.status === 'cancelled' || (b.co || b.ci) < today) return; const k = (b.src || 'mail') + ':' + (b.channel || '-'); ch[k] = (ch[k] || 0) + 1;
      if (b.src === 'optima' && (b.hist || []).some((h) => /mail|scan/.test(String(h.action || '')))) mails.withMail = (mails.withMail || 0) + 1; });
    note('channels ' + hid, JSON.stringify(ch) + ' ' + JSON.stringify(mails));
  }
  const hid = 'hq4tapo0a';
  const bq = await db.collection('bookings').where('hotel', '==', hid).get(); const B = []; bq.forEach((x) => B.push(x.data() || {}));
  const gq = await db.collection('groups').where('hotel', '==', hid).get();
  for (const day2 of [today, day]) {
    const D = (await db.doc('hk/' + hid + '__' + day2).get()).data() || {};
    const holders = {}; B.forEach((b) => { if (b.status === 'cancelled' || b.optMissing) return; (b.rooms || []).forEach((l) => { const r = String(l.room || ''); const ci = l.ci || b.ci, co = l.co || b.co; if (!r || l.stay === 'cancelled' || day2 < ci || day2 >= co) return; (holders[r] = holders[r] || []).push(b.group ? 'G:' + gN(b.group).slice(0, 8) : 'single'); }); });
    gq.forEach((x) => { const g = x.data() || {}; const rooms = rp(g.guideRooms); if (!rooms.length || !['confirmed', 'option'].includes(g.status || '') || !(g.ci <= day2 && day2 < g.co) || g.coAt) return;
      const code = gN(g.optimaGroup || g.name).slice(0, 8);
      const wrong = rooms.filter((r) => !(holders[r] || []).includes('G:' + code));
      note('grp ' + day2 + ' ' + x.id.slice(0, 10), 'rooms ' + rooms.length + ' · src ' + (g.roomsSrc || '-') + ' · optRooms ' + rp((g.optRooms || {}).rooms).length + ' · not held by its Optima group: ' + wrong.map((r) => r + '=' + (holders[r] || ['empty']).join('+')).join(' ') + ' · flagged ' + rooms.filter((r) => (D.grp || {})[r]).length);
    });
    note('grp flags ' + day2, 'board grp rooms ' + Object.keys(D.grp || {}).length + ' · 107 grp=' + !!(D.grp || {})['107']);
  }
})().catch((e) => { console.log('::error title=hk3::' + e.message); process.exit(1); });
