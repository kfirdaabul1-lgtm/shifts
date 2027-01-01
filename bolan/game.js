'use strict';
const $=id=>document.getElementById(id);
const T=THREE;
const renderer=new T.WebGLRenderer({canvas:$('c'),antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();scene.background=new T.Color('#8fd8ff');
const camera=new T.PerspectiveCamera(45,1,.5,300);
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
scene.add(new T.HemisphereLight(0xffffff,0x8090b0,.75));
const sun=new T.DirectionalLight(0xfff2d8,.65);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun,sun.target);

/* ---------- models: each item is one merged geometry with vertex colours ---------- */
const B=(w,h,d)=>new T.BoxGeometry(w,h,d),S=(r,a=16,b=12)=>new T.SphereGeometry(r,a,b),
  C=(a,b,h,n=18)=>new T.CylinderGeometry(a,b,h,n),K=(r,h,n=16)=>new T.ConeGeometry(r,h,n),O=(r,t)=>new T.TorusGeometry(r,t,10,22);
function P(g,col,x=0,y=0,z=0,o={}){if(o.s)g.scale(...o.s);if(o.rx)g.rotateX(o.rx);if(o.rz)g.rotateZ(o.rz);if(o.ry)g.rotateY(o.ry);g.translate(x,y,z);return [g,col]}
function merge(parts){const pos=[],nor=[],col=[];for(const [g0,c] of parts){const g=g0.index?g0.toNonIndexed():g0,k=new T.Color(c),p=g.attributes.position.array,n=g.attributes.normal.array;
  for(let i=0;i<p.length;i++){pos.push(p[i]);nor.push(n[i])}for(let i=0;i<p.length/3;i++)col.push(k.r,k.g,k.b)}
  const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.setAttribute('normal',new T.Float32BufferAttribute(nor,3));m.setAttribute('color',new T.Float32BufferAttribute(col,3));m.computeBoundingSphere();return m}
const H=Math.PI/2;
const wheels=(x,z,r,w)=>[[-x,-z],[x,-z],[-x,z],[x,z]].map(([a,b])=>P(C(r,r,w),'#2b2f38',a,r,b,{rx:H}));
/* r = footprint radius (what the hole must beat), v = growth value */
const ITEMS={
 candy:{n:'סוכריה',r:.28,v:1,m:()=>[P(S(.2),'#ff4f8b',0,.2,0),P(K(.13,.2),'#ffd23f',-.28,.2,0,{rz:-H}),P(K(.13,.2),'#ffd23f',.28,.2,0,{rz:H})]},
 cherry:{n:'דובדבן',r:.3,v:1,m:()=>[P(S(.18),'#d71f3b',-.14,.18,0),P(S(.18),'#d71f3b',.15,.18,.05),P(C(.025,.025,.4),'#3f8f2f',-.07,.45,0,{rz:-.4}),P(C(.025,.025,.4),'#3f8f2f',.08,.45,0,{rz:.4})]},
 apple:{n:'תפוח',r:.36,v:2,m:()=>[P(S(.34),'#e8322d',0,.32,0,{s:[1,.92,1]}),P(C(.035,.035,.22),'#6b4526',0,.7,0),P(S(.12),'#48b13a',.13,.7,0,{s:[1,.25,.6]})]},
 donut:{n:'דונאט',r:.48,v:2,m:()=>[P(O(.3,.16),'#e0a25a',0,.16,0,{rx:H}),P(O(.3,.14),'#ff6fb5',0,.24,0,{rx:H}),P(B(.1,.04,.04),'#fff',.3,.39,0),P(B(.04,.04,.1),'#5ad1ff',-.27,.39,.1),P(B(.1,.04,.04),'#ffe14d',0,.39,-.3)]},
 ball:{n:'כדורסל',r:.46,v:3,m:()=>[P(S(.45),'#f28023',0,.45,0),P(O(.452,.018),'#222',0,.45,0),P(O(.452,.018),'#222',0,.45,0,{ry:H}),P(O(.452,.018),'#222',0,.45,0,{rx:H})]},
 melon:{n:'אבטיח',r:.62,v:4,m:()=>[P(S(.55),'#2f9e44',0,.46,0,{s:[1.15,.85,.85]}),...[-.3,0,.3].map(x=>P(O(Math.sqrt(.3025-x*x*.75)*.86,.035),'#14622a',x*1.1,.46,0,{ry:H}))]},
 cake:{n:'עוגה',r:.68,v:5,m:()=>[P(C(.65,.65,.32),'#8a4b2a',0,.16,0),P(C(.66,.66,.1),'#fff3e0',0,.37,0),P(C(.45,.45,.3),'#ff9ec4',0,.55,0),P(S(.13),'#d71f3b',0,.8,0),P(C(.04,.04,.28),'#5ad1ff',.25,.84,0),P(K(.06,.12),'#ffb21a',.25,1.04,0)]},
 cone:{n:'קונוס',r:.5,v:3,m:()=>[P(B(.8,.08,.8),'#33363d',0,.04,0),P(K(.3,.95),'#ff6a1f',0,.55,0),P(C(.15,.2,.16),'#fff',0,.55,0)]},
 bin:{n:'פח',r:.55,v:4,m:()=>[P(C(.48,.4,.9),'#2a9d8f',0,.45,0),P(C(.55,.55,.12),'#1c6f66',0,.96,0),P(B(.25,.1,.12),'#123f3a',0,1.07,0)]},
 flower:{n:'עציץ',r:.55,v:3,m:()=>[P(C(.4,.28,.42),'#c66a3d',0,.21,0),P(S(.34),'#3fa34d',0,.6,0),P(S(.13),'#ff4f8b',.22,.86,.1),P(S(.13),'#ffd23f',-.2,.84,-.08),P(S(.13),'#b56cff',0,.9,-.15)]},
 bench:{n:'ספסל',r:.95,v:7,m:()=>[P(B(1.8,.12,.6),'#b5773d',0,.5,0),P(B(1.8,.4,.1),'#b5773d',0,.86,-.3),...[-.75,.75].map(x=>P(B(.12,.5,.55),'#39414d',x,.25,0))]},
 tree:{n:'עץ',r:1,v:9,m:()=>[P(C(.2,.28,1),'#8a5a33',0,.5,0),P(S(.85),'#37a853',0,1.55,0),P(S(.6),'#4cc264',.35,2.15,.1),P(S(.5),'#2f9447',-.5,1.9,0)]},
 scooter:{n:'קטנוע',r:.8,v:7,m:()=>[...[-.5,.5].map(x=>P(O(.22,.09),'#222',x,.3,0)),P(B(.8,.22,.32),'#ff5a5f',-.05,.5,0),P(B(.5,.14,.34),'#222',-.25,.68,0),P(C(.06,.06,.8),'#9aa4b2',.45,.72,0,{rz:.25}),P(B(.1,.08,.6),'#222',.35,1.14,0)]},
 car:{n:'מכונית',r:1.25,v:14,c:['#e63946','#ffd23f','#3a86ff','#fb8500'],m:c=>[P(B(2.2,.55,1.15),c,0,.58,0),P(B(1.15,.48,1.05),'#bfe6ff',-.15,1.08,0),P(B(1.2,.1,1.1),c,-.15,1.37,0),P(B(.08,.16,.9),'#fff7c2',1.12,.62,0),...wheels(.72,.58,.28,.2)]},
 truck:{n:'משאית גלידה',r:1.7,v:24,m:()=>[P(B(2,1.45,1.5),'#fff',-.4,1.2,0),P(B(.9,1.05,1.45),'#ff7ab6',1.08,1,0),P(B(.5,.45,1.47),'#bfe6ff',1.32,1.2,0),P(B(2.02,.25,1.52),'#5ad1ff',-.4,1.1,0),P(K(.28,.7),'#e0a25a',-.5,2.15,0,{rx:Math.PI}),P(S(.34),'#ff9ec4',-.5,2.62,0),...wheels(1,.75,.34,.25)]},
 house:{n:'בית',r:2.3,v:45,c:['#ffd9a0','#c8e7ff','#ffc2c2','#d6f5c1'],m:c=>[P(B(2.8,2,2.6),c,0,1,0),P(K(2.35,1.4,4),'#c8452f',0,2.7,0,{ry:H/2}),P(B(.65,1.05,.1),'#8a5a33',0,.52,1.32),...[-.85,.85].map(x=>P(B(.55,.55,.1),'#5fb8ff',x,1.25,1.32)),P(B(.35,.9,.35),'#9b4a3a',.8,3,-.4)]},
 tower:{n:'מגדל',r:2.9,v:80,c:['#8fa8ff','#ffb26b','#7fd8c4'],m:c=>[P(B(3.4,6,3.4),c,0,3,0),P(B(3.6,.35,3.6),'#eef3ff',0,6.15,0),P(C(.7,.7,.7),'#9aa4b2',0,6.6,0),...[1,2,3,4,5].map(y=>P(B(3.45,.45,2.6),'#25466f',0,y,0)),...[1,2,3,4,5].map(y=>P(B(2.6,.45,3.45),'#25466f',0,y,0))]},
 bomb:{n:'פצצה',r:.6,v:0,m:()=>[P(S(.5),'#222631',0,.5,0),P(C(.16,.16,.18),'#6b7280',0,1.02,0),P(C(.035,.035,.3),'#c9a36a',.06,1.22,0,{rz:-.4}),P(S(.11),'#ff3b1f',.14,1.38,0)]},
};
const mat=new T.MeshLambertMaterial({vertexColors:true});
const geoCache={};
const geo=(k,i=0)=>geoCache[k+i]||(geoCache[k+i]=merge(ITEMS[k].m(ITEMS[k].c&&ITEMS[k].c[i])));

/* small pictures of the items for the mission bar */
const icons={};
function icon(k){if(icons[k])return icons[k];
  const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(96,96);
  const s=new T.Scene();s.add(new T.HemisphereLight(0xffffff,0x8090b0,.8));const d=new T.DirectionalLight(0xffffff,.6);d.position.set(3,6,5);s.add(d);
  for(const key in ITEMS){const m=new T.Mesh(geo(key),mat);m.rotation.y=-.5;s.add(m);const b=new T.Box3().setFromObject(m),c=b.getCenter(new T.Vector3()),R=b.getSize(new T.Vector3()).length()/2;
    const cam=new T.PerspectiveCamera(30,1,.1,100);cam.position.set(0,R*1.35,R*2.4).add(c);cam.lookAt(c);r.render(s,cam);icons[key]=r.domElement.toDataURL();s.remove(m)}
  r.dispose();r.forceContextLoss();return icons[k]}

/* ---------- ground with a real opening + the shaft below it ---------- */
const holeU={value:new T.Vector3(0,0,1)};
let ground,walls;
function groundTex(theme){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=theme[0];g.fillRect(0,0,256,256);
  g.fillStyle=theme[1];g.fillRect(0,0,128,128);g.fillRect(128,128,128,128);for(let i=0;i<700;i++){g.fillStyle=i%2?'#ffffff14':'#0000000d';g.fillRect(Math.random()*256,Math.random()*256,3,3)}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t}
function cutMaterial(opts){const m=new T.MeshLambertMaterial(opts);m.onBeforeCompile=s=>{s.uniforms.uHole=holeU;
  s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='uniform vec3 uHole;varying vec3 vW;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(distance(vW.xz,uHole.xy)<uHole.z)discard;')};return m}
