// one-off (Dec 19): why 7EVEN app 10days differ from Optima 220 — counts only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 3000)}`);
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const H = 'hezj3h4cj';
const tdB = (v) => { const s = String(v || '').toLowerCase(); if (/fb|full/.test(s)) return 'fb'; if (/hb|half/.test(s)) return 'hb'; if (/bb|b\/b|break/.test(s)) return 'bb'; if (/ro|room only/.test(s)) return 'ro'; return s ? '?' : ''; };
(async () => {
  const fc = (await db.doc('optimaForecast/' + H).get()).data() || {};
  note('forecast', `start ${fc.start} at ${fc.at ? new Date(fc.at).toISOString() : ''} | ` + Object.entries(fc.rows || {}).map(([k, v]) => k + ': ' + (v || []).slice(0, 4).join(',')).join(' | '));
  const o = (await db.doc('optima220/' + H).get()).data() || {};
  const st = (await db.doc('optimaState/sola').get()).data() || {};
  note('state', JSON.stringify({ lastAt: st.at || st.lastAt, snap: st.snapshotAt || st.optSnap, keys: Object.keys(st).slice(0, 20) }));
  const bq = await db.collection('bookings').where('hotel', '==', H).get(), gq = await db.collection('groups').where('hotel', '==', H).get();
  const gN = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const optGrp = new Set(); bq.forEach((x) => { const b = x.data(); if (b.src === 'optima' && b.group && b.status !== 'cancelled') optGrp.add(gN(b.group)); });
  const boardsRaw = {};
  for (const d of [fc.start, add(fc.start, 1), add(fc.start, 2)]) {
    const y = add(d, -1); const c = { oc: {}, bf: {}, dn: {}, ci: {}, staleOpt: 0, boards: {}, stay: {} };
    const inc = (m, k, n = 1) => { m[k] = (m[k] || 0) + n; };
    bq.forEach((x) => { const b = x.data(); if (b.status === 'cancelled' || !b.ci) return;
      const src = b.src === 'optima' ? (b.group ? 'optGrp' : 'opt') : (b.by || 'other');
      const seen = Math.max(+b.optSeenAt || 0, +b.optSnap || 0, +b.updatedAt || 0);
      for (const l of (b.rooms || [])) { const ci = l.ci || b.ci, co = l.co || b.co || add(ci, 1), bd = tdB(l.board || b.board), p = +l.people || 0;
        boardsRaw[String(l.board || b.board || '-')] = (boardsRaw[String(l.board || b.board || '-')] || 0) + 1;
        if (ci <= d && d < co) { inc(c.oc, src); inc(c.boards, src + ':' + bd); inc(c.stay, String(l.stay || b.stay || '-')); if (b.src === 'optima' && Date.now() - seen > 26 * 3600e3) c.staleOpt++; }
        if (ci <= y && y < co && ['bb', 'hb', 'fb'].includes(bd)) inc(c.bf, src, p);
        if (ci <= d && d < co && ['hb', 'fb'].includes(bd)) inc(c.dn, src, p);
        if (ci === d) inc(c.ci, src); } });
    gq.forEach((x) => { const g = x.data(); if (!['confirmed', 'option'].includes(g.status) || !g.ci) return;
      const opt = [g.optimaGroup, g.name].filter(Boolean).some((n) => optGrp.has(gN(n)));
      const k = opt ? 'grpSkipOpt' : 'grpCounted'; const co = g.co || add(g.ci, 1);
      if (g.ci <= d && d < co) { inc(c.oc, k, +g.rooms || 0); if (['hb', 'fb'].includes(tdB(g.board))) inc(c.dn, k, +g.pax || 0); inc(c.boards, k + ':' + tdB(g.board)); }
      if (g.ci <= y && y < co && ['bb', 'hb', 'fb'].includes(tdB(g.board))) inc(c.bf, k, +g.pax || 0);
      if (g.ci === d) inc(c.ci, k, +g.rooms || 0); });
    note('day ' + d, JSON.stringify({ o220: (o.days || {})[d], c }));
  }
  note('boards raw', JSON.stringify(boardsRaw));
})().catch((e) => { console.log('::error title=x::' + e.message); process.exit(1); });
