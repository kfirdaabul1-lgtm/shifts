'use strict';
/* the world around the camp: 19x19 districts, revealed by scouting. Everything is generated from the district's position. */
const WRAD=9, RING_EVERY=55, GOAL_NIGHT=500;
const openRing=n=>Math.min(WRAD,2+Math.floor(n/RING_EVERY));
const ringNight=r=>r<=2?1:(r-2)*RING_EVERY;
const ring=(i,j)=>Math.max(Math.abs(i),Math.abs(j));
const hsh=(a,b,c)=>{const s=Math.sin(a*127.1+b*311.7+c*74.7+19.19)*43758.5453;return s-Math.floor(s)};
const SITE={
  mart:{ic:'🏪',n:['מכולת נטושה','סופרמרקט','קיוסק שכונתי'],food:14,water:10,mat:3,sur:1,risk:0},
  houses:{ic:'🏘️',n:['שכונת מגורים','בניין דירות','בתי שיכון'],food:8,water:8,mat:16,sur:2,risk:0},
  gas:{ic:'⛽',n:['תחנת דלק','מוסך'],food:3,water:8,mat:8,fuel:8,sur:1,risk:.5},
  water:{ic:'💧',n:['מאגר מים','מגדל מים'],water:34,risk:.3},
  lumber:{ic:'🪵',n:['מחסן עצים','מנסרה'],mat:48,risk:.3},
  factory:{ic:'🏭',n:['מפעל','מחסן בניין'],mat:58,fuel:3,sur:1,risk:1},
  school:{ic:'🏫',n:['בית ספר','מתנ"ס'],food:14,water:12,mat:18,sur:3,risk:.8},
  police:{ic:'🚓',n:['תחנת משטרה'],mat:18,gear:1,sur:2,risk:1.6},
  farm:{ic:'🚜',n:['חווה חקלאית','מטע'],food:40,water:16,mat:8,sur:2,risk:.6},
  hospital:{ic:'🏥',n:['בית חולים','מרפאה אזורית'],food:12,water:26,mat:16,sur:4,risk:1.8},
  mall:{ic:'🏬',n:['קניון','מרכז מסחרי'],food:36,water:30,mat:34,fuel:4,sur:3,risk:1.8},
  camp:{ic:'⛺',n:['מחנה פליטים'],food:20,water:20,mat:10,sur:6,risk:1.2},
  army:{ic:'🪖',n:['בסיס צבאי','מחסן חירום'],food:30,water:26,mat:50,fuel:8,gear:3,sur:2,risk:2.4},
  part:{ic:'📦',n:['חלק למשדר'],mat:20,risk:2,part:1},
  station:{ic:'📡',n:['תחנת השידור'],food:20,water:20,mat:30,sur:2,risk:2,goal:1},
};
const DIST={res:{col:'#7d7a63',t:['houses','houses','mart','school','mart']},com:{col:'#76746e',t:['mart','mall','police','gas','hospital']},ind:{col:'#6c6a62',t:['factory','lumber','gas','factory','army']},
  farm:{col:'#8a8550',t:['farm','farm','water','lumber']},forest:{col:'#3f5a33',t:['lumber','lumber','camp','water']},park:{col:'#577a40',t:['camp','water','school']},river:{col:'#35637d',t:[]}};