const THEMES=[['#8ed06a','#83c660','#6f8f5a'],['#d9c9a8','#cfbd98','#a4906c'],['#a9b4c4','#9da8ba','#6d788c'],['#f3d99b','#ebcd88','#b89a5c'],['#bcd3ea','#b0c9e3','#7f9cbc'],['#c9a6e8','#bd98df','#8367a6']];
const PLACES=['הפארק','השוק','מרכז העיר','החוף','השלג','עיר הלילה'];
const rim=new T.Mesh(new T.RingGeometry(1,1.14,48),new T.MeshBasicMaterial({color:'#2fa8ff'}));rim.rotation.x=-H;rim.position.y=.02;scene.add(rim);
{const g=new T.CylinderGeometry(1,.82,1,48,8,true);const p=g.attributes.position,col=[];for(let i=0;i<p.count;i++){const t=p.getY(i)+.5;col.push(.02+.08*t**3,.03+.2*t**3,.08+.45*t**3)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.translate(0,-.5,0);walls=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide}));scene.add(walls)}
const floor=new T.Mesh(new T.CircleGeometry(.83,40),new T.MeshBasicMaterial({color:'#02040c'}));floor.rotation.x=-H;scene.add(floor);
let fence=[];
function buildArena(W,theme){if(ground){scene.remove(ground);ground.material.map.dispose();ground.material.dispose();ground.geometry.dispose()}
  fence.forEach(f=>scene.remove(f));fence=[];
  const tex=groundTex(theme);tex.repeat.set(W/5,W/5);
  ground=new T.Mesh(new T.PlaneGeometry(W*2,W*2),cutMaterial({map:tex}));ground.rotation.x=-H;ground.receiveShadow=true;scene.add(ground);
  const m=new T.MeshLambertMaterial({color:theme[2]});
  for(const [x,z,w,d] of [[0,-W-.5,W*2+2,1],[0,W+.5,W*2+2,1],[-W-.5,0,1,W*2],[W+.5,0,1,W*2]]){const f=new T.Mesh(B(w,1.2,d),m);f.position.set(x,.6,z);scene.add(f);fence.push(f)}}

