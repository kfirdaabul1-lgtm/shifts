// Read-only (Dec 12): count likely duplicate groups (same hotel, overlapping stay, same agent or one name inside the other). Counts only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1800)}`);
const N = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const nights = (a, b) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 864e5));
const today = new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10);
(async () => {
  const gq = await db.collection('groups').get(), G = [];
  gq.forEach((x) => { const g = x.data() || {}; if (g.status === 'cancelled' || !g.ci) return; G.push({ id: x.id, ...g, co: g.co || g.ci }); });
  const R = {};
  for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) { const a = G[i], b = G[j]; if (a.hotel !== b.hotel) continue;
    const s = a.ci > b.ci ? a.ci : b.ci, e = a.co < b.co ? a.co : b.co; if (s >= e) continue;
    if (nights(s, e) * 2 < Math.min(nights(a.ci, a.co), nights(b.ci, b.co))) continue;
    const na = N(a.name), nb = N(b.name), nm = na.length >= 4 && nb.length >= 4 && (na.includes(nb) || nb.includes(na));
    const ag = a.agentId && a.agentId === b.agentId && a.ci === b.ci && a.co === b.co; if (!nm && !ag) continue; if (a.co < today) continue;
    const k = 'H' + a.hotel.slice(0, 3) + (a.co >= today ? ' future' : ' past'); R[k] = R[k] || { pairs: 0, sameName: 0, sameAgentOnly: 0, sameDates: 0, oneLinked: 0 };
    const r = R[k]; r.pairs++; const src = [a.id.split('_')[0], b.id.split('_')[0]].sort().join('+'); r['src:' + src] = (r['src:' + src] || 0) + 1; if (a.ci === b.ci && a.co === b.co && ag) r.sameDatesAgent = (r.sameDatesAgent || 0) + 1; if (nm) r.sameName++; else r.sameAgentOnly++; if (a.ci === b.ci && a.co === b.co) r.sameDates++; if (!!a.optimaGroup !== !!b.optimaGroup) r.oneLinked++; }
  note('groups', G.length); for (const [k, v] of Object.entries(R)) note(k, JSON.stringify(v));
})().catch((e) => { console.log('::error title=x::' + e.message); process.exit(1); });