const riverAt=j=>Math.round(3+Math.sin(j*.55)*1.3);
function district(i,j){if(!i&&!j)return'res';if(i===riverAt(j))return'river';const n=hsh(i,j,1);return n<.3?'res':n<.45?'com':n<.6?'ind':n<.74?'farm':n<.9?'forest':'park'}
/* the five transmitter parts, one further out than the other, and the station at the edge */
const PARTS=[4,5,6,7,8].map((r,k)=>{for(let t=0;;t++){const side=(k+t)%4,a=Math.round((hsh(k,t,5)*2-1)*r),p=side===0?[a,-r]:side===1?[r,a]:side===2?[a,r]:[-r,a];if(district(...p)!=='river')return p}});
const STATION=[-6,-WRAD];
const sectorKey=(i,j)=>i+','+j;
const SC={};
function sitesIn(i,j){const key=sectorKey(i,j);if(SC[key])return SC[key];
  const d=district(i,j),types=DIST[d].t,out=[];
  if(!i&&!j)out.push('mart','houses');
  else if(types.length){const n=hsh(i,j,2)<.18?0:hsh(i,j,2)<.72?1:2;for(let k=0;k<n;k++){let t=types[(hsh(i,j,3+k)*types.length)|0];if((t==='army'&&ring(i,j)<4)||(t==='mall'&&ring(i,j)<3)||(t==='hospital'&&ring(i,j)<3))t=types[0];out.push(t)}}
  if(PARTS.some(p=>p[0]===i&&p[1]===j))out.push('part');
  if(i===STATION[0]&&j===STATION[1])out.push('station');
  const spots=[[.3,.34],[.7,.66],[.68,.3],[.32,.7]];
  return SC[key]=out.map((type,k)=>{const b=SITE[type],r=ring(i,j),m=1+r*.13,off=(hsh(i,j,9)*4)|0,[u,v]=!i&&!j?[[.22,.3],[.8,.72]][k]:spots[(k+off)%4];
    const q={id:`${i},${j},${k}`,type,i,j,u,v,ic:b.ic,n:b.n[(hsh(i,j,11+k)*b.n.length)|0],r:Math.max(1,Math.min(9,Math.round(.8+r*.75+b.risk))),t:Math.round(14+r*5+b.risk*4),sur:b.sur||0,gear:b.gear||0,part:b.part,goal:b.goal};
    for(const x of['food','water','mat','fuel'])q[x]=Math.round((b[x]||0)*m);return q})}
function siteById(id){const[i,j,k]=id.split(',').map(Number);return sitesIn(i,j)[k]}
const scoutInfo=(i,j)=>({id:sectorKey(i,j),i,j,n:'שטח לא מוכר',r:Math.max(1,Math.round(.6+ring(i,j)*.7)),t:8+ring(i,j)*3});
const explored=(i,j)=>!!S.map[sectorKey(i,j)];
const canScout=(i,j)=>Math.abs(i)<=WRAD&&Math.abs(j)<=WRAD&&!explored(i,j)&&ring(i,j)<=openRing(S.day)&&(explored(i+1,j)||explored(i-1,j)||explored(i,j+1)||explored(i,j-1));

/* ---------- the map ---------- */
const MV={x:0,y:0,z:92,sel:null};
const mapXY=(wx,wy,w,h)=>[w/2+(wx-MV.x)*MV.z,h/2+(wy-MV.y)*MV.z];
function drawSector(m,i,j,x,y,z){
  const d=district(i,j),R=k=>hsh(i,j,20+k),known=explored(i,j);
  m.fillStyle=DIST[d].col;m.fillRect(x,y,z+1,z+1);
  const rect=(u,v,w,h,c)=>{m.fillStyle=c;m.fillRect(x+u*z,y+v*z,w*z,h*z)};
  const dot=(u,v,r,c)=>{m.fillStyle=c;m.beginPath();m.arc(x+u*z,y+v*z,r*z,0,TAU);m.fill()};
  const house=(u,v,w,h,c)=>{rect(u+.012,v+.014,w,h,'#00000055');rect(u,v,w,h,c);rect(u,v,w,h/2,'#ffffff22')};
  if(d==='res')for(let a=0;a<4;a++)for(let b=0;b<4;b++){if(R(a*4+b)<.16)continue;house(.11+a*.21,.11+b*.21,.1+R(a+b*7)*.05,.1+R(a*5+b)*.05,['#a1493a','#8d5a44','#9b6b52','#7b4a3f','#b0725a'][(R(a*3+b)*5)|0])}
  else if(d==='com')for(let a=0;a<3;a++)for(let b=0;b<3;b++){house(.1+a*.29,.1+b*.29,.17+R(a+b*5)*.08,.17+R(a*7+b)*.08,['#8f9296','#a7a39a','#6f7a86','#b5a58c'][(R(a*3+b)*4)|0]);if(R(a+b+30)<.5)rect(.14+a*.29,.14+b*.29,.05,.04,'#3c4247')}
  else if(d==='ind'){for(let a=0;a<2;a++)for(let b=0;b<2;b++){house(.1+a*.43,.1+b*.43,.33,.22+R(a+b)*.1,['#70808c','#8b8478','#5f6b63'][(R(a*2+b)*3)|0]);for(let k=0;k<3;k++)rect(.12+a*.43+k*.11,.1+b*.43,.02,.22,'#00000030')}dot(.82,.84,.05,'#c9c6bd');dot(.7,.86,.04,'#b5482f')}
  else if(d==='farm')for(let a=0;a<2;a++)for(let b=0;b<2;b++){const c=['#a99a45','#6f8f3c','#8a6b3c','#b7a95a'][(R(a*2+b)*4)|0];rect(.06+a*.46,.06+b*.46,.42,.42,c);for(let k=0;k<7;k++)rect(.06+a*.46,.08+b*.46+k*.058,.42,.014,'#00000030');if(R(a+b+9)<.3)house(.09+a*.46,.09+b*.46,.1,.08,'#8a3b2f')}
  else if(d==='forest')for(let k=0;k<46;k++){const u=.05+R(k)*.9,v=.05+R(k+60)*.9;dot(u+.012,v+.015,.045,'#00000040');dot(u,v,.038+R(k+9)*.02,['#2d4a26','#3b5e2f','#48702f'][k%3])}
  else if(d==='park'){rect(.47,0,.06,1,'#b9a87c');rect(0,.47,1,.06,'#b9a87c');dot(.72,.74,.14,'#3f7a94');for(let k=0;k<20;k++)dot(.06+R(k)*.88,.06+R(k+40)*.88,.03,'#35602c')}
  else{for(let k=0;k<6;k++)rect(.1+R(k)*.6,.1+k*.14,.2,.012,'#ffffff30');rect(0,.47,1,.07,'#8c887b');rect(0,.47,1,.012,'#d8d4c4')}
  if(d!=='river'){m.strokeStyle='#4a4946';m.lineWidth=Math.max(2,z*.055);m.strokeRect(x,y,z,z);if(z>60){m.strokeStyle='#d9cf9c80';m.lineWidth=1;m.setLineDash([z*.06,z*.05]);m.strokeRect(x,y,z,z);m.setLineDash([])}}
  if(!known){m.fillStyle=ring(i,j)>openRing(S.day)?'#0c0f0df4':'#10150fe0';m.fillRect(x,y,z+1,z+1)}}