/* ---------- levels ---------- */
const POOL=['candy','cherry','apple','donut','ball','cone','flower','melon','bin','cake','scooter','bench','tree','car','truck','house','tower'];
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const LEVELS=600,PER=50;
/* seconds a perfect automatic player needed for each level; the clock is a multiple of it */
const BOT=[11,14,11,12,14,16,18,18,16,17,11,18,12,14,16,15,25,16,15,17,14,23,13,29,17,19,16,18,16,30,19,12,14,26,21,17,17,28,18,19,17,18,19,19,29,30,36,18,28,20,29,14,27,16,19,25,21,17,19,29,18,43,38,29,34,18,36,29,19,21,56,24,15,20,18,24,20,23,45,56,26,40,31,36,20,32,34,44,53,33,25,54,33,39,19,40,35,31,31,30,32,36,22,33,36,19,66,32,33,43,20,34,42,45,46,39,44,20,58,21,31,35,32,49,41,34,32,19,22,70,44,19,57,25,59,36,68,42,32,44,33,30,25,72,35,48,25,28,33,21,52,75,24,42,47,52,34,23,47,26,32,51,50,94,52,38,58,68,39,39,38,62,59,49,32,54,41,41,36,84,61,56,51,59,53,57,46,38,51,50,57,40,45,63,37,37,59,51,65,40,67,35,58,24,68,83,53,62,62,65,71,38,51,31,87,94,73,62,58,69,66,64,64,89,84,90,65,61,79,90,48,38,100,30,52,55,63,56,44,75,54,99,100,75,75,74,73,77,98,63,56,78,50,108,89,67,62,79,44,71,65,67,68,72,62,59,79,90,40,46,41,75,70,65,80,52,113,105,82,71,77,64,74,63,114,97,71,72,89,66,74,78,75,108,47,77,53,111,53,95,86,111,96,93,79,92,108,80,115,47,41,158,93,177,98,126,140,94,191,152,114,102,109,60,79,128,106,96,83,131,80,147,151,95,128,122,134,158,148,144,109,135,91,82,128,121,71,115,157,96,99,143,165,82,106,110,77,160,148,128,110,174,163,126,85,164,78,128,93,143,119,113,95,95,114,129,196,97,129,102,125,129,110,88,147,69,129,141,113,50,126,177,132,112,109,90,114,117,124,134,163,89,136,194,116,115,149,107,124,111,134,255,112,164,92,157,118,136,127,181,131,99,57,95,140,163,158,95,192,165,133,129,146,123,117,116,146,184,115,84,177,139,113,131,116,134,184,143,215,161,96,138,126,132,122,167,124,191,126,156,104,131,129,98,128,109,147,112,160,103,128,214,87,181,116,143,110,178,114,168,111,103,142,187,127,136,129,145,164,133,167,144,170,149,209,80,98,113,138,181,114,129,126,161,183,138,180,168,223,105,224,152,129,165,126,113,141,168,98,146,128,129,171,183,95,129,118,113,162,169,90,213,141,166,84,134,98,164,221,97,205,91,122,128,107,125,155,166,93,104,143,168,152,141,134,113,201,136,77,151,110,117,167,183,109,81,138,166,147,121,192,81,177,100,330,134,106,112,172,158,180,119,128,107,96,128,120,172,148,94,146,123,43,162,116,184,182,191,102,180];
function levelDef(n){const R=rng(n*977),t=(n-1)/(LEVELS-1),top=Math.min(POOL.length-1,4+Math.floor((n-1)*.5));
  const avail=POOL.slice(0,top+1),goals=[],nG=n<4?1:n<25?2:n<220?3:4;
  /* mission items lean to the bigger half; late levels mix all sizes */
  const cand=n<60?avail.slice(Math.max(0,avail.length-8)):avail.slice(2);
  while(goals.length<nG){const k=cand[Math.floor(R()*cand.length)];if(goals.some(g=>g.k===k))continue;const r=ITEMS[k].r,m=1+t*.3;
    const c=r>2?1:r>1.1?2:r>.75?3:Math.min(7,4+Math.floor(n/50));goals.push({k,n:Math.round(c*m)})}
  const factor=(5-3.2*Math.sqrt(t))*(n%10?1:.9),time=Math.max(30,Math.ceil(((BOT[n-1]||40)*factor+8)/5)*5);
  return {n,avail,goals,time,W:Math.min(26,18+n*.04),bombs:n<6?0:Math.min(26,2+Math.floor(n/16)),penalty:n<300?10:15,
    drive:n<40?0:Math.min(3.5,1.2+n/200),bombMove:n<90?0:Math.min(3,.8+n/220),run:n<200?0:Math.min(2.4,.6+(n-200)/220),
    theme:Math.floor((n-1)/PER)%6,seed:n*977}}

