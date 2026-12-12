// One-off (Dec 12, owner: "every duplicate group — delete one"): future confirmed/option groups that look like duplicates
// (same hotel, overlap ≥ half, one name inside the other, or same agent + same dates; pairs from the same import file with
// different names are skipped like the app card) → cancel one. Keep: linked to Optima > has rooms > later import (imp7) > newer.
// Cancel = status cancelled + dupOf/dupCancelAt/dupCancelBy 'dup-all' (reversible). WRITE=1 writes. Counts only.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const N = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const nts = (a, b) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / 864e5));
const today = new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10);
(async () => {
  const W = process.env.WRITE === '1', G = [];
  (await db.collection('groups').get()).forEach((x) => { const g = x.data() || {}; if (!['confirmed', 'option', 'offer'].includes(g.status) || !g.ci) return; const co = g.co && g.co > g.ci ? g.co : g.ci; if (co < today) return; G.push({ id: x.id, ...g, co }); });
  const isDup = (a, b) => { if (a.hotel !== b.hotel) return false; const s = a.ci > b.ci ? a.ci : b.ci, e = a.co < b.co ? a.co : b.co; if (s >= e) return false;
    if (nts(s, e) * 2 < Math.min(nts(a.ci, a.co), nts(b.ci, b.co))) return false; const na = N(a.name), nb = N(b.name);
    const nm = na.length >= 4 && nb.length >= 4 && (na.includes(nb) || nb.includes(na));
    if (!nm && !(a.agentId && a.agentId === b.agentId && a.ci === b.ci && a.co === b.co)) return false;
    const pa = a.id.split('_')[0]; if (!nm && pa === b.id.split('_')[0] && (pa === 'imp' || pa === 'imp7')) return false;
    if ((a.dupOk || []).includes(b.id) || (b.dupOk || []).includes(a.id)) return false; return true; };
  const score = (g) => (g.optimaGroup ? 1000 : 0) + ((+g.rooms || 0) > 0 ? 100 : 0) + (String(g.guideRooms || '').trim() ? 50 : 0) + (g.plId ? 20 : 0) + (g.id.startsWith('imp7_') ? 10 : 0) + (g.status === 'confirmed' ? 5 : 0);
  const gone = new Set(), out = { groups: G.length, pairs: 0, cancelled: 0, bothLinked: 0 };
  for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) { const a = G[i], b = G[j]; if (gone.has(a.id) || gone.has(b.id) || !isDup(a, b)) continue;
    out.pairs++; if (a.optimaGroup && b.optimaGroup && N(a.optimaGroup) !== N(b.optimaGroup)) { out.bothLinked++; continue; }
    const [keep, drop] = score(a) >= score(b) ? [a, b] : [b, a]; gone.add(drop.id); out.cancelled++;
    if (W) await db.doc('groups/' + drop.id).update({ status: 'cancelled', dupOf: keep.id, dupCancelAt: Date.now(), dupCancelBy: 'dup-all', updatedAt: Date.now() }); }
  console.log('::notice title=dup-all (' + (W ? 'write' : 'dry') + ')::' + JSON.stringify(out));
})().catch((e) => { console.log('::error title=x::' + e.message); process.exit(1); });
