// Read-only (Dec 29): why the 220 gaps — per hotel, days 0-2 of the stored comparison + where the app's numbers come from. Counts only.
const path = require('path'), fs = require('fs');
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1900)}`);
const isoAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const TD_DORM = /do+r?m|\bbeds?\b|מיטה|מעורב/i, tdBoard = (v) => { const b = String(v || '').toLowerCase(); return ['ro', 'bb', 'hb', 'fb'].includes(b) ? b : ''; };
const HOT = { sola: 'hezj3h4cj', boheme: 'h9xtmhzkm', sevenseas: 'hq4tapo0a', hostel: 'main' };
const gN = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
(async () => {
  for (const [sh, hid] of Object.entries(HOT)) {
    const o = (await db.doc('optima220/' + hid).get()).data();
    if (!o) { note(sh, 'no optima220'); continue; }
    const st = (await db.doc('optimaState/' + sh).get()).data() || {};
    note(sh + ' file', `${sh} start ${o.start} fcAt ${o.fcAt ? new Date(o.fcAt).toISOString() : '?'} cmpAt ${new Date(o.at).toISOString()} lastExport ${st.lastAt ? new Date(st.lastAt).toISOString() : '?'} fullAt ${st.fullAt ? new Date(st.fullAt).toISOString() : '?'} miss ${st.missN ?? '-'}`);
    const days = [o.start, isoAdd(o.start, 1), isoAdd(o.start, 2)];
    days.forEach((d) => { const r = o.days[d] || {}; note(`${sh} ${d} Optima|app`, sh + ' ' + Object.entries(r).map(([k, v]) => `${k} ${v.o}|${v.a}`).join(' · ')); });
    const bq = await db.collection('bookings').where('hotel', '==', hid).get();
    const gq = await db.collection('groups').where('hotel', '==', hid).get();
    const grpBoard = new Map(); gq.forEach((x) => { const g = x.data() || {}; if (g.status === 'cancelled') return; [g.optimaGroup, g.name].filter(Boolean).forEach((n) => grpBoard.set(gN(n), tdBoard(g.board) || (g.dayBoards || []).length ? 'has' : '')); });
    for (const d of days) {
      const c = { occ: {}, gst: {}, arr: {}, dep: {}, bfP: {}, noBoardLines: 0, noBoardGrpNoMatch: 0, zeroPpl: 0, staleSeen: 0, missing: 0, cancelledLinesHere: 0, nonOptLive: 0 };
      const inc = (o2, k, n = 1) => { o2[k] = (o2[k] || 0) + n; };
      bq.forEach((x) => { const b = x.data() || {}; const kind = b.src === 'optima' ? (b.group ? 'optGrp' : 'opt') : (b.by || 'mail');
        (b.roomsX || []).forEach((l) => { const ci = l.ci || b.ci, co = l.co || b.co; if (ci <= d && d < co) c.cancelledLinesHere++; });
        if (b.status === 'cancelled' || !b.ci) return;
        for (const l of (b.rooms || [])) { const ci = l.ci || b.ci, co = l.co || b.co || isoAdd(ci, 1); const here = ci <= d && d < co;
          if (b.optMissing) { if (here) c.missing++; continue; }
          if (ci === d) inc(c.arr, kind); if (co === d) inc(c.dep, kind);
          const prev = isoAdd(d, -1); if (ci <= prev && prev < co) { const bd = tdBoard(l.board || b.board); inc(c.bfP, kind + ':' + (bd || 'none'), +l.people || 0); }
          if (!here) continue; inc(c.occ, kind); inc(c.gst, kind, +l.people || 0);
          if (kind !== 'opt' && kind !== 'optGrp') c.nonOptLive++;
          if (!tdBoard(l.board || b.board)) { c.noBoardLines++; if (b.group && !grpBoard.has(gN(b.group))) c.noBoardGrpNoMatch++; }
          if (!(+l.people > 0)) c.zeroPpl++;
          if (b.src === 'optima' && st.fullAt && (+b.optSeenAt || 0) < st.fullAt - 13 * 36e5) c.staleSeen++; } });
      let ag = 0, agR = 0; gq.forEach((x) => { const g = x.data() || {}; if (!['confirmed', 'option'].includes(g.status) || !g.ci || g.optimaGroup) return; if (g.ci <= d && d < (g.co || isoAdd(g.ci, 1))) { ag++; agR += +g.rooms || 0; } });
      c.unlinkedAppGroups = ag + ' (' + agR + ' rooms, may be skipped if Optima holds them)';
      note(`${sh} ${d} sources`, sh + ' ' + JSON.stringify(c));
    }
  }
})().catch((e) => { console.log('::error title=gap::' + e.message); process.exit(1); });
