const admin = require('firebase-admin'); admin.initializeApp(); const db = admin.firestore();
(async () => { const h = 'hezj3h4cj', day = ((await db.doc('hkday/' + h).get()).data() || {}).date;
  const c = (await db.doc('hk/' + h + '__' + day).get()).data() || {}; const r = '429';
  console.log('::notice::day ' + day + ' clean ' + (c.clean||{})[r] + ' occ ' + (c.occ||{})[r] + ' occBy ' + JSON.stringify((c.occBy||{})[r]||'').slice(0,40) + ' bkSrc ' + ((c.bkSrc||{})[r]?'yes':'no') + ' grp ' + !!(c.grp||{})[r]);
  const all = (await db.collection('hk').where('hotel','==',h).get()).docs.find(d=>d.id.endsWith(day));
  const occ = c.occ||{}; const resRooms = Object.keys(occ).filter(k=>String(occ[k]).includes('res'));
  console.log('::notice::res rooms ' + resRooms.length + ': ' + resRooms.join(' '));
  if ((c.bkSrc||{})[r]) { const b = (await db.doc('bookings/' + c.bkSrc[r]).get()).data() || {}; const l = (b.rooms||[]).find(x=>String(x.room)===r)||{};
    console.log('::notice::booking src ' + (b.src||'') + ' stay ' + (b.stay||'') + ' line stay ' + (l.stay||'') + ' ci ' + (l.ci||b.ci) + ' optSnap ' + (b.optSnap?new Date(b.optSnap).toISOString():'')); }
  const bs = (await db.collection('bookings').where('hotel','==',h).get()).docs.map(d=>({id:d.id,...d.data()})).filter(b=>(b.rooms||[]).some(l=>String(l.room)===r) && b.status!=='cancelled' && (b.co||'')>=day);
  bs.forEach(b=>{ const l=(b.rooms||[]).find(x=>String(x.room)===r)||{}; console.log('::notice::bk '+b.src+' stay '+(b.stay||'')+'/'+(l.stay||'')+' ci '+(l.ci||b.ci)+' co '+(l.co||b.co)+' grp '+!!b.group); });
  const gs = (await db.collection('groups').where('hotel','==',h).get()).docs.map(d=>d.data()).filter(g=>String(g.guideRooms||'').split(/\s+/).includes(r) && (g.co||'')>=day);
  gs.forEach(g=>console.log('::notice::group ci '+g.ci+' co '+g.co+' ciAt '+(g.ciAt?'yes':'no')+' status '+g.status));
})().catch(e=>{console.log('::error::'+e.message);process.exit(1)});
