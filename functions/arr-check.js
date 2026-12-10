// Reception arrivals/departures check (Dec 10): READ ONLY, counts only — no names, phones or keys (public logs).
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'hotel-shifts' });
const db = admin.firestore();
const note = (t, m) => console.log(`::notice title=${t}::${String(m).slice(0, 1800)}`);
const HID = process.env.HID || 'hezj3h4cj';
const T = process.env.DAY || new Date(Date.now() + 2 * 36e5).toISOString().slice(0, 10);
const N = (v) => String(v || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const nR = (b) => Math.max(1, (b.rooms || []).length);
const segs = (g) => (Array.isArray(g.segs) && g.segs.length > 1 ? g.segs : [{ ci: g.ci, co: g.co }]);
(async () => {
  const bq = await db.collection('bookings').where('hotel', '==', HID).get();
  const gq = await db.collection('groups').where('hotel', '==', HID).get();
  const B = bq.docs.map((d) => ({ id: d.id, ...d.data() })), live = B.filter((b) => b.status !== 'cancelled');
  const opt = live.filter((b) => b.src === 'optima'), maxSnap = Math.max(0, ...B.filter((b) => b.src === 'optima').map((b) => +b.optSnap || 0));
  const optKey = new Set(opt.map((b) => N(b.guest) + '|' + b.ci + '|' + b.co)), optGuest = new Set(opt.map((b) => N(b.guest)));
  const optGrp = new Set(opt.filter((b) => b.group).map((b) => N(b.group)));
  const fc = (await db.doc('optima220/' + HID).get()).data() || {}, o = (fc.days || {})[T] || {};
  note('optima220', `day ${T} · fcAt ${fc.fcAt ? new Date(fc.fcAt).toISOString() : '-'} · Optima arr ${o.arr ? o.arr.o : '-'} dep ${o.dep ? o.dep.o : '-'} · app10days arr ${o.arr ? o.arr.a : '-'} dep ${o.dep ? o.dep.a : '-'}`);
  for (const [k, f] of [['arr', 'ci'], ['dep', 'co']]) {
    const bs = live.filter((b) => b[f] === T), c = { bookings: bs.length, rooms: 0, bySrc: {}, roomsBySrc: {},
      optRooms: 0, optGroupRooms: 0, optLinesOwnDateOther: 0, optLinesStayCancelled: 0, optStale: 0, optStaleRooms: 0,
      dupSameGuestDates: 0, dupRooms: 0, nonOptGuestInOptimaOtherDates: 0, nonOptNoOptimaMatch: 0, nonOptNoMatchRooms: 0 };
    for (const b of bs) {
      const r = nR(b), s = b.src || b.by || 'mail'; c.rooms += r; c.bySrc[s] = (c.bySrc[s] || 0) + 1; c.roomsBySrc[s] = (c.roomsBySrc[s] || 0) + r;
      if (b.src === 'optima') {
        c.optRooms += r; if (b.group) c.optGroupRooms += r;
        (b.rooms || []).forEach((l) => { if ((l[f] || b[f]) !== T) c.optLinesOwnDateOther++; if (l.stay === 'cancelled') c.optLinesStayCancelled++; });
        if (maxSnap && (+b.optSnap || 0) < maxSnap - 26 * 36e5) { c.optStale++; c.optStaleRooms += r; }
      } else if (optKey.has(N(b.guest) + '|' + b.ci + '|' + b.co)) { c.dupSameGuestDates++; c.dupRooms += r; }
      else if (optGuest.has(N(b.guest))) c.nonOptGuestInOptimaOtherDates++;
      else { c.nonOptNoOptimaMatch++; c.nonOptNoMatchRooms += r; }
    }
    const G = gq.docs.map((d) => d.data()).filter((g) => ['confirmed', 'option'].includes(g.status) && segs(g).some((z) => z[f] === T));
    const gl = G.filter((g) => (g.optimaGroup && optGrp.has(N(g.optimaGroup))) || optGrp.has(N(g.name)));
    c.groups = G.length; c.groupRooms = G.reduce((a, g) => a + (+g.rooms || 0), 0);
    c.groupsWithOptimaBookings = gl.length; c.groupRoomsDoubled = gl.reduce((a, g) => a + (+g.rooms || 0), 0);
    c.groupsNoRooms = G.filter((g) => !(+g.rooms)).length;
    c.cardTotal = c.rooms + c.groupRooms;
    note(k + ' ' + T, JSON.stringify(c));
  }
  note('optima export', `max optSnap ${maxSnap ? new Date(maxSnap).toISOString() : '-'} · optima bookings live ${opt.length} · cancelled ${B.filter((b) => b.status === 'cancelled').length}`);
})().catch((e) => { note('error', e.message); process.exit(1); });
