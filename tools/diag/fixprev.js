// Read-only preview (Dec 28): how many bookings each 10days fix would drop, and the effect vs the latest Optima 220. Counts only.
const path = require('path'), fs = require('fs');
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1900)}`);
const isoAdd = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const TD_DORM = /do+r?m|\bbeds?\b|מיטה|מעורב/i, tdBoard = (v) => { const b = String(v || '').toLowerCase(); return ['ro', 'bb', 'hb', 'fb'].includes(b) ? b : ''; };
const src = fs.readFileSync(path.join(__dirname, '../../functions/index.js'), 'utf8');
let fn = src.slice(src.indexOf('async function tenDaysCalc'), src.indexOf('async function tenDaysWrite'));
const A = "const b = x.data() || {}; if (b.status === 'cancelled' || !b.ci) return;\n    const co";
if (!fn.includes(A)) throw new Error('patch point A');
fn = fn.replace(A, "const b = x.data() || {}; if (SKIP.has(x.id)) return; if (b.status === 'cancelled' || !b.ci) return;\n    const co");
fn = fn.replace("bq.forEach((x) => { const b = x.data() || {}; if (b.src === 'optima' && b.group", "bq.forEach((x) => { const b = x.data() || {}; if (SKIP.has(x.id)) return; if (b.src === 'optima' && b.group");
if (!fn.includes('if (optHas(g)) return;')) throw new Error('patch point B');
fn = fn.replace('if (optHas(g)) return;', 'if (optHas(g) || (OPT.linked && g.optimaGroup)) return;');
const mk = (SKIP, OPT) => new Function('db', 'isoAdd', 'tdBoard', 'TD_DORM', 'require', 'SKIP', 'OPT', fn + '; return tenDaysCalc;')(db, isoAdd, tdBoard, TD_DORM, (m) => require(path.join(__dirname, '../../functions', m)), SKIP, OPT);
const HOT = { sola: 'hezj3h4cj', boheme: 'h9xtmhzkm', sevenseas: 'hq4tapo0a', hostel: 'main' };
const gN = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const live = (b) => b.status !== 'cancelled' && b.ci;
(async () => {
  const today = new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10), wf = isoAdd(today, -1), wt = isoAdd(today, 60);
  for (const [sh, hid] of Object.entries(HOT)) {
    const st = (await db.doc('optimaState/' + sh).get()).data() || {};
    const fc = (await db.doc('optimaForecast/' + hid).get()).data();
    const hn = ((await db.doc('hotels/' + hid).get()).data() || {}).name || '';
    const bq = await db.collection('bookings').where('hotel', '==', hid).get();
    const B = []; bq.forEach((d) => B.push({ id: d.id, b: d.data() || {} }));
    const ov = (b) => b.ci <= wt && (b.co || b.ci) >= wf;
    // fix 1: Optima bookings not seen in the latest full export
    const miss = new Set(), age = { fresh: 0, h3_24: 0, d1_3: 0, d3p: 0, none: 0 };
    if (sh === 'sevenseas') {
      const full = +st.fullAt || 0;
      B.filter((x) => x.b.src === 'optima' && live(x.b) && ov(x.b)).forEach((x) => {
        const s = +x.b.optSeenAt || 0, d = full - s;
        if (!s) age.none++; else if (d < 3 * 36e5) age.fresh++; else if (d < 24 * 36e5) age.h3_24++; else if (d < 72 * 36e5) age.d1_3++; else age.d3p++;
        if (full && (!s || d > 3 * 36e5)) miss.add(x.id);
      });
      note(sh + ' state', JSON.stringify({ keys: Object.keys(st).sort(), lastAt: st.lastAt && new Date(st.lastAt).toISOString(), fullAt: st.fullAt && new Date(st.fullAt).toISOString(), lastSnap: st.lastSnap && new Date(st.lastSnap).toISOString(), lastItems: st.lastItems, lastSaved: st.lastSaved, errors: st.errors, delcan: st.delcan, delcanSkip: st.delcan_skip }));
      note(sh + ' fix1 seen-age vs last full', JSON.stringify(age) + ' · would drop ' + miss.size);
    }
    // fix 2: non-Optima booking that duplicates an Optima one
    const opt = B.filter((x) => x.b.src === 'optima' && live(x.b)), byNum = new Set(), byGst = new Set();
    opt.forEach((x) => { [x.b.conf, x.b.voucher].filter(Boolean).forEach((v) => byNum.add(String(v).toLowerCase()));
      const g = gN(x.b.guest || ((x.b.rooms || [])[0] || {}).guest); if (g.length >= 3) byGst.add(g + '|' + x.b.ci + '|' + x.b.co); });
    const dup = new Set(), why = { num: 0, guest: 0 }, srcs = {};
    B.filter((x) => x.b.src !== 'optima' && live(x.b) && !miss.has(x.id)).forEach((x) => {
      const n = [x.b.conf, x.b.voucher].filter(Boolean).some((v) => byNum.has(String(v).toLowerCase()));
      const g = gN(x.b.guest); const k = g.length >= 3 && byGst.has(g + '|' + x.b.ci + '|' + x.b.co);
      if (n || k) { dup.add(x.id); why[n ? 'num' : 'guest']++; srcs[x.b.by || x.b.src || '?'] = (srcs[x.b.by || x.b.src || '?'] || 0) + 1; }
    });
    const dupFut = [...dup].filter((id) => ov(B.find((x) => x.id === id).b)).length;
    const gq = await db.collection('groups').where('hotel', '==', hid).get(); let lg = 0, lgRooms = 0, lgAll = 0;
    const og = new Map(); B.forEach((x) => { const b = x.b; if (b.src === 'optima' && b.group && live(b) && !miss.has(x.id)) { const k = gN(b.group); if (!og.has(k)) og.set(k, []); og.get(k).push([b.ci, b.co || isoAdd(b.ci, 1)]); } });
    const has = (g) => [g.optimaGroup, g.name].filter(Boolean).some((n) => (og.get(gN(n)) || []).some(([a, z]) => a < (g.co || isoAdd(g.ci, 1)) && g.ci < z));
    gq.forEach((d) => { const g = d.data() || {}; if (['confirmed', 'option'].includes(g.status) && g.optimaGroup && (g.co || g.ci) >= isoAdd(today, -1) && g.ci <= isoAdd(today, 10)) { lgAll++; if (!has(g)) { lg++; lgRooms += +g.rooms || 0; } } });
    note(sh + ' fix2', sh + ' ' + JSON.stringify({ dupBookings: dup.size, inWindow: dupFut, by: why, from: srcs, linkedNext10: lgAll, linkedStillCounted: lg, theirRooms: lgRooms }));
    if (!fc) { note(sh + ' 220', 'no forecast'); continue; }
    const RN = { arr: 'arrivals', dep: 'departures', occ: 'occupied', gst: 'total guests', bf: 'breakfast mdr', dn: 'dinner mdr' }, rows = {};
    Object.entries(fc.rows || {}).forEach(([k, v]) => { rows[String(k).trim().toLowerCase()] = v; });
    const runs = [['now', new Set(), {}], ['fix1', miss, {}], ['fix1+2', new Set([...miss, ...dup]), { linked: true }]];
    const R = {};
    for (const [nm, S, O] of runs) { const { N, X, days } = await mk(S, O)(hid, hn, fc.start, 10);
      R[nm] = days.map((d) => ({ d, arr: (N[d].ci || 0) + (N[d].cid || 0), dep: N[d].co || 0, occ: X[d].oc, gst: X[d].gs, bf: N[d].bf || 0, dn: N[d].dn || 0 })); }
    const days = R.now.map((x) => x.d), lines = [], tot = { now: 0, fix1: 0, 'fix1+2': 0 };
    days.forEach((d, i) => { const parts = Object.keys(RN).map((k) => { const o = Math.round(parseFloat(String(((rows[RN[k]] || [])[i]) || '').replace(/,/g, '')) || 0);
        const v = ['now', 'fix1', 'fix1+2'].map((nm) => R[nm][i][k]); ['now', 'fix1', 'fix1+2'].forEach((nm, j) => { tot[nm] += Math.abs(v[j] - o); }); return `${k} ${o}|${v.join('/')}`; });
      lines.push(d.slice(5) + ' ' + parts.join(' ')); });
    note(`${sh} 220 from ${fc.start} (Optima|now/fix1/fix1+2)`, lines.slice(0, 5).join(' ;; '));
    note(`${sh} 220 cont.`, lines.slice(5).join(' ;; '));
    note(`${sh} total abs gap`, sh + ' ' + JSON.stringify(tot) + ' · file ' + (fc.at ? new Date(fc.at).toISOString() : '?'));
  }
})().catch((e) => { console.log('::error title=prev::' + e.message); process.exit(1); });
