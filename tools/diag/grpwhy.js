// Read-only (Dec 31): why rooms on the Seven Seas hk board carry the group mark. Room numbers + reasons + counts only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1900)}`);
const crypto = require('crypto'); const hs = (s) => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 6);
const BK_GRP = /\bgroups?\b|קבוצ/i;
(async () => {
  const hid = process.env.HID || 'hq4tapo0a';
  const hd = (await db.doc('hkday/' + hid).get()).data() || {}; const d0 = hd.date;
  const add = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const bq = await db.collection('bookings').where('hotel', '==', hid).get(), B = {}; bq.forEach((d) => { B[d.id] = d.data() || {}; });
  const gq = await db.collection('groups').where('hotel', '==', hid).get(), G = []; gq.forEach((d) => G.push({ id: d.id, ...d.data() }));
  const jq = await db.collection('optimaJobs').where('kind', '==', 'coclean').get(); jq.forEach((d) => note('coclean', JSON.stringify(d.data().out || {}) + ' done ' + !!d.data().done));
  { const D = (await db.doc('hk/' + hid + '__' + d0).get()).data() || {}, occ = D.occ || {}; const co = Object.keys(occ).filter((r) => String(occ[r]).split(',').includes('co')); const bad = co.filter((r) => { const b = (D.bkSrc || {})[r] && B[D.bkSrc[r]]; return b && (b.rooms || []).some((l) => String(l.room) === r && l.stay === 'out'); }); note('co today', co.length + ' rooms with C/O · still marked although checked out: ' + bad.join(' ')); }
  for (const day of [d0, add(d0, 1)]) {
    const D = (await db.doc('hk/' + hid + '__' + day).get()).data() || {};
    const grp = Object.keys(D.grp || {}), src = D.bkSrc || {}, rows = [], cnt = {};
    for (const r of grp.sort()) {
      const why = [];
      const b = src[r] && B[src[r]];
      if (b) {
        if (b.group) why.push('optGroup:' + hs(b.group)); if (BK_GRP.test(String(b.comment || '') + ' ' + (b.guest || ''))) why.push('word');
        const n = (b.rooms || []).filter((l) => l.room).length; if (n >= 5) why.push('rooms' + n);
        why.push('ch:' + String(b.channel || '-').slice(0, 12));
        if (b.status === 'cancelled') why.push('CANCELLED'); if (b.optMissing) why.push('MISSING');
      } else if (src[r]) why.push('srcGone');
      const gs = G.filter((g) => !['cancelled'].includes(g.status) && String(g.guideRooms || '').split(/\s+/).includes(r) && g.ci <= day && day <= (g.co || g.ci));
      gs.forEach((g) => why.push('appGroup:' + g.id.slice(0, 10) + '/' + (g.roomsSrc || '-') + (g.coAt ? '/co' : '')));
      if (!why.length) why.push('NOSOURCE');
      const k = why.filter((w) => !w.startsWith('ch:')).map((w) => w.split(':')[0].replace(/\d+$/, '')).join('+'); cnt[k] = (cnt[k] || 0) + 1;
      rows.push(r + '=' + why.join(','));
    }
    note('day ' + day, 'grp rooms ' + grp.length + ' · ' + JSON.stringify(cnt));
    for (let i = 0; i < rows.length; i += 25) note('rooms ' + day + ' #' + i, rows.slice(i, i + 25).join(' | '));
  }
})().catch((e) => { console.log('::error title=x::' + e.message); process.exit(1); });