/* ---------- state ---------- */
let items=[],L=null,state='menu',hole={x:0,z:0,r:1,pts:0},timeLeft=0,got=[],boosts={},magnetT=0,shake=0,tSec=0;
const START_R=.42;
const radiusFor=p=>Math.min(5,START_R+.17*Math.sqrt(p));
function addItem(k,x,z,R){const it=ITEMS[k],ci=it.c?Math.floor(R()*it.c.length):0,m=new T.Mesh(geo(k,ci),mat);
  m.position.set(x,0,z);m.rotation.y=R()*6.28;m.castShadow=true;m.receiveShadow=false;scene.add(m);items.push({k,m,r:it.r,v:it.v,fall:null})}
function place(k,R,W,minD){const r=ITEMS[k].r;for(let t=0;t<80;t++){const x=(R()*2-1)*(W-r-.3),z=(R()*2-1)*(W-r-.3);
  if(Math.hypot(x,z)<minD+r)continue;if(items.some(o=>(o.m.position.x-x)**2+(o.m.position.z-z)**2<(o.r+r+.15)**2))continue;
  /* keep a gap between bombs and mission items, so every item can be taken safely */
  if(k==='bomb'&&items.some(o=>L.goals.some(g=>g.k===o.k)&&Math.hypot(o.m.position.x-x,o.m.position.z-z)<o.r+(L.n<150?4:2.5)))continue;addItem(k,x,z,R);return true}return false}
