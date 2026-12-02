// Event quotes in English (Dec 2, owner): translates the Hebrew texts of one quote (items, event type, notes, terms,
// menus, contract lines, venue/business names) for the English paper. The texts come from the caller's own quote form;
// the caller must be the owner or hold the events app. Nothing is stored here (the client saves the pairs on the quote).
const functions = require('firebase-functions/v1');
const C = require('./agent-common');
const { admin, db } = C;
const REGION = 'europe-west1';
const MAX_N = 300, MAX_CH = 60000;
const SYS = `You translate texts from an Israeli hotel's EVENT price quote (Hebrew) into natural, polished English for the client.
Rules:
- Return ONLY a JSON array of strings, the same length and order as the input array. No comments, no code fences.
- Translate meaning naturally (menus: appetising restaurant English; terms/contract: clear formal English).
- Keep numbers, prices, ₪, percentages, times, dates, phone numbers, e-mails and URLs exactly as they are.
- Keep {{placeholders}} unchanged character for character. Keep markdown markers at the start of a line (#, ##, -, •) and **bold** markers.
- Brand / venue names stay in Latin letters as known: 7EVEN, Seven Collection, The Gutman, Sola rooftop, Seven Seas, Hostel 180. Other Hebrew proper names: transliterate.
- A text that is already English stays as it is. Never add, drop or explain information. Empty string stays empty.`;
function parseArr(t) { const s = String(t || ''), a = s.indexOf('['), b = s.lastIndexOf(']'); if (a < 0 || b < a) return null; try { const j = JSON.parse(s.slice(a, b + 1)); return Array.isArray(j) ? j : null; } catch (e) { return null; } }
exports.quoteTranslate = functions.region(REGION).runWith({ timeoutSeconds: 300, memory: '512MB' }).https.onRequest(async (req, res) => {
  res.set('Access-Control-Allow-Origin', '*'); res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization'); res.set('Access-Control-Allow-Methods', 'POST');
  if (req.method === 'OPTIONS') { res.status(204).send(''); return; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'method' }); return; }
  try {
    const c = await require('./assistant.js')._t.caller(req);
    if (!c || c.denied || !(c.owner || (c.apps && c.apps.events === true))) { res.status(403).json({ error: 'אין הרשאה' }); return; }
    const texts = Array.isArray((req.body || {}).texts) ? req.body.texts.map((x) => String(x == null ? '' : x).slice(0, 8000)) : [];
    if (!texts.length) { res.json({ ok: true, tr: [] }); return; }
    if (texts.length > MAX_N || texts.join('').length > MAX_CH) { res.status(413).json({ error: 'יותר מדי טקסט לתרגום בבת אחת' }); return; }
    const ref = db.doc('authRate/qtr_' + c.uid + '_' + new Date().toISOString().slice(0, 13));
    const n = await db.runTransaction(async (tx) => { const s = await tx.get(ref); const k = ((s.exists && s.data().n) || 0) + 1; tx.set(ref, { n: k, at: Date.now() }); return k; });
    if (n > 60) { res.status(429).json({ error: 'יותר מדי תרגומים בשעה האחרונה. נסו שוב מאוחר יותר.' }); return; }
    const cfg = (await db.doc('agentcfg/qtranslate').get().catch(() => null));
    const model = (cfg && cfg.exists && cfg.data().model) || 'claude-sonnet-5-5';
    const out = new Array(texts.length).fill(null), todo = [];
    texts.forEach((t, i) => { if (!t.trim() || !/[֐-׿]/.test(t)) out[i] = t; else todo.push(i); });
    // batches of ~12k chars so one answer never runs out of tokens
    const batches = []; let cur = [], len = 0;
    for (const i of todo) { if (cur.length && len + texts[i].length > 12000) { batches.push(cur); cur = []; len = 0; } cur.push(i); len += texts[i].length; }
    if (cur.length) batches.push(cur);
    for (const b of batches) {
      let arr = null;
      for (let tries = 0; tries < 2 && !arr; tries++) {
        const j = await C.claude({ model, max_tokens: 16000, system: SYS, messages: [{ role: 'user', content: JSON.stringify(b.map((i) => texts[i])) }] });
        const txt = (j.content || []).filter((x) => x.type === 'text').map((x) => x.text).join('');
        const a = parseArr(txt); if (a && a.length === b.length) arr = a;
      }
      if (!arr) { res.status(502).json({ error: 'התרגום לא הצליח, נסו שוב' }); return; }
      b.forEach((i, k) => { out[i] = String(arr[k] == null ? '' : arr[k]).slice(0, 12000); });
    }
    await C.logRun('qtranslate', { by: c.uid, n: texts.length, todo: todo.length, batches: batches.length });
    res.json({ ok: true, tr: out });
  } catch (e) { console.error('quoteTranslate', e.message); res.status(500).json({ error: 'שגיאה בתרגום' }); }
});
