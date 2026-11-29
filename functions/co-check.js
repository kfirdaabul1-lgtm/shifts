// Optima check-out → housekeeping check (Nov 29, read only). Room numbers, statuses and times only — no guest names/phones.
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1800)}`);
const tz = (v) => v ? new Date(v).toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '-';
const il = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d);
const H = { hostel: 'main', sola: 'hezj3h4cj', boheme: 'h9xtmhzkm', sevenseas: 'hq4tapo0a' };
(async () => {
  const today = il(new Date()), yest = il(new Date(Date.now() - 864e5)), dayStart = Date.parse(today + 'T00:00:00+02:00');
  for (const [sh, h] of Object.entries(H)) {
    const hd = (await db.doc('hkday/' + h).get()).data() || {}, st = (await db.doc('optimaState/' + sh).get()).data() || {};
    const out = [];
    for (const d of [yest, today]) {
      const D = (await db.doc('hk/' + h + '__' + d).get()).data() || {}, cb = D.cleanBy || {};
      const rs = Object.keys(cb).filter((r) => cb[r] === 'Optima').sort();
      out.push(d + ': ' + rs.length + (rs.length ? ' [' + rs.map((r) => r + '=' + ((D.clean || {})[r] || '') + '@' + tz((D.cleanAt || {})[r])).join(', ') + ']' : ''));
    }
    note('hk cleanBy Optima · ' + sh, 'hkday=' + hd.date + ' · lastSync=' + tz(st.lastAt) + ' items=' + st.lastItems + ' saved=' + st.lastSaved + ' · ' + out.join(' | '));
    // bookings with a line checked out today (co == today or stay out, updated today)
    const bq = await db.collection('bookings').where('hotel', '==', h).get(), D = (await db.doc('hk/' + h + '__' + (hd.date || today)).get()).data() || {}, Y = (await db.doc('hk/' + h + '__' + yest).get()).data() || {};
    const rows = [], cnt = { outLinesToday: 0, coTodayLines: 0, coTodayStillIn: 0, coTodayRes: 0, updToday: 0 };
    bq.forEach((x) => { const b = x.data() || {}; if (b.src !== 'optima') return; if ((b.updatedAt || 0) >= dayStart) cnt.updToday++;
      (b.rooms || []).forEach((r) => {
        if (r.co === today) { cnt.coTodayLines++; if (r.stay === 'in') cnt.coTodayStillIn++; if (r.stay === 'res') cnt.coTodayRes++; }
        if (r.stay === 'out' && (b.updatedAt || 0) >= dayStart) { cnt.outLinesToday++;
          if (rows.length < 12) rows.push(`${r.room || '?'}: co=${r.co} hk=${(D.clean || {})[r.room] || '-'} by=${(D.cleanBy || {})[r.room] === 'Optima' ? 'Optima' : ((D.cleanBy || {})[r.room] ? 'other' : '-')} at=${tz((D.cleanAt || {})[r.room])} yEnd=${(Y.clean || {})[r.room] || '-'} upd=${tz(b.updatedAt)}`); }
      }); });
    note('Check-outs today · ' + sh, JSON.stringify(cnt) + ' · ' + (rows.join(' | ') || 'none'));
  }
  // 7EVEN room 507
  { const h = H.sola, hd = (await db.doc('hkday/' + h).get()).data() || {}, D = (await db.doc('hk/' + h + '__' + (hd.date || today)).get()).data() || {};
    const r = '507', by = (D.cleanBy || {})[r] || '';
    const isUid = (u) => /^[A-Za-z0-9]{20,}$/.test(u); let who = by;
    if (isUid(by)) { const e = (await db.doc('employees/' + by).get()).data() || {}; who = 'uid→' + (e.name || '?'); }
    note('7EVEN 507 · hk ' + (hd.date || today), JSON.stringify({ clean: (D.clean || {})[r], cleanBy: who, cleanAt: tz((D.cleanAt || {})[r]), asg: (D.asgName || {})[r] || (D.asg || {})[r] || '', done: tz((D.done || {})[r]), doneBy: (D.doneBy || {})[r] ? 'set' : '', chk: tz((D.chk || {})[r]), chkBy: (D.chkBy || {})[r] || '', start: tz((D.start || {})[r]), occ: (D.occ || {})[r] || '', trt: (D.trt || {})[r] || '', lastBy: D.lastBy === 'optima' ? 'optima' : (D.lastBy ? 'someone' : '') }));
    const bq = await db.collection('bookings').where('hotel', '==', h).get(), L = [];
    bq.forEach((x) => { const b = x.data() || {}; (b.rooms || []).forEach((l) => { if (l.room === r && l.ci <= today && l.co >= yest) L.push({ id: x.id.split('__')[1], src: b.src || '', status: b.status, bStay: b.stay, lineStay: l.stay, ci: l.ci, co: l.co, upd: tz(b.updatedAt), optSnap: tz(b.optSnap), seen: tz(b.optSeenAt), group: b.group ? 'yes' : '' }); }); });
    note('7EVEN 507 · bookings', JSON.stringify(L));
    const lq = await db.collection('hkLog').where('hotel', '==', h).where('date', '==', hd.date || today).get(), lg = [];
    lq.forEach((x) => { const v = x.data() || {}; if (v.room === r) lg.push({ start: tz(v.start), end: tz(v.end), mins: v.mins, by: v.name || '' }); });
    note('7EVEN 507 · hkLog', JSON.stringify(lg));
    const q = await db.doc('optimaHkQueue/sola__' + (hd.date || today) + '__507').get();
    note('7EVEN 507 · Optima queue', q.exists ? JSON.stringify({ status: q.data().status, at: tz(q.data().at), doneAt: tz(q.data().doneAt), reason: q.data().reason || '', by: q.data().by ? 'set' : '' }) : 'none');
  }
  // optimaIngest logs since Nov 28 16:00 UTC (warnings and errors)
  try {
    const { GoogleAuth } = require('google-auth-library'), cl = await new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/logging.read'] }).getClient();
    const filter = 'resource.type="cloud_function" AND resource.labels.function_name="optimaIngest" AND severity>=WARNING AND timestamp>="2026-11-28T16:00:00Z"';
    const r = await cl.request({ url: 'https://logging.googleapis.com/v2/entries:list', method: 'POST', data: { resourceNames: ['projects/hotel-shifts'], filter, orderBy: 'timestamp desc', pageSize: 100 } });
    const E = (r.data.entries || []).map((e) => tz(Date.parse(e.timestamp)) + ' ' + e.severity + ' ' + String(e.textPayload || (e.jsonPayload && e.jsonPayload.message) || '').replace(/\s+/g, ' ').slice(0, 160));
    note('optimaIngest warnings/errors (' + E.length + ')', E.join(' | ') || 'none');
    const r2 = await cl.request({ url: 'https://logging.googleapis.com/v2/entries:list', method: 'POST', data: { resourceNames: ['projects/hotel-shifts'], filter: 'resource.type="cloud_function" AND resource.labels.function_name="optimaIngest" AND timestamp>="2026-11-28T16:00:00Z"', orderBy: 'timestamp desc', pageSize: 1000 } });
    note('optimaIngest log lines since 28.11 18:00', String((r2.data.entries || []).length) + (r2.data.nextPageToken ? '+' : ''));
  } catch (e) { note('logs', 'cannot read logs: ' + String(e.message).slice(0, 200)); }
})().catch((e) => { console.log('::error title=co-check::' + e.message); process.exit(1); });