function load(n){items.forEach(o=>scene.remove(o.m));items=[];L=levelDef(n);const R=rng(L.seed+5),W=L.W;
  buildArena(W,THEMES[L.theme]);
  /* biggest first so they always find room; goals get spares */
  const want=[];
  const big=L.avail.filter(k=>ITEMS[k].r>1.1&&!L.goals.some(g=>g.k===k));for(let i=0;i<(W*W)/60;i++)if(big.length)want.push(big[Math.floor(R()*big.length)]);
  const must=[];for(const g of L.goals)for(let i=0;i<g.n;i++)must.push(g.k);
  must.sort((a,b)=>ITEMS[b].r-ITEMS[a].r).forEach(k=>place(k,R,W,3));
  want.sort((a,b)=>ITEMS[b].r-ITEMS[a].r).forEach(k=>place(k,R,W,3));
  /* the mission is ALL of that item: count what is really on the map */
  for(const g of L.goals)g.n=items.filter(o=>o.k===g.k).length;
  for(let i=0;i<L.bombs;i++)place('bomb',R,W,5);
  /* clusters of small food to grow on, one right at the start */
  /* fillers are never mission items, so the mission has to be searched for */
  const not=k=>!L.goals.some(g=>g.k===k),small=L.avail.filter(k=>ITEMS[k].r<.75&&not(k)),mid=L.avail.filter(k=>ITEMS[k].r>=.75&&ITEMS[k].r<=1.1&&not(k));
  for(let c=0;c<W*1.5;c++){const k=c<3?small[0]:small[Math.floor(R()*small.length)],cx=c<3?(c-1)*2.4:(R()*2-1)*(W-2),cz=c<3?-2.2:(R()*2-1)*(W-2),d=ITEMS[k].r*2.3;
    for(let i=0;i<9;i++){const x=cx+(i%3-1)*d,z=cz+(Math.floor(i/3)-1)*d,r=ITEMS[k].r;if(Math.abs(x)>W-r||Math.abs(z)>W-r||Math.hypot(x,z)<1.4)continue;
      if(!items.some(o=>(o.m.position.x-x)**2+(o.m.position.z-z)**2<(o.r+r)**2))addItem(k,x,z,R)}}
  for(let i=0;i<W;i++)if(mid.length)place(mid[Math.floor(R()*mid.length)],R,W,3);
  /* later levels: vehicles drive, bombs patrol, mission items run around */
  const V=rng(L.seed+11);for(const o of items){const goal=L.goals.some(g=>g.k===o.k);
    const v=o.k==='bomb'?L.bombMove:['car','truck','scooter'].includes(o.k)?L.drive:goal&&o.r<1.1?L.run:0;
    if(v&&V()<.6){const a=V()*6.283;o.vx=Math.cos(a)*v;o.vz=Math.sin(a)*v;if(o.k!=='bomb')o.m.rotation.y=-a}}
  hole={x:0,z:0,r:START_R,pts:0};got=L.goals.map(()=>0);timeLeft=L.time;magnetT=0;shake=0;boosts={time:1,grow:1,magnet:1}}

