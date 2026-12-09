// Optima 220 vs app check (Dec 9): counts only — no names, phones or keys (public logs).
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1800)}`);
const add = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const HOT = { sola: 'hezj3h4cj', boheme: 'h9xtmhzkm', sevenseas: 'hq4tapo0a', hostel: 'main' };
(async () => {
  for (const [sh, hid] of Object.entries(HOT)) {
    const fc = (await db.doc('optimaForecast/' + hid).get()).data();
    if (!fc) { note(sh + ' forecast', 'none'); continue; }
    const start = fc.start, rows = fc.rows || {};
    note(sh + ' forecast rows', `start ${start} at ${fc.at ? new Date(fc.at).toISOString() : ''} · ` + Object.entries(rows).map(([k, v]) => k + ': ' + (v || []).slice(0, 5).join(',')).join(' | '));
    const hk = (await db.doc('hkcfg/' + hid).get()).data() || {};
    note(sh + ' hkcfg', JSON.stringify({ rooms: String(hk.rooms || '').replace(/\n/g, ' / '), dorms: hk.dorms || '' }));
    const days = [start, add(start, 1), add(start, 4)];
    const bq = await db.collection('bookings').where('hotel', '==', hid).get();
    const gq = await db.collection('groups').where('hotel', '==', hid).get();
    const linkedGroups = new Set(); gq.forEach((d) => { const g = d.data() || {}; if (g.optimaGroup) linkedGroups.add(String(g.optimaGroup)); });
    for (const d of days) {
      const c = { optLines: 0, optGrpLines: 0, optGrpLinkedLines: 0, otherLines: 0, optBookings: 0, arrivedBefore: 0, cancelledLines: 0, stayStatus: {}, grpRooms: 0, grpCount: 0, grpLinked: 0, arrOpt: 0, arrOther: 0, arrGrp: 0 };
      bq.forEach((x) => { const b = x.data() || {};
        (b.roomsX || []).forEach((l) => { const ci = l.ci || b.ci, co = l.co || b.co; if (ci <= d && d < co) c.cancelledLines++; });
        if (b.status === 'cancelled' || !b.ci) return; let hit = false;
        for (const l of (b.rooms || [])) { const ci = l.ci || b.ci, co = l.co || b.co || add(ci, 1);
          if (ci === d) { if (b.src === 'optima') c.arrOpt++; else c.arrOther++; }
          if (!(ci <= d && d < co)) continue; hit = true;
          c.stayStatus[l.stay || b.stay || '-'] = (c.stayStatus[l.stay || b.stay || '-'] || 0) + 1;
          if (b.src === 'optima') { c.optLines++; if (b.group) { c.optGrpLines++; if (linkedGroups.has(String(b.group))) c.optGrpLinkedLines++; } if (ci < start) c.arrivedBefore++; } else c.otherLines++; }
        if (hit && b.src === 'optima') c.optBookings++; });
      gq.forEach((x) => { const g = x.data() || {}; if (!['confirmed', 'option'].includes(g.status) || !g.ci) return;
        const segs = (g.segs && g.segs.length > 1) ? g.segs : [{ ci: g.ci, co: g.co }];
        if (segs.some((s) => s.ci <= d && d < (s.co || add(s.ci, 1)))) { c.grpCount++; c.grpRooms += +g.rooms || 0; if (g.optimaGroup) c.grpLinked++; }
        if (segs.some((s) => s.ci === d)) c.arrGrp += +g.rooms || 0; });
      note(`${sh} ${d}`, JSON.stringify(c));
    }
  }
})().catch((e) => { console.log('::error title=check::' + e.message); process.exit(1); });
