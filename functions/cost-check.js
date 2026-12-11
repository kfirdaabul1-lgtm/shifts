// Read-only: what uses the Google Cloud budget (Dec 11). Monitoring metrics + Artifact Registry size + Cloud Build count. Prints numbers/names of services only.
const admin = require('firebase-admin'); admin.initializeApp();
const P = 'hotel-shifts';
const n = (t, m) => console.log(`${t}: ${m}`);
(async () => {
  const { access_token: t } = await admin.credential.applicationDefault().getAccessToken(), H = { Authorization: 'Bearer ' + t };
  const end = new Date(), start = new Date(Date.UTC(2026, 11, 1));
  async function ts(metric, group, perDay) {
    const q = new URLSearchParams({ filter: `metric.type="${metric}"`, 'interval.startTime': start.toISOString(), 'interval.endTime': end.toISOString(),
      'aggregation.alignmentPeriod': perDay ? '86400s' : Math.round((end - start) / 1000) + 's', 'aggregation.perSeriesAligner': 'ALIGN_SUM', 'aggregation.crossSeriesReducer': 'REDUCE_SUM' });
    if (group) q.append('aggregation.groupByFields', group);
    const r = await fetch(`https://monitoring.googleapis.com/v3/projects/${P}/timeSeries?${q}`, { headers: H }); const j = await r.json();
    if (!r.ok) return { err: r.status + ' ' + ((j.error && j.error.message) || '').slice(0, 120) };
    return { s: j.timeSeries || [] };
  }
  const val = (p) => +(p.value.int64Value || p.value.doubleValue || 0);
  for (const [lab, m] of [['Firestore reads', 'firestore.googleapis.com/document/read_count'], ['Firestore writes', 'firestore.googleapis.com/document/write_count'], ['Firestore deletes', 'firestore.googleapis.com/document/delete_count']]) {
    const r = await ts(m, null, true); if (r.err) { n(lab, r.err); continue; }
    const days = (r.s[0] ? r.s[0].points : []).map((p) => p.interval.endTime.slice(5, 10) + '=' + val(p)).reverse();
    n(lab + ' per day', days.join(' '));
  }
  const fx = await ts('cloudfunctions.googleapis.com/function/execution_count', 'resource.label.function_name', false);
  if (fx.err) n('Function runs', fx.err);
  else { const rows = fx.s.map((s) => [s.resource.labels.function_name, s.points.reduce((a, p) => a + val(p), 0)]).sort((a, b) => b[1] - a[1]);
    n('Function runs total', rows.reduce((a, r) => a + r[1], 0)); n('Top functions', rows.slice(0, 25).map((r) => r[0] + '=' + r[1]).join(' | ')); }
  const ft = await ts('cloudfunctions.googleapis.com/function/execution_times', 'resource.label.function_name', false);
  if (!ft.err) { const rows = ft.s.map((s) => [s.resource.labels.function_name, s.points.reduce((a, p) => a + (p.value.distributionValue ? (+p.value.distributionValue.mean || 0) * (+p.value.distributionValue.count || 0) : 0), 0) / 1e9]).sort((a, b) => b[1] - a[1]);
    n('Top function seconds', rows.slice(0, 15).map((r) => r[0] + '=' + Math.round(r[1]) + 's').join(' | ')); } else n('Function seconds', ft.err);
  const ai = await ts('aiplatform.googleapis.com/publisher/online_serving/model_invocation_count', 'resource.label.model_user_id', false);
  if (ai.err) n('Vertex AI calls', ai.err); else n('Vertex AI calls', ai.s.map((s) => (s.resource.labels.model_user_id || '?') + '=' + s.points.reduce((a, p) => a + val(p), 0)).join(' | ') || 0);
  const ob = await ts('storage.googleapis.com/network/sent_bytes_count', null, false); if (!ob.err) n('Storage egress MB', Math.round((ob.s[0] ? ob.s[0].points.reduce((a, p) => a + val(p), 0) : 0) / 1e6));
  for (const loc of ['europe-west1', 'us-central1', 'europe']) {
    const r = await fetch(`https://artifactregistry.googleapis.com/v1/projects/${P}/locations/${loc}/repositories`, { headers: H }); const j = await r.json().catch(() => ({}));
    if (!r.ok) { n('Artifact Registry ' + loc, r.status); continue; }
    for (const rp of j.repositories || []) n('Artifact repo ' + rp.name.split('/').pop() + ' @' + loc, Math.round((+rp.sizeBytes || 0) / 1e6) + ' MB');
  }
  for (const loc of ['global', 'europe-west1']) {
    const r = await fetch(`https://cloudbuild.googleapis.com/v1/projects/${P}/locations/${loc}/builds?pageSize=500&filter=${encodeURIComponent('create_time>"2026-12-01T00:00:00Z"')}`, { headers: H }); const j = await r.json().catch(() => ({}));
    if (!r.ok) { n('Cloud Build ' + loc, r.status); continue; }
    const b = j.builds || []; const sec = b.reduce((a, x) => a + (x.startTime && x.finishTime ? (Date.parse(x.finishTime) - Date.parse(x.startTime)) / 1000 : 0), 0);
    n('Cloud Build ' + loc, b.length + ' builds' + (j.nextPageToken ? '+' : '') + ', ' + Math.round(sec / 60) + ' build-minutes');
  }
})().then(() => setTimeout(() => process.exit(0), 15000), (e) => { n('ERROR', String(e.message || e).slice(0, 200)); process.exit(1); });
// collection sizes (count aggregation, cheap)
(async () => {
  const db = admin.firestore();
  for (const c of ['bookings', 'groups', 'hk', 'waChats', 'leads', 'quotes', 'employees', 'optimaHkQueue', 'campaigns', 'agentLog', 'shifts']) {
    try { const r = await db.collection(c).count().get(); n('Docs ' + c, r.data().count); } catch (e) { n('Docs ' + c, 'err'); }
  }
  for (const h of ['main', 'hezj3h4cj', 'h9xtmhzkm', 'hq4tapo0a']) {
    const r = await db.collection('bookings').where('hotel', '==', h).count().get(); const g = await db.collection('groups').where('hotel', '==', h).count().get();
    n('Hotel ' + h, 'bookings ' + r.data().count + ' groups ' + g.data().count);
  }
})();