/* ---------- sound ---------- */
let ac=null,mute=false;try{mute=localStorage.getItem('bolanMute')==='1'}catch(e){}
function tone(f,d=.09,type='sine',v=.18,to=f*1.7,at=0){if(mute||!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}
addEventListener('pointerdown',()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}});

/* ---------- controls: drag anywhere, like a floating joystick ---------- */
let drag=null,keys={};
const cv=$('c');
cv.addEventListener('pointerdown',e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};try{cv.setPointerCapture(e.pointerId)}catch(_){}});
cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;const d=Math.hypot(dx,dy),M=70;
  if(d>M){drag.x+=dx*(1-M/d);drag.y+=dy*(1-M/d);dx*=M/d;dy*=M/d}drag.dx=dx/M;drag.dy=dy/M});
for(const ev of ['pointerup','pointercancel'])cv.addEventListener(ev,e=>{if(drag&&e.pointerId===drag.id)drag=null});
addEventListener('keydown',e=>keys[e.key]=1);addEventListener('keyup',e=>keys[e.key]=0);

/* ---------- simulation ---------- */
let msgT;
function say(t){const m=$('msg');m.textContent=t;m.style.opacity=1;clearTimeout(msgT);msgT=setTimeout(()=>m.style.opacity=0,1100)}
function swallow(o){
  if(o.k==='bomb'){timeLeft=Math.max(0,timeLeft-L.penalty);hole.pts*=.7;shake=.5;say('בום! ‎-'+L.penalty+' שניות');tone(160,.4,'sawtooth',.3,40);try{navigator.vibrate&&navigator.vibrate(200)}catch(e){}return}
  const before=hole.r;hole.pts+=o.v;tone(300+Math.random()*120,.09);
  if(radiusFor(hole.pts)>before&&Math.floor(radiusFor(hole.pts)/.6)>Math.floor(before/.6)){say('החור גדל!');tone(420,.25,'triangle',.2,1100)}
  const i=L.goals.findIndex(g=>g.k===o.k);
  if(i>=0&&got[i]<L.goals[i].n){got[i]++;tone(880,.1,'triangle',.15,1320,.06);drawGoals();if(got.every((v,j)=>v>=L.goals[j].n))finish(true)}}
function step(dt){
  let ix=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),iz=(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0);
  if(drag){ix=drag.dx;iz=drag.dy}
  const sp=4.2+hole.r*.75,W=L.W,len=Math.hypot(ix,iz);if(len>1){ix/=len;iz/=len}
  hole.x=Math.max(-W+.5,Math.min(W-.5,hole.x+ix*sp*dt));hole.z=Math.max(-W+.5,Math.min(W-.5,hole.z+iz*sp*dt));
  hole.r+=(radiusFor(hole.pts)-hole.r)*Math.min(1,dt*6);
  timeLeft-=dt;if(magnetT>0)magnetT-=dt;
  for(let i=items.length-1;i>=0;i--){const o=items[i],p=o.m.position;
    if(o.fall){const f=o.fall;f.vy-=28*dt;p.y+=f.vy*dt;const k=Math.min(1,dt*7);p.x+=(hole.x-p.x)*k;p.z+=(hole.z-p.z)*k;o.m.rotation.x+=f.ax*dt;o.m.rotation.z+=f.az*dt;
      const s=Math.max(.35,1+p.y*.08);o.m.scale.setScalar(s);
      if(p.y<-7){scene.remove(o.m);items.splice(i,1);swallow(o);if(state!=='play')return}continue}
    if(o.vx||o.vz){const e=W-o.r;p.x+=o.vx*dt;p.z+=o.vz*dt;
      if(Math.abs(p.x)>e){p.x=Math.sign(p.x)*e;o.vx*=-1;if(o.k!=='bomb')o.m.rotation.y=-Math.atan2(o.vz,o.vx)}
      if(Math.abs(p.z)>e){p.z=Math.sign(p.z)*e;o.vz*=-1;if(o.k!=='bomb')o.m.rotation.y=-Math.atan2(o.vz,o.vx)}}
    const dx=hole.x-p.x,dz=hole.z-p.z,d=Math.hypot(dx,dz),fits=o.r<=hole.r*.95;
    if(magnetT>0&&fits&&o.k!=='bomb'&&d<hole.r+5&&d>.01){p.x+=dx/d*9*dt;p.z+=dz/d*9*dt}
    if(fits&&d<hole.r-o.r*.45){o.fall={vy:-1,ax:(Math.random()-.5)*6,az:(Math.random()-.5)*6};o.m.castShadow=false}
    else if(fits&&d<hole.r+o.r*.4){const k=(hole.r+o.r*.4-d)*.5;o.m.rotation.set(dz/d*k,o.m.rotation.y,-dx/d*k,'XZY')}
    else if(o.m.rotation.x||o.m.rotation.z){o.m.rotation.x=0;o.m.rotation.z=0}}
  if(timeLeft<=0){timeLeft=0;finish(false)}}
