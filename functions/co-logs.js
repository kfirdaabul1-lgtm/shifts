// optimaIngest error log lines since Nov 28 (read only; message text only, cut short)
const admin = require('firebase-admin'); admin.initializeApp({ projectId: 'hotel-shifts' });
(async () => {
  const { GoogleAuth } = require('google-auth-library'), cl = await new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/logging.read'] }).getClient();
  const q = async (f, n) => (await cl.request({ url: 'https://logging.googleapis.com/v2/entries:list', method: 'POST', data: { resourceNames: ['projects/hotel-shifts'], filter: f, orderBy: 'timestamp desc', pageSize: n } })).data.entries || [];
  const base = 'resource.labels.function_name="optimaIngest" AND timestamp>="2026-11-28T16:00:00Z"';
  for (const e of await q(base + ' AND severity>=WARNING', 20)) {
    const p = e.textPayload || JSON.stringify(e.jsonPayload || (e.protoPayload && (e.protoPayload.status || e.protoPayload)) || e.httpRequest || {});
    console.log('::notice title=x::' + e.timestamp + ' ' + e.severity + ' ' + (e.logName || '').split('/').pop() + ' http=' + ((e.httpRequest || {}).status || '') + ' lat=' + ((e.httpRequest || {}).latency || '') + ' ' + String(p).replace(/\s+/g, ' ').slice(0, 600));
  }
  const all = await q(base + ' AND textPayload:"checkout"', 50);
  console.log('::notice title=lines mentioning checkout::' + all.length + ' ' + all.slice(0, 5).map((e) => e.timestamp + ' ' + String(e.textPayload).slice(0, 120)).join(' | '));
  const st = {}; for (const e of await q(base + ' AND httpRequest.status>=200', 1000)) { const s = (e.httpRequest || {}).status; st[s] = (st[s] || 0) + 1; }
  console.log('::notice title=HTTP statuses since 28.11 18:00::' + JSON.stringify(st));
})().catch((e) => console.log('::error title=logs::' + e.message));