function drawMap(){
  const c=$('map');if(!c)return;const w=c.clientWidth||340,h=c.clientHeight||320,d=Math.min(devicePixelRatio||1,2);
  if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=w*d;c.height=h*d}
  const m=c.getContext('2d');m.setTransform(d,0,0,d,0,0);m.fillStyle='#0c0f0d';m.fillRect(0,0,w,h);
  const z=MV.z,i0=Math.floor(MV.x-w/z/2),i1=Math.ceil(MV.x+w/z/2),j0=Math.floor(MV.y-h/z/2),j1=Math.ceil(MV.y+h/z/2),vis=[];
  for(let i=Math.max(-WRAD,i0);i<=Math.min(WRAD,i1);i++)for(let j=Math.max(-WRAD,j0);j<=Math.min(WRAD,j1);j++){const[x,y]=mapXY(i-.5,j-.5,w,h);drawSector(m,i,j,x,y,z);vis.push([i,j,x,y])}
  m.textAlign='center';m.textBaseline='middle';
  for(const[i,j,x,y]of vis){
    if(canScout(i,j)){m.strokeStyle='#e0b450';m.lineWidth=1.5;m.setLineDash([5,4]);m.strokeRect(x+4,y+4,z-8,z-8);m.setLineDash([]);m.fillStyle='#e0b450';m.font=`bold ${z*.3|0}px system-ui`;m.fillText('?',x+z/2,y+z/2)}
    if(!explored(i,j)){const part=PARTS.some(p=>p[0]===i&&p[1]===j),st=i===STATION[0]&&j===STATION[1];if(part||st){m.font=`${z*.34|0}px system-ui`;m.globalAlpha=.75;m.fillText(st?'📡':'📦',x+z/2,y+z*(canScout(i,j)?.76:.5));m.globalAlpha=1}}
    if(MV.sel===sectorKey(i,j)){m.strokeStyle='#fff';m.lineWidth=2.5;m.strokeRect(x+2,y+2,z-4,z-4)}}
  /* the border of what can be reached tonight */
  const or=openRing(S.day);if(or<WRAD){const[x,y]=mapXY(-or-.5,-or-.5,w,h),s=(or*2+1)*z;m.strokeStyle='#c0503d';m.lineWidth=2;m.setLineDash([9,6]);m.strokeRect(x,y,s,s);m.setLineDash([]);m.font='bold 11px system-ui';m.fillStyle='#ff8a75';m.fillText(`🔒 האזור הבא נפתח בלילה ${ringNight(or+1)}`,x+s/2,y-9)}
  const pin=(x,y,ic,name,col,sel)=>{const r=Math.max(9,Math.min(17,z*.17));m.fillStyle='#0008';m.beginPath();m.arc(x+1.5,y+2,r,0,TAU);m.fill();m.fillStyle=col;m.beginPath();m.arc(x,y,r,0,TAU);m.fill();m.strokeStyle=sel?'#fff':'#00000080';m.lineWidth=sel?3:1.5;m.stroke();m.font=`${r*1.15|0}px system-ui`;m.fillStyle='#fff';m.fillText(ic,x,y+1);
    if(z>=72&&name){m.font='bold 10px system-ui';m.strokeStyle='#000c';m.lineWidth=3;m.strokeText(name,x,y+r+8);m.fillText(name,x,y+r+8)}};
  for(const[i,j,x,y]of vis){if(!explored(i,j))continue;for(const q of sitesIn(i,j))pin(x+q.u*z,y+q.v*z,q.ic,q.n,q.goal||q.part?'#7a4fb0':S.visits[q.id]?'#4f6b3c':'#b4552d',MV.sel===q.id)}
  const[hx,hy]=mapXY(0,0,w,h);
  for(const t of S.trips){const g0=t.kind==='scout'?t.ref.split(',').map(Number):(q=>[q.i+q.u-.5,q.j+q.v-.5])(siteById(t.ref)),[tx,ty]=mapXY(g0[0],g0[1],w,h);
    m.strokeStyle='#ffd97a';m.lineWidth=2;m.setLineDash([5,5]);m.beginPath();m.moveTo(hx,hy);m.lineTo(tx,hy);m.lineTo(tx,ty);m.stroke();m.setLineDash([]);
    const k=1-t.left/t.dur,q=k<.5?k*2:2-k*2,L1=Math.abs(tx-hx),L2=Math.abs(ty-hy),p=q*(L1+L2||1),px=p<L1?hx+(tx-hx)*p/(L1||1):tx,py=p<L1?hy:hy+(ty-hy)*(p-L1)/(L2||1);m.font='17px system-ui';m.fillStyle='#fff';m.fillText(t.car?'🚗':t.hero?'🦸':'🚶',px,py)}
  pin(hx,hy,'⛪','המחנה','#e0b450')}