const camPos=new T.Vector3();
function view(dt,snap){
  holeU.value.set(hole.x,hole.z,hole.r);
  rim.position.set(hole.x,.02,hole.z);rim.scale.setScalar(hole.r);rim.material.color.set(magnetT>0?'#c86bff':'#2fa8ff');
  walls.position.set(hole.x,0,hole.z);walls.scale.set(hole.r,8,hole.r);floor.position.set(hole.x,-7.95,hole.z);floor.scale.setScalar(hole.r);
  const dist=(10+hole.r*3.6)*Math.max(1,.62/camera.aspect);
  camPos.set(hole.x,dist*.84,hole.z+dist*.56);if(snap)camera.position.copy(camPos);else camera.position.lerp(camPos,Math.min(1,dt*5));
  if(shake>0){shake-=dt;camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake}
  camera.lookAt(camera.position.x,0,camera.position.z-dist*.56);
  const e=dist*.9,sc=sun.shadow.camera;sun.position.set(hole.x+14,30,hole.z+10);sun.target.position.set(hole.x,0,hole.z);sc.left=sc.bottom=-e;sc.right=sc.top=e;sc.far=90;sc.updateProjectionMatrix();
  renderer.render(scene,camera)}

/* ---------- screens ---------- */
let save={stars:{}};try{save=JSON.parse(localStorage.getItem('bolanSave'))||save}catch(e){}
const persist=()=>{try{localStorage.setItem('bolanSave',JSON.stringify(save))}catch(e){}};
function drawGoals(){$('goals').innerHTML=L.goals.map((g,i)=>`<div class="goal${got[i]>=g.n?' done':''}"><img src="${icon(g.k)}" alt="${ITEMS[g.k].n}">${got[i]>=g.n?'✔':g.n-got[i]}</div>`).join('')}
function drawBoost(){$('boost').innerHTML=[['time','⏱️','‎+20 שניות'],['grow','🕳️','להגדיל'],['magnet','🧲','מגנט']].map(([k,e,t])=>`<button data-b="${k}" ${boosts[k]?'':'disabled'}><b>${e}</b>${t}</button>`).join('')}
function screen(html,clear){const m=$('menu');m.innerHTML=html;m.className=clear?'clear':'';m.style.display='flex';$('boost').style.display='none'}
const WORLD=['הפארק','השוק','מרכז העיר','החוף','השלג','עיר הלילה'];
const worldName=w=>WORLD[w%6]+(w>=6?' · אלופים':'');
let page=-1;
function home(){state='menu';drag=null;$('hud').style.display='none';
  let open=1;while(save.stars[open]&&open<LEVELS)open++;
  const total=Object.values(save.stars).reduce((a,b)=>a+b,0),pages=LEVELS/PER;
  if(page<0)page=Math.floor((open-1)/PER);page=Math.max(0,Math.min(pages-1,page));
  screen(`<h1>🕳️ הבולען</h1><p>גוררים את האצבע ואוספים <b>את כל</b> מה שבמשימה לפני שנגמר הזמן.<br>כל מה שבולעים מגדיל את החור. זהירות מפצצות!</p>
  <button class="go" data-lv="${open}">▶ שחק שלב ${open}</button><p>⭐ ${total} / ${LEVELS*3}</p>
  <div class="pager"><button data-pg="${page-1}" ${page?'':'disabled'} aria-label="הקודם">▶</button><b>${worldName(page)}<small>שלבים ${page*PER+1}–${(page+1)*PER}</small></b><button data-pg="${page+1}" ${page<pages-1?'':'disabled'} aria-label="הבא">◀</button></div>
  <div id="grid">${Array.from({length:PER},(_,i)=>{const n=page*PER+i+1;return `<button data-lv="${n}" ${n>open?'disabled':''}>${n>open?'🔒':n}<small>${'★'.repeat(save.stars[n]||0)}</small></button>`}).join('')}</div>
  <button data-a="mute">${mute?'🔇 צליל כבוי':'🔊 צליל פועל'}</button>`)}
