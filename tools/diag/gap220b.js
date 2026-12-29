// Read-only (Dec 29): details for the 220 gaps. Counts / statuses only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1900)}`);
const isoAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const gN = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const D = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'];
(async () => {
  // hostel: cancelled / missing lines around these days
  const st = (await db.doc('optimaState/hostel').get()).data() || {};
  note('hostel state', JSON.stringify({ fullWin: st.fullWin, fullStart: st.fullStart && new Date(st.fullStart).toISOString() }));
  const hb = await db.collection('bookings').where('hotel', '==', 'main').get(); const cx = []; let longIn = 0;
  hb.forEach((x) => { const b = x.data() || {};
    (b.roomsX || []).forEach((l) => { const ci = l.ci || b.ci, co = l.co || b.co; if (ci <= '2026-12-31' && co >= '2026-12-28') cx.push([l.cx || '-', l.stay || '-', ci, co, l.xUnsure ? 'unsure' : '', l.xAt ? new Date(l.xAt).toISOString().slice(0, 16) : '', b.status, /do+r?m|bed/i.test(l.type || '') ? 'dorm' : 'priv'].join(' ')); });
    if (b.status !== 'cancelled' && b.ci < '2026-12-01' && (b.co || '') > '2026-12-28') longIn++; });
  note('hostel cancelled lines', cx.join(' ;; '));
  note('hostel long stays live', longIn);
  // 7EVEN app groups counted (not linked)
  for (const [nm, hid] of [['sola', 'hezj3h4cj'], ['sevenseas', 'hq4tapo0a']]) {
    const gq = await db.collection('groups').where('hotel', '==', hid).get(); const rows = [];
    const bq = await db.collection('bookings').where('hotel', '==', hid).get(); const og = new Set(); bq.forEach((x) => { const b = x.data() || {}; if (b.src === 'optima' && b.group && b.status !== 'cancelled') og.add(gN(b.group)); });
    gq.forEach((x) => { const g = x.data() || {}; if (!g.ci || g.status === 'cancelled') return; if (!(g.ci <= '2027-01-06' && (g.co || g.ci) >= '2026-12-28')) return;
      const linked = !!g.optimaGroup, inOpt = [g.optimaGroup, g.name].filter(Boolean).some((n) => og.has(gN(n)));
      rows.push(`${x.id.slice(0, 10)} ${g.status} ${g.ci}→${g.co} rooms ${g.rooms || 0} pax ${g.pax || 0} board ${g.board || '-'} db ${(g.dayBoards || []).length} src ${g.source || '-'} link ${linked ? (g.optimaGroupBy || 'y') : 'no'} inOpt ${inOpt}`); });
    note(nm + ' groups', rows.join(' ;; '));
  }
})().catch((e) => { console.log('::error title=gapb::' + e.message); process.exit(1); });