function mapClick(px,py){
  const c=$('map'),w=c.clientWidth,h=c.clientHeight,wx=(px-w/2)/MV.z+MV.x,wy=(py-h/2)/MV.z+MV.y,i=Math.floor(wx+.5),j=Math.floor(wy+.5);
  if(Math.abs(i)>WRAD||Math.abs(j)>WRAD)return;
  if(explored(i,j)){let best=null,bd=30*30;for(const q of sitesIn(i,j)){const[x,y]=mapXY(q.i+q.u-.5,q.j+q.v-.5,w,h),d=(x-px)**2+(y-py)**2;if(d<bd){bd=d;best=q}}MV.sel=best?best.id:sectorKey(i,j)}
  else MV.sel=sectorKey(i,j);
  team=Math.max(1,Math.ceil(freeCount()/3));render();const l=$('loc');if(l)l.scrollIntoView({block:'nearest',behavior:'smooth'})}
const clampView=()=>{MV.x=clamp(MV.x,-WRAD,WRAD);MV.y=clamp(MV.y,-WRAD,WRAD);MV.z=clamp(MV.z,30,170)};
function bindMap(c){
  const pts=new Map();let moved=0,pinch=0;
  c.addEventListener('pointerdown',e=>{try{c.setPointerCapture(e.pointerId)}catch(_){}if(!pts.size)moved=0;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const[a,b]=[...pts.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);moved=99}});
  c.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
    if(pts.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved>8){MV.x-=dx/MV.z;MV.y-=dy/MV.z}}else{const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)MV.z*=d/pinch;pinch=d}clampView();drawMap()});
  const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(e.type==='pointerup'&&!pts.size&&moved<=8){audio();const r=c.getBoundingClientRect();mapClick(e.clientX-r.left,e.clientY-r.top)}};
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  c.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
  c.addEventListener('wheel',e=>{e.preventDefault();MV.z*=e.deltaY<0?1.15:.87;clampView();drawMap()},{passive:false})}
