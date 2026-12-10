// Who recorded each quote payment / group paid amount (Dec 10, owner). Counts only in the log.
// Quotes: payments without `by` get the author of the first saved version that contains them (versions sub-collection).
// Groups: a deposit with no payLog gets one entry only when the paid amount was set by "סימון ששולם" (paidAt == updatedAt).
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
const W = process.env.WRITE === '1';
const note = (t, m) => console.log(`::notice title=${t}::${m}`);
const key = (p) => [+p.amount || 0, p.date || '', p.kind || '', p.method || ''].join('|');
const ms = (v) => (typeof v === 'number' ? v : v ? Date.parse(v) || 0 : 0);
(async () => {
  const names = {};
  const nameOf = async (u) => { if (!u) return ''; if (u in names) return names[u];
    let n = ((await db.doc('employees/' + u).get()).data() || {}).name || ((await db.doc('roles/' + u).get()).data() || {}).name || '';
    if (!n) { try { const a = await admin.auth().getUser(u); n = a.displayName || ''; const o = (await db.doc('orgcfg/main').get()).data() || {}; if (!n && a.email && a.email === o.ownerEmail) n = o.ownerName || 'הבעלים'; } catch (e) {} }
    return (names[u] = n); };
  const c = { quotes: 0, payments: 0, noBy: 0, found: 0, notFound: 0, quotesWritten: 0, groups: 0, grpDep: 0, grpLogged: 0, grpUnknown: 0 };
  const qs = await db.collection('quotes').get();
  for (const d of qs.docs) {
    const q = d.data() || {}; const ps = q.payments || []; if (!ps.length) continue; c.quotes++; c.payments += ps.length;
    const miss = ps.map((p, i) => (p && !p.by ? i : -1)).filter((i) => i >= 0); if (!miss.length) continue; c.noBy += miss.length;
    const vs = (await d.ref.collection('versions').get()).docs.map((v) => v.data() || {}).sort((a, b) => ms(a.at) - ms(b.at));
    const out = ps.map((p) => ({ ...p })); let ch = false;
    for (const i of miss) {
      const k = key(ps[i]); const v = vs.find((v) => ((v.data && v.data.payments) || []).some((x) => key(x) === k));
      if (v && v.by) { out[i].by = v.by; out[i].byName = await nameOf(v.by); out[i].byAt = ms(v.at); out[i].byFrom = 'history'; c.found++; ch = true; } else c.notFound++;
    }
    if (ch) { c.quotesWritten++; if (W) await d.ref.update({ payments: out }); }
  }
  const gs = await db.collection('groups').get();
  for (const d of gs.docs) {
    const g = d.data() || {}; c.groups++; if (!(+g.deposit > 0)) continue; c.grpDep++; if ((g.payLog || []).length) continue;
    if (g.paidAt && g.updatedBy && Math.abs(ms(g.updatedAt) - ms(g.paidAt)) < 5000) {
      c.grpLogged++; if (W) await d.ref.update({ payLog: [{ from: 0, to: +g.deposit, at: ms(g.paidAt), by: g.updatedBy, byName: await nameOf(g.updatedBy), how: 'full', byFrom: 'history' }] });
    } else c.grpUnknown++;
  }
  note('pay-who' + (W ? ' (written)' : ' (dry)'), JSON.stringify(c));
})().catch((e) => { note('error', e.message); process.exit(1); });