function intro(n){load(n);view(0,true);state='intro';$('hud').style.display='none';
  screen(`<h2>שלב ${n} · ${worldName(Math.floor((n-1)/PER))}</h2><p>לאסוף <b>את כולם</b> תוך ${L.time} שניות:</p><div style="display:flex;justify-content:center;gap:10px">${L.goals.map(g=>`<div class="goal"><img src="${icon(g.k)}" alt="">${g.n} ${ITEMS[g.k].n}</div>`).join('')}</div>
  ${L.bombs?'<p>💣 פצצה מורידה ${L.penalty} שניות ומקטינה את החור</p>':''}<button class="go" data-a="start">יאללה!</button><button data-a="home">חזרה</button>`,true)}
function play(){state='play';$('menu').style.display='none';$('hud').style.display='block';$('boost').style.display='flex';$('lvl').textContent='שלב '+L.n;drawGoals();drawBoost();hud()}
function hud(){const s=Math.ceil(timeLeft),e=$('time');e.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');e.classList.toggle('low',s<=10)}
function finish(win){state='end';drag=null;hud();
  if(win){const f=timeLeft/L.time,st=f>.4?3:f>.18?2:1;save.stars[L.n]=Math.max(st,save.stars[L.n]||0);persist();[523,659,784,1047].forEach((x,i)=>tone(x,.22,'triangle',.18,x,i*.12));
    screen(`<h1>כל הכבוד!</h1><div class="stars">${'★'.repeat(st)}${'☆'.repeat(3-st)}</div><p>${L.n===LEVELS?'סיימת את כל '+LEVELS+' השלבים 🏆':'נשארו '+Math.ceil(timeLeft)+' שניות'}</p>
    ${L.n<LEVELS?`<button class="go" data-lv="${L.n+1}">לשלב הבא</button>`:''}<button data-lv="${L.n}">שוב</button><button data-a="home">לתפריט</button>`,true)}
  else{tone(300,.6,'sawtooth',.15,90);screen(`<h1>נגמר הזמן</h1><p>חסרו: ${L.goals.map((g,i)=>got[i]<g.n?`${g.n-got[i]} ${ITEMS[g.k].n}`:'').filter(Boolean).join(', ')}</p><button class="go" data-lv="${L.n}">לנסות שוב</button><button data-a="home">לתפריט</button>`,true)}}
function pauseGame(){if(state!=='play')return;state='pause';drag=null;screen(`<h2>הפסקה</h2><button class="go" data-a="start">להמשיך</button><button data-lv="${L.n}">להתחיל מחדש</button><button data-a="home">לתפריט</button>`,true)}
$('menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pg){page=+b.dataset.pg;home()}else if(b.dataset.lv)intro(+b.dataset.lv);else if(b.dataset.a==='start')play();else if(b.dataset.a==='home'){page=-1;home()}
  else if(b.dataset.a==='mute'){mute=!mute;try{localStorage.setItem('bolanMute',mute?'1':'0')}catch(_){}home()}});
$('pause').onclick=pauseGame;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});
$('boost').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!boosts[b.dataset.b])return;const k=b.dataset.b;boosts[k]--;
  if(k==='time')timeLeft+=20;if(k==='grow'){hole.pts+=Math.max(25,hole.pts*.35)}if(k==='magnet')magnetT=10;tone(500,.2,'triangle',.2,1200);drawBoost()});
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(state==='play'){step(dt);if(state==='play')hud()}
  if(state!=='menu')view(dt);
  requestAnimationFrame(loop)}
load(1);view(0,true);home();requestAnimationFrame(loop);
