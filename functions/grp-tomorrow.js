// Read-only (Dec 12): Optima groups in house / arriving on DAY, per hotel. Output is ENCRYPTED (RSA+AES) with the PUB key — logs show only ciphertext.
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' }); const db = admin.firestore();
const crypto = require('crypto');
const D = process.env.DAY || '2026-12-13', PUB = Buffer.from(process.env.PUB || '', 'base64').toString();
const N = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
(async () => {
  const hs = await db.collection('hotels').get(), out = [];
  for (const hd of hs.docs) {
    const h = hd.id, hname = (hd.data() || {}).name || h, G = {};
    const bq = await db.collection('bookings').where('hotel', '==', h).get();
    bq.forEach((x) => { const b = x.data() || {}; if (b.src !== 'optima' || !b.group || b.status === 'cancelled') return;
      for (const l of (b.rooms || [])) { const ci = l.ci || b.ci, co = l.co || b.co; if (!(ci <= D && D < co) && ci !== D) continue;
        const g = G[b.group] = G[b.group] || { code: b.group, lines: 0, arr: 0, ci: ci, co: co, ppl: 0, ppr: {}, board: {}, stay: {}, roomNo: 0, ch: {} };
        g.lines++; if (ci === D) g.arr++; if (ci < g.ci) g.ci = ci; if (co > g.co) g.co = co;
        const p = (+l.adults || 0) + (+l.children || 0); g.ppl += p; g.ppr[p] = (g.ppr[p] || 0) + 1;
        const bd = l.board || b.board || '-'; g.board[bd] = (g.board[bd] || 0) + 1; const st = l.stay || b.stay || '-'; g.stay[st] = (g.stay[st] || 0) + 1;
        if (l.room) g.roomNo++; const c = b.channel || '-'; g.ch[c] = (g.ch[c] || 0) + 1; } });
    const gq = await db.collection('groups').where('hotel', '==', h).get(), app = [];
    gq.forEach((x) => { const g = x.data() || {}; if (!g.ci || !(g.ci <= D && D < (g.co || g.ci)) && g.ci !== D) return;
      app.push({ id: x.id, name: g.name, status: g.status, ci: g.ci, co: g.co, rooms: g.rooms, pax: g.pax, agent: g.agentName || '', optimaGroup: g.optimaGroup || '', board: g.board || '', guideRooms: String(g.guideRooms || '').split(/\s+/).filter(Boolean).length,
        matches: Object.keys(G).filter((k) => N(k) === N(g.optimaGroup) || N(k) === N(g.name)) }); });
    if (Object.keys(G).length || app.length) out.push({ hotel: hname, optima: Object.values(G), app });
  }
  const key = crypto.randomBytes(32), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(JSON.stringify(out)), c.final()]), tag = c.getAuthTag();
  const ek = crypto.publicEncrypt({ key: PUB, oaepHash: 'sha256' }, key);
  console.log('ENC:' + [ek, iv, tag, ct].map((b) => b.toString('base64')).join('.'));
})().catch((e) => { console.log('::error title=x::' + e.message); process.exit(1); });
