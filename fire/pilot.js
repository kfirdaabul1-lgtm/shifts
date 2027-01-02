'use strict';
const $=id=>document.getElementById(id),T=THREE;
const mat=c=>new T.MeshLambertMaterial({color:new T.Color(c).convertSRGBToLinear()});
const box=(p,w,h,d,c,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
const cyl=(p,r1,r2,h,c,x=0,y=0,z=0,seg=12)=>{const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,seg),mat(c));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m};
const light=(p,c,x,y,z)=>{const m=new T.Mesh(new T.SphereGeometry(.09,6,6),new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);p.add(m);return m};

function mTruck(){const g=new T.Group();box(g,1.7,.25,.8,0x222222,0,.35);box(g,.55,.65,.85,0xd8261c,.6,.78);box(g,.1,.28,.7,0x9fd3ff,.89,.92);
 box(g,1.05,.55,.85,0xc41f17,-.3,.73);box(g,1.07,.07,.87,0xf2f2f2,-.3,.72);box(g,.95,.08,.3,0xbfc5cc,-.3,1.06);
 for(const x of[.6,-.2,-.65])for(const z of[.42,-.42]){const w=cyl(g,.22,.22,.16,0x111111,x,.22,z);w.rotation.x=Math.PI/2}
 g.userData.blink=[light(g,0x2b7bff,.6,1.17,.25),light(g,0xff3322,.6,1.17,-.25)];return g}
function mDozer(){const g=new T.Group();for(const z of[.42,-.42])box(g,1.5,.35,.28,0x252525,0,.2,z);box(g,1.1,.4,.62,0xf2b213,0,.55);box(g,.5,.55,.6,0x35506a,-.2,1);box(g,.6,.08,.7,0xf2b213,-.2,1.3);
 box(g,.14,.55,1.35,0x9a9ea4,.88,.35);cyl(g,.06,.06,.4,0x333333,.3,.95,.15);g.userData.blink=[light(g,0xffa600,-.2,1.42,0)];return g}
function mHeli(){const g=new T.Group(),b=new T.Mesh(new T.SphereGeometry(.55,14,10),mat(0xd1261b));b.scale.set(1.45,.95,.9);b.castShadow=true;g.add(b);
 box(g,.45,.34,.72,0x9fd3ff,.55,.12);box(g,.9,.2,.9,0x1f6fd0,-.05,-.02);const t=cyl(g,.07,.2,1.5,0xd1261b,-1.3,.12);t.rotation.z=Math.PI/2;box(g,.3,.6,.07,0xf4f4f4,-2,.35);
 for(const z of[.45,-.45]){box(g,1.4,.06,.08,0x222222,0,-.72,z);box(g,.06,.3,.06,0x222222,.35,-.56,z);box(g,.06,.3,.06,0x222222,-.35,-.56,z)}
 cyl(g,.07,.07,.3,0x333333,0,.62);const r=new T.Group();box(r,3.6,.03,.14,0x20242a);box(r,.14,.03,3.6,0x20242a);r.position.y=.8;g.add(r);
 const tr=new T.Group();box(tr,.06,.75,.03,0x20242a);tr.position.set(-2,.2,.12);g.add(tr);
 const bk=new T.Group();cyl(bk,.01,.01,1.3,0x222222,0,-1.3);cyl(bk,.28,.18,.38,0xff8a00,0,-2.1);g.add(bk);
 g.userData={rotor:r,tail:tr,bucket:bk,blink:[light(g,0xff2a2a,0,0,.52),light(g,0x2aff55,0,0,-.52),light(g,0xffffff,-1.9,.62,0)]};return g}
function mPlane(){const g=new T.Group(),f=cyl(g,.34,.34,2.8,0xf3f3f3);f.rotation.z=Math.PI/2;const n=new T.Mesh(new T.SphereGeometry(.34,12,10),mat(0x30363d));n.position.x=1.4;g.add(n);
 const tc=cyl(g,.08,.34,.9,0xd1261b,-1.82,.06);tc.rotation.z=Math.PI/2;box(g,.75,.09,4.4,0xf3f3f3,.15,.34);box(g,.77,.1,.45,0xd1261b,.15,.34,2);box(g,.77,.1,.45,0xd1261b,.15,.34,-2);
 box(g,1.6,.2,.72,0xd1261b,-.2,-.08);box(g,.55,.95,.09,0xd1261b,-1.85,.6);box(g,.45,.08,1.6,0xf3f3f3,-1.95,.2);
 const props=[];for(const z of[.75,1.45,-.75,-1.45]){const e=cyl(g,.14,.14,.75,0xd1261b,.4,.22,z);e.rotation.z=Math.PI/2;const p=new T.Group();box(p,.03,.8,.07,0x20242a);box(p,.03,.07,.8,0x20242a);p.position.set(.82,.22,z);g.add(p);props.push(p)}
 g.userData={props,blink:[light(g,0xff2a2a,.15,.42,2.25),light(g,0x2aff55,.15,.42,-2.25),light(g,0xffffff,-1.95,1.12,0)]};return g}

function radial(stops){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,38,2,32,32,31);stops.forEach(s=>g.addColorStop(s[0],s[1]));x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
function flameTex(){const c=document.createElement('canvas');c.width=64;c.height=96;const x=c.getContext('2d');const tongue=(w,h,col)=>{x.fillStyle=col;x.beginPath();x.moveTo(32,92-h);x.bezierCurveTo(32+w*.3,92-h*.6,32+w,92-h*.35,32+w*.7,80);x.quadraticCurveTo(32,100,32-w*.7,80);x.bezierCurveTo(32-w,92-h*.35,32-w*.3,92-h*.6,32,92-h);x.fill()};
 tongue(28,88,'rgba(226,60,8,.85)');tongue(19,62,'rgba(255,140,10,.95)');tongue(10,36,'rgba(255,232,120,1)');return new T.CanvasTexture(c)}
const FT=flameTex(),ST=radial([[0,'rgba(90,84,80,.75)'],[1,'rgba(90,84,80,0)']]),WT=radial([[0,'rgba(190,230,255,.95)'],[1,'rgba(120,190,255,0)']]),RT=radial([[0,'rgba(235,60,50,.95)'],[1,'rgba(200,30,30,0)']]);


const N=96,S=4,HW=N*S/2,GRASS=0,FOREST=1,WATER=2,HOUSE=4,PAVE=5;
const I=(x,y)=>y*N+x,inb=(x,y)=>x>=0&&y>=0&&x<N&&y<N,W=x=>x*S-HW+S/2,C=w=>Math.floor((w+HW)/S),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const LEVELS=[
 {n:'טיסה ראשונה',fires:1,waves:0,houses:8,wind:.15,head:3},
 {n:'שתי מדורות',fires:2,waves:0,houses:10,wind:.3,head:5},
 {n:'רוח מערבית',fires:2,waves:1,houses:12,wind:.45,head:7},
 {n:'יער בוער',fires:3,waves:2,houses:12,wind:.5,head:8},
 {n:'העיירה בסכנה',fires:3,waves:2,houses:16,wind:.7,head:10},
 {n:'שרב כבד',fires:4,waves:3,houses:16,wind:.8,head:10},
 {n:'הסופה',fires:4,waves:4,houses:18,wind:.95,head:12},
 {n:'קיץ שחור',fires:5,waves:5,houses:20,wind:1,head:12},
];
let save={};try{save=JSON.parse(localStorage.getItem('fire_pilot'))||{}}catch(e){}
const store=()=>{try{localStorage.setItem('fire_pilot',JSON.stringify(save))}catch(e){}};
const DIFF=[
 {n:'רגיל',spread:1,drain:1,fires:0,waves:0,every:55,lose:.5,scoop:7,shift:0,fuel:0},
 {n:'קשה',spread:1.4,drain:1.2,fires:1,waves:1,every:48,lose:.3,scoop:4.5,shift:50,fuel:170},
 {n:'טייס ותיק',spread:1.75,drain:1.4,fires:1,waves:3,every:40,lose:.2,scoop:3.5,shift:35,fuel:130}];
const diff=()=>DIFF[save.d??1],star=i=>save['l'+i+'_'+(save.d??1)]||0,passed=i=>save['l'+i]||DIFF.some((_,d)=>save['l'+i+'_'+d]);
const rnd=new T.WebGLRenderer({antialias:true});rnd.setPixelRatio(Math.min(devicePixelRatio,1.6));document.body.prepend(rnd.domElement);
const cam=new T.PerspectiveCamera(65,1,1,1800);
function resize(){rnd.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:62;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
let PUFF;const mkPuff=()=>PUFF=[0,1,2].map(()=>canvas(128,128,q=>{for(let i=0;i<34;i++){const a=Math.random()*7,d=Math.sqrt(Math.random())*36,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,r=12+Math.random()*16,l=60+(64-y)*.9+Math.random()*25|0,g=q.createRadialGradient(x,y-r*.3,0,x,y,r);g.addColorStop(0,`rgba(${l+14},${l+6},${l},.5)`);g.addColorStop(1,`rgba(${l},${l},${l},0)`);q.fillStyle=g;q.fillRect(0,0,128,128)}}));
const DT=radial([[0,'rgba(220,242,255,.95)'],[1,'rgba(120,190,255,0)']]);
let seed=1;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
let G=null,scene,flames,smoke=[],drops=[],ring,paused=false,snd,eng;
const AIR={x:10,y:N-14},RW=56;
const nearBase=(x,y,m)=>x>=AIR.x-m&&x<AIR.x+RW+m&&y>=AIR.y-3-m&&y<AIR.y+5+m;
function blob(t,cx,cy,r,v,keep){for(let y=cy-r-1;y<=cy+r+1;y++)for(let x=cx-r-1;x<=cx+r+1;x++)if(inb(x,y)&&!nearBase(x,y,2)&&Math.hypot(x-cx,y-cy)<r+R()*2-1&&t[I(x,y)]!==keep)t[I(x,y)]=v}
function makeMap(L){
 const t=new Uint8Array(N*N);
 for(let k=0;k<110;k++)blob(t,R()*N|0,R()*N|0,3+R()*6|0,FOREST);
 const lakes=[[20+R()*8|0,30+R()*12|0,8],[68+R()*10|0,62+R()*10|0,9],[50+R()*10|0,86,6]];lakes.forEach(l=>blob(t,l[0],l[1],l[2],WATER));
 const tx=56+R()*16|0,ty=20+R()*16|0;blob(t,tx,ty,9,GRASS,WATER);
 let h=0,k=0;while(h<L.houses&&k++<2000){const x=tx+(R()*15-7|0),y=ty+(R()*15-7|0),i=I(x,y);if(t[i]===GRASS&&(x+y)%2===0){t[i]=HOUSE;h++}}
 for(let y=AIR.y;y<AIR.y+5;y++)for(let x=AIR.x;x<AIR.x+RW;x++)t[I(x,y)]=PAVE;
 for(let y=AIR.y-3;y<AIR.y;y++)for(let x=AIR.x;x<AIR.x+16;x++)t[I(x,y)]=PAVE;
 return{t,town:[tx,ty],houses:h,lakes};
}
const gcv=document.createElement('canvas');gcv.width=gcv.height=N*8;const gx=gcv.getContext('2d');let gtex,dirty=false;
function paint(i){const x=i%N,y=i/N|0,px=x*8,py=y*8,t=G.t[i];gx.fillStyle=G.burnt[i]?'#2b241f':['#8d8a47','#4c5c2a','#245f7c','','#98875c','#86835f','#8a6a45','#55575c'][t];gx.fillRect(px,py,8,8);
 if(G.city&&t===PAVE&&!G.burnt[i]&&!(y>=AIR.y-3)){gx.fillStyle='#45484e';gx.fillRect(px,py,8,8);gx.fillStyle='#cfc9a8';if(x%4===0&&y%4!==0)gx.fillRect(px+3,py+2,1,4);else if(y%4===0&&x%4!==0)gx.fillRect(px+2,py+3,4,1)}
 if(G.burnt[i]&&(i*31)%7<2){gx.fillStyle='#4a4038';gx.fillRect(px+(i%5),py+(i%3),3,3)}
 if(G.wet[i]>0&&t!==WATER&&t!==PAVE){gx.fillStyle='rgba(25,45,70,.4)';gx.fillRect(px,py,8,8)}dirty=true}
function buildScene(){
 scene=new T.Scene();G.env=skyInit(scene);
 gtex=new T.CanvasTexture(gcv);gtex.encoding=T.sRGBEncoding;gtex.anisotropy=rnd.capabilities.getMaxAnisotropy();for(let i=0;i<N*N;i++)paint(i);
 const gr=new T.Mesh(new T.PlaneGeometry(N*S,N*S),groundMat(gtex,G.city?.08:1));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;scene.add(gr);
 const out=new T.Mesh(new T.PlaneGeometry(2000,2000),mat(0x6f7138));out.rotation.x=-Math.PI/2;out.position.y=-.4;scene.add(out);
 mountains(scene);
 const pine=[],oak=[];for(let i=0;i<N*N;i++){const forest=G.t[i]===FOREST,lone=G.t[i]===GRASS&&R()<.045&&!nearBase(i%N,i/N|0,1);if(forest||lone)for(let k=0;k<(forest?2:1);k++)(R()<.7?pine:oak).push({i,x:W(i%N)+(R()-.5)*3.4,z:W(i/N|0)+(R()-.5)*3.4,s:.75+R()*.7})}
 const o=new T.Object3D(),col=new T.Color();G.trees={at:{}};
 for(const[list,geo,hue]of[[pine,pineGeo(),.23],[oak,oakGeo(),.19]]){const im=new T.InstancedMesh(geo,treeMat,list.length);
  list.forEach((t,n)=>{o.position.set(t.x,0,t.z);o.scale.setScalar(t.s);o.rotation.y=R()*7;o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n,col.setHSL(hue+R()*.08,.36+R()*.22,.2+R()*.14).convertSRGBToLinear());(G.trees.at[t.i]=G.trees.at[t.i]||[]).push([im,n])});
  im.frustumCulled=false;scene.add(im)}
 const hs=[];for(let i=0;i<N*N;i++)if(G.t[i]===HOUSE)hs.push({i,x:W(i%N),z:W(i/N|0)});G.hm=houses(scene,hs);
 airbase(scene,W(AIR.x)-2,W(AIR.y),RW*S);
 flames=new T.InstancedMesh(new T.PlaneGeometry(3.6,6).translate(0,2.6,0),new T.MeshBasicMaterial({map:FT,transparent:true,depthWrite:false,blending:T.NormalBlending}),2200);flames.frustumCulled=false;scene.add(flames);
 G.glow=new T.InstancedMesh(new T.PlaneGeometry(10,10).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:radial([[0,'rgba(255,140,30,.7)'],[1,'rgba(255,90,0,0)']]),transparent:true,depthWrite:false,blending:T.AdditiveBlending}),700);G.glow.frustumCulled=false;scene.add(G.glow);
 smoke=[];for(let n=0;n<80;n++){const s=new T.Sprite(new T.SpriteMaterial({map:PUFF[n%3],transparent:true,depthWrite:false}));s.visible=false;scene.add(s);smoke.push({s,life:0})}
 drops=[];
 ring=new T.Mesh(new T.RingGeometry(4.4,5.4,32),new T.MeshBasicMaterial({color:0x5cd0ff,transparent:true,opacity:.85,side:T.DoubleSide,depthTest:false}));ring.rotation.x=-Math.PI/2;ring.renderOrder=5;scene.add(ring);
}
const flammable=i=>(G.t[i]===FOREST||G.t[i]===GRASS||G.t[i]===HOUSE)&&!G.burnt[i];
function ignite(){
 const wx=Math.cos(G.wind.a),wy=Math.sin(G.wind.a);
 for(let k=0;k<900;k++){const x=6+(R()*(N-12)|0),y=6+(R()*(N-12)|0),dx=G.town[0]-x,dy=G.town[1]-y,d=Math.hypot(dx,dy);
  if((G.t[I(x,y)]===FOREST||k>600)&&flammable(I(x,y))&&!nearBase(x,y,8)&&d>16&&d<40&&(dx*wx+dy*wy)/d>(k<450?.7:.1)){for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]])if(flammable(I(x+a,y+b)))G.fire[I(x+a,y+b)]=.7;return}}
}
function step(){
 const wx=Math.cos(G.wind.a),wy=Math.sin(G.wind.a),add=[];let n=0;
 for(let i=0;i<N*N;i++){
  if(G.wet[i]>0){G.wet[i]-=.5;if(G.wet[i]<=0)paint(i)}
  if(G.fire[i]<=0)continue;n++;const x=i%N,y=i/N|0,t=G.t[i];G.age[i]+=.5;G.fire[i]=Math.min(1,G.fire[i]+.06);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const a=x+dx,b=y+dy;if(!inb(a,b))continue;const j=I(a,b);if(G.fire[j]>0||!flammable(j)||G.wet[j]>0)continue;
   const l=Math.hypot(dx,dy),al=(dx*wx+dy*wy)/l,k=(G.t[j]===FOREST?.012:G.t[j]===HOUSE?.018:.007)*(1+al*G.wind.s*2.2)*G.D.spread*(l>1?.6:1)*G.fire[i]*(G.li===0?.5:1);if(Math.random()<k)add.push(j)}
  if(G.age[i]>(t===FOREST?30:t===HOUSE?22:16)){G.fire[i]=0;G.burnt[i]=1;if(t===FOREST){(G.trees.at[i]||[]).forEach(([im,n])=>{im.setColorAt(n,new T.Color(0x0a0807));im.instanceColor.needsUpdate=true})}
   if(t===HOUSE){G.lost++;const h=G.hm[i];if(h&&h.burn)h.burn();else if(h){h.scale.y=.3;h.traverse(o=>{if(o.material){const dark=m=>{const c=m.clone();c.color.set(0x241d18);return c};o.material=Array.isArray(o.material)?o.material.map(dark):dark(o.material)}});}tip('🏚️ בית נשרף')}paint(i)}
 }
 add.forEach(j=>G.fire[j]=Math.max(G.fire[j],.3));G.fireN=n;
}
function douse(px,pz,r,amt){const x0=C(px),y0=C(pz);let out=0;for(let y=y0-r;y<=y0+r;y++)for(let x=x0-r;x<=x0+r;x++)if(inb(x,y)&&Math.hypot(x-x0,y-y0)<=r+.3){const i=I(x,y);G.wet[i]=Math.max(G.wet[i],40);if(G.fire[i]>0){G.fire[i]-=amt;if(G.fire[i]<=0){G.fire[i]=0;G.age[i]=0;out++}}paint(i)}G.score+=out}
/* ---------- aircraft ---------- */
const KIND={plane:{n:'מטוס כיבוי',min:18,cruise:27,max:42,turn:1.15,rate:34,fill:55},heli:{n:'מסוק',min:-6,cruise:0,max:24,turn:1.8,rate:42,fill:48}};
const ctl={x:0,y:0,up:0,dn:0,drop:0},keys={};
function spawn(){
 const p=G.p,heli=p.k==='heli',u=p.m.userData;p.sit=u.sit||1.3;p.m.position.set(W(AIR.x)+(heli?30:4),p.sit,W(AIR.y)+(heli?0:10));p.h=0;p.v=0;p.pitch=0;p.roll=0;p.water=100;p.hp=100;p.fuel=100;
 p.to=heli?'':'ready';p.spool=0;p.gear=1;p.t0=G.time;p.rot=0;p.intro=0;if(u.gear){u.gear.visible=true;u.gear.position.y=u.gearY}
 $('drop').innerHTML=heli?'💧<br>הטל מים':'🛫<br>המראה';
 cam.position.set(p.m.position.x+(heli?-16:15),heli?8:2.6,p.m.position.z+(heli?0:9));
}
function start(li){
 const endless=li<0,L=endless?{n:'משמרת בלי סוף',fires:3,waves:0,houses:20,wind:.6,head:6}:LEVELS[li];
 seed=endless?1+(Math.random()*1e6|0):211+li*5309;const m=makeMap(L);
 G={li,L,endless,t:m.t,town:m.town,houses:m.houses,lost:0,burnt:new Uint8Array(N*N),fire:new Float32Array(N*N),age:new Float32Array(N*N),wet:new Float32Array(N*N),
  wind:{a:Math.atan2(m.town[1]-48,m.town[0]-48)+(R()-.5),s:L.wind},D:diff(),waves:L.waves+(endless?0:diff().waves),next:diff().every,shiftT:diff().shift,acc:0,time:0,over:false,fireN:0,score:0};
 buildScene();for(let f=0;f<L.fires+G.D.fires;f++)ignite();for(let n=0;n<L.head;n++)step();
 const k=save.k||'plane',mesh=k==='heli'?mHeli():HERC?mHerc():mPlane();if(k==='heli'||!HERC)mesh.scale.setScalar(1.7);mesh.traverse(o=>{if(o.isMesh)o.castShadow=true});mesh.rotation.order='YZX';if(mesh.userData.gear)mesh.userData.gearY=mesh.userData.gear.position.y;scene.add(mesh);G.p={k,m:mesh};spawn();paused=false;$('bp').textContent='⏸';
 $('menu').classList.add('hide');$('hud').classList.remove('hide');$('drop').classList.remove('on');ctl.drop=ctl.up=ctl.dn=0;
 const heli=k==='heli';$('bUp').textContent=heli?'▲':'מהר';$('bDn').textContent=heli?'▼':'לאט';
 tip(heli?'ג׳ויסטיק: קדימה/אחורה ופנייה. ▲▼ גובה. רחפו נמוך מעל אגם כדי למלא.':'לחצו "המראה" כדי לפתוח מצערות',8);
 banner(L.n,heli?'ממריאים':'על המסלול');engine();
}
/* the runway run: throttle, roll, rotate, lift off, gear up */
const VR=21,buzz=m=>navigator.vibrate&&navigator.vibrate(m);
function takeoff(dt,sy,up){
 const p=G.p,q=p.m.position,u=p.m.userData;
 if(p.to==='ready'){if(p.go||ctl.drop||keys[' ']||up){p.go=false;p.to='roll';p.spool=0;ctl.drop=0;p.hold=true;banner('מצערות מלאות','מזנקים');tip('שימו לב למהירות...',3);buzz(200)}}
 else if(p.to==='roll'){p.spool+=dt;if(p.spool>.9)p.v+=Math.min(7.5,(p.spool-.9)*5)*dt;
  const far=q.x>W(AIR.x)+RW*S*.62;
  if(p.v>=VR){p.v=Math.min(p.v,30);if(!p.rot){p.rot=1;banner('עכשיו!','ג׳ויסטיק למעלה!');tip('דחפו את הג׳ויסטיק למעלה ⬆',6);buzz([80,60,80]);beep(880,.25)}
   if(sy>.3||far){p.to='climb';p.hold=false;banner('באוויר!','עולים');tip('הגלגלים מתקפלים',3);beep(440,.6)}}
  if(p.v>6&&Math.random()<p.v/40)for(const s of[-1.3,1.3])part(q.x-1.5,.3,q.z+s,-6,1.5,s*2,.5,1.2,1)}
 else{p.pitch+=(.2-p.pitch)*Math.min(1,dt*2.2);p.v=Math.min(29,p.v+3*dt);q.y+=p.v*Math.sin(Math.max(0,p.pitch-.05))*dt;
  if(q.y>p.sit+3.5&&p.gear>0){p.gear=Math.max(0,p.gear-dt*.8);if(u.gear){u.gear.position.y=u.gearY+(1-p.gear)*2.4;u.gear.visible=p.gear>0}}
  if(q.y>13){p.to='';p.gear=0;if(u.gear)u.gear.visible=false;$('drop').innerHTML='💧<br>הטל מים';tip('מעולה! עקבו אחרי החץ אל האש',5)}}
 q.x+=p.v*dt;p.roll=0;p.h=0;p.m.rotation.set(p.to==='roll'&&p.v>5?Math.sin(G.time*31)*.006:0,0,p.pitch);
}
const ground=(x,z)=>{const a=C(x),b=C(z);if(!inb(a,b))return{h:0,water:false};const t=G.t[I(a,b)];return{h:G.hh&&G.hh[I(a,b)]?G.hh[I(a,b)]:t===FOREST&&!G.burnt[I(a,b)]?3:t===HOUSE?3:0,water:t===WATER,pave:t===PAVE}};
function fly(dt){
 const p=G.p,K=KIND[p.k],q=p.m.position,heli=p.k==='heli';
 const u_=p.m.userData,spin=p.to==='ready'?14:42;if(u_.rotor){u_.rotor.rotation.y+=dt*26;u_.tail.rotation.z+=dt*30}else (u_.props||[]).forEach(o=>HERC?o.rotation.z+=spin*dt:o.rotation.x+=spin*dt);
 let sx=cl(ctl.x+(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),-1,1),sy=cl(ctl.y+(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0),-1,1);
 const up=ctl.up||keys.w,dn=ctl.dn||keys.s;
 if(p.to){takeoff(dt,sy,up);ring.visible=false;p.filling=false;return}
 if(p.hold){if(!ctl.drop)p.hold=false}
 /* gently steer back when leaving the map */
 if(Math.abs(q.x)>HW||Math.abs(q.z)>HW){let d=Math.atan2(q.z,-q.x)-p.h;d=Math.atan2(Math.sin(d),Math.cos(d));sx=-cl(d*2,-1,1);tip('חוזרים לאזור הפעולה',1)}
 p.h-=sx*K.turn*dt;const g=ground(q.x,q.z);
 if(heli){const want=sy>0?sy*K.max:sy*6;p.v+=(want-p.v)*Math.min(1,dt*1.6);q.y=cl(q.y+((up?1:0)-(dn?1:0))*12*dt,g.water?2.6:g.h+1,60);p.pitch=-p.v/K.max*.3;p.roll+=(sx*.3-p.roll)*Math.min(1,dt*5)}
 else{const want=up?K.max:dn?K.min:K.cruise;p.v+=(want-p.v)*Math.min(1,dt*1.2);p.pitch+=(sy*.45-p.pitch)*Math.min(1,dt*3.5);p.roll+=(sx*.75-p.roll)*Math.min(1,dt*4);
  q.y=Math.min(65,q.y+p.v*Math.sin(p.pitch)*dt);
  if(g.water){if(q.y<1.6){q.y=1.6;p.pitch=Math.max(0,p.pitch)}}
  else if(q.y<g.h+1){q.y=g.h+2.5;p.pitch=.3;hurt(25,'פגעתם בקרקע! משכו למעלה')}}
 q.x+=Math.cos(p.h)*p.v*dt;q.z-=Math.sin(p.h)*p.v*dt;p.m.rotation.set(p.roll,p.h,p.pitch);
 /* water: scoop from lakes, drop on fires */
 const gn=ground(q.x,q.z);p.filling=gn.water&&q.y<(heli?G.D.scoop+2:G.D.scoop)&&p.water<100;
 if(G.D.fuel){const base=gn.pave&&q.y<12&&p.fuel<100;if(base){p.fuel=Math.min(100,p.fuel+45*dt);if(p.fuel>=100){tip('מיכל הדלק מלא',3);beep(700,.3)}}else p.fuel=Math.max(0,p.fuel-100/G.D.fuel*dt);
  p.refuel=base;
  if(p.fuel<22&&G.time-(p.warn||0)>6){p.warn=G.time;tip('⛽ דלק נמוך! טוסו נמוך מעל המסלול',4);beep(330,.5)}
  if(p.fuel<=0){p.v=Math.max(heli?0:12,p.v-14*dt);q.y-=7*dt;if(q.y<=1.2){banner('נגמר הדלק','ממריאים מחדש');spawn();return}}}
 if(G.D.fuel){const a_=C(q.x),b_=C(q.z);if(inb(a_,b_)&&G.fire[I(a_,b_)]>0&&q.y<30){q.y+=(Math.random()-.35)*14*dt;p.h+=(Math.random()-.5)*dt*.9;p.m.rotation.x+=(Math.random()-.5)*.12}}
 if(p.filling){p.water=Math.min(100,p.water+K.fill*dt);for(let n=0;n<2;n++)part(q.x+(Math.random()-.5)*4,.4,q.z+(Math.random()-.5)*4,0,5,0,.5,1.6);if(p.water>=100)tip('המיכל מלא! אל האש',3)}
 const dropping=(ctl.drop||keys[' '])&&p.water>0&&!p.filling&&!p.hold;
 if(dropping){p.water=Math.max(0,p.water-K.rate*G.D.drain*dt);p.acc=(p.acc||0)+dt;
  for(let n=0;n<3;n++)part(q.x+(Math.random()-.5)*3,q.y-1.2,q.z+(Math.random()-.5)*3,Math.cos(p.h)*p.v+(Math.random()-.5)*4,0,-Math.sin(p.h)*p.v+(Math.random()-.5)*4,4,2.4);
  if(p.acc>.1){const t=Math.sqrt(2*q.y/22);drops.push({land:1,t,x:q.x+Math.cos(p.h)*p.v*t,z:q.z-Math.sin(p.h)*p.v*t,r:q.y<22?3:4,a:(q.y<22?1.3:q.y<38?.9:.55)*p.acc*8});p.acc=0}
  if(p.water<=0)tip('נגמרו המים. חזרו לאגם 🔵',4)}
 p.dropping=dropping;
 const t=Math.sqrt(2*Math.max(0,q.y)/22);ring.position.set(q.x+Math.cos(p.h)*p.v*t,.6,q.z-Math.sin(p.h)*p.v*t);ring.visible=p.water>0;
 /* heat over a fire */
 const a=C(q.x),b=C(q.z);if(inb(a,b)&&G.fire[I(a,b)]>0&&q.y<9)hurt(18*dt,'חם מדי! עלו גבוה יותר',true);
 if(p.hp<=0){banner('התרסקות','ממריאים מחדש');spawn()}else p.hp=Math.min(100,p.hp+2*dt);
}
let hurtT=0;function hurt(n,msg,soft){G.p.hp-=n;if(!soft||G.time-hurtT>2){hurtT=G.time;tip('⚠️ '+msg,2);navigator.vibrate&&navigator.vibrate(60)}}
/* ---------- effects ---------- */
let parts=[];
function part(x,y,z,vx,vy,vz,life,size,dust){if(parts.length>260)return;const s=new T.Sprite(new T.SpriteMaterial({map:dust?PUFF[0]:DT,color:dust?0xd9c7a2:0xffffff,transparent:true,depthWrite:false}));s.position.set(x,y,z);s.scale.setScalar(size);scene.add(s);parts.push({s,vx,vy,vz,life})}
const dm=new T.Object3D();
function fx(dt,now){
 let n=0;const lit=[];
 for(let i=0;i<N*N&&n<2197;i++)if(G.fire[i]>0){lit.push(i);for(let k=0;k<2;k++){const s=(.55+G.fire[i]*.75)*(G.t[i]===GRASS?.7:1.15)*(k?.75:1)*(1+Math.sin(now*(9+k*3)+i+k*2)*.22);
   dm.position.set(W(i%N)+Math.sin(i*3.1+k*2.4)*1.4,G.hh&&G.hh[i]?G.hh[i]*(G.burnt[i]?.3:.85):0,W(i/N|0)+Math.cos(i*1.7+k*2.4)*1.4);dm.rotation.set(0,Math.atan2(cam.position.x-dm.position.x,cam.position.z-dm.position.z),0);dm.scale.set(s,s,s);dm.updateMatrix();flames.setMatrixAt(n++,dm.matrix)}}
 flames.count=n;flames.instanceMatrix.needsUpdate=true;
 TIME.value=now;{let g=0;for(const i of lit){if(g>=700)break;const s=G.fire[i]*(1+Math.sin(now*7+i)*.12);dm.position.set(W(i%N),.35,W(i/N|0));dm.rotation.set(0,0,0);dm.scale.set(s,s,s);dm.updateMatrix();G.glow.setMatrixAt(g++,dm.matrix)}G.glow.count=g;G.glow.instanceMatrix.needsUpdate=true}
 let spawnN=lit.length?2:0;
 for(const q of smoke){if(q.life<=0){if(spawnN>0&&Math.random()<.2){spawnN--;const i=lit[Math.random()*lit.length|0];q.life=1;q.s.position.set(W(i%N),5+(G.hh?G.hh[i]||0:0),W(i/N|0));q.s.visible=true}else continue}
  q.life-=dt*.14;const p=q.s.position;p.y+=dt*4;p.x+=Math.cos(G.wind.a)*G.wind.s*dt*6;p.z+=Math.sin(G.wind.a)*G.wind.s*dt*6;q.s.scale.setScalar(5+(1-q.life)*16);q.s.material.opacity=Math.max(0,q.life)*.6;if(q.life<=0)q.s.visible=false}
 parts=parts.filter(q=>{q.life-=dt;const p=q.s.position;p.x+=q.vx*dt;p.y+=q.vy*dt;p.z+=q.vz*dt;q.vy-=22*dt;q.s.scale.multiplyScalar(1+dt*.5);if(q.life<=0||p.y<0){scene.remove(q.s);q.s.material.dispose();return false}return true});
 if(dirty){gtex.needsUpdate=true;dirty=false}
}
function nearest(x,z,fn){let best=null,bd=1e12;for(let i=0;i<N*N;i++)if(fn(i)){const d=(W(i%N)-x)**2+(W(i/N|0)-z)**2;if(d<bd){bd=d;best=i}}return best==null?null:{x:W(best%N),z:W(best/N|0),d:Math.sqrt(bd)}}
function tick(dt){
 if(!G||G.over)return;G.time+=dt;G.acc+=dt;
 while(G.acc>=.5){G.acc-=.5;step()}
 if(G.D.shift&&(G.shiftT-=dt)<=0){G.shiftT=G.D.shift;G.wind.a+=(Math.random()<.5?-1:1)*(1+Math.random());G.wind.s=Math.min(1,G.wind.s+.12);banner('שימו לב','הרוח משתנה!');beep(240,.8)}
 fly(dt);
 drops=drops.filter(d=>{d.t-=dt;if(d.t>0)return true;douse(d.x,d.z,d.r,d.a);return false});
 const out=!G.fire.some(v=>v>0);G.next-=dt;
 if(G.endless){if(G.next<=0||out&&G.next<25){G.next=Math.max(20,(G.D.every-5)-G.time/30);ignite();G.wind.s=Math.min(1,.6+G.time/600);banner('מוקד החירום','מוקד אש חדש')}}
 else if(G.waves>0&&(G.next<=0||out&&G.next<28)){G.waves--;G.next=G.D.every;ignite();banner('מוקד החירום','מוקד אש חדש');beep(520,.5)}
 if(G.lost>G.houses*G.D.lose)finish(false);else if(!G.endless&&out&&!G.waves&&!G.fire.some(v=>v>0))finish(true);
}
function finish(win){
 G.over=true;engine(0);let st=0,extra='';
 if(win){st=1+(G.lost===0?1:0)+(G.time<120+G.li*40?1:0);const key='l'+G.li+'_'+(save.d??1);save[key]=Math.max(save[key]||0,st);store()}
 if(G.endless){const s=Math.round(G.time);const bk='best'+(save.d??1);if(s>(save[bk]||0)){save[bk]=s;store();extra='<p>🏅 שיא חדש!</p>'}extra+=`<p>החזקתם ${s} שניות</p>`}
 show(`<h1>${win?'האש כבויה!':'העיירה אבדה'}</h1>${win?`<p class="st" style="font-size:40px">${'★'.repeat(st)}${'☆'.repeat(3-st)}</p>`:''}${extra}<p>כיביתם ${G.score} מוקדים<br>בתים שנשרפו: ${G.lost} מתוך ${G.houses}<br>זמן: ${Math.round(G.time)} שניות</p>`+
  (win&&G.li<LEVELS.length-1?`<button class="go" data-l="${G.li+1}">לשלב הבא</button>`:'')+`<button class="go" data-l="${G.li}">שוב</button><button data-menu>תפריט</button>`);
}
/* ---------- HUD ---------- */
const mx=$('map').getContext('2d');let mapT=0,goal=null;
function hud(dt){
 const p=G.p,q=p.m.position;
 $('gW').style.width=p.water+'%';$('fuelRow').style.display=G.D.fuel?'':'none';$('gF').style.width=p.fuel+'%';$('gF').style.background=p.fuel<22?'#ff4b3a':'#ffc233';$('gD').style.width=Math.max(0,p.hp)+'%';$('sA').textContent=(p.to?Math.round(p.v*5.2)+' קשר · ':'')+'גובה '+Math.round(Math.max(0,q.y-p.sit)*4)+' מ׳'+(p.filling?' · שואב!':'')+(p.refuel?' · מתדלק!':'');
 const wa=Math.atan2(-Math.sin(G.wind.a),Math.cos(G.wind.a))-p.h;$('wind').style.transform=`rotate(${-wa}rad)`;
 $('sF').textContent='🔥 '+G.fireN+(G.waves?' · עוד '+G.waves:'');$('sH').textContent='🏠 '+(G.houses-G.lost)+'/'+G.houses;
 mapT-=dt;if(mapT<=0){mapT=.2;const k=110/N;
  for(let i=0;i<N*N;i++){const t=G.t[i];mx.fillStyle=G.fire[i]>0?'#ff5a1f':t===HOUSE&&!G.burnt[i]?'#fff':G.burnt[i]?'#222':['#6c6f34','#3f4f24','#2d8fd0','','#444','#999','#d9a35f','#f0f'][t];mx.fillRect((i%N)*k,(i/N|0)*k,k+1,k+1)}
  mx.save();mx.translate((q.x+HW)/(N*S)*110,(q.z+HW)/(N*S)*110);mx.rotate(-p.h);mx.fillStyle='#ffe14d';mx.strokeStyle='#000';mx.beginPath();mx.moveTo(8,0);mx.lineTo(-5,-5);mx.lineTo(-5,5);mx.closePath();mx.fill();mx.stroke();mx.restore();
  goal=G.D.fuel&&p.fuel<28?{n:'⛽ לבסיס',x:W(AIR.x+RW/2),z:W(AIR.y+2),d:Math.hypot(W(AIR.x+RW/2)-q.x,W(AIR.y+2)-q.z)}:p.water<12?{n:'💧 למים',...nearest(q.x,q.z,i=>G.t[i]===WATER)}:{n:'🔥 לאש',...nearest(q.x,q.z,i=>G.fire[i]>0)}}
 const a=$('arrow');if(goal&&goal.d>18&&!p.to){let d=Math.atan2(-(goal.z-q.z),goal.x-q.x)-p.h;d=Math.atan2(Math.sin(d),Math.cos(d));a.style.visibility='visible';a.firstChild.textContent='⬆';a.firstChild.style.transform=`rotate(${-d}rad)`;a.lastChild.textContent=goal.n+' · '+Math.round(goal.d*4)+' מ׳'}else a.style.visibility='hidden';
}
function camera(dt){
 const p=G.p,q=p.m.position,fx_=Math.cos(p.h),fz=-Math.sin(p.h);let back=p.k==='heli'?15:17,up=7,side=0,ax=16,ay=-2,k=Math.min(1,dt*5);
 if(p.to==='ready'){back=-13;up=1.6;side=9;ax=0;ay=0;k=Math.min(1,dt*2)}
 else if(p.to==='roll'){back=15;up=2.6+p.v*.03;side=5*Math.max(0,1-p.spool/2.5);ax=8;ay=.6;k=Math.min(1,dt*(1.2+p.spool*1.6))}
 else if(p.to==='climb'){back=16;up=1.5;side=4;ax=4;ay=0;k=Math.min(1,dt*2.5)}
 cam.position.x+=(q.x-fx_*back-fz*side-cam.position.x)*k;cam.position.z+=(q.z-fz*back+fx_*side-cam.position.z)*k;cam.position.y+=(Math.max(.9,q.y+up)-cam.position.y)*k;
 if(p.to==='roll'&&p.v>8){const j=(p.v-8)*.003;cam.position.y+=(Math.random()-.5)*j;cam.position.z+=(Math.random()-.5)*j}
 cam.lookAt(q.x+fx_*ax,q.y+ay,q.z+fz*ax);
 const f=(cam.aspect<1?76:60)+Math.max(0,p.v-12)*.35;if(Math.abs(cam.fov-f)>.2){cam.fov+=(f-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix()}
 const e=G.env;e.sky.position.copy(cam.position);e.sun.target.position.copy(q);e.sun.position.copy(q).addScaledVector(SUN,120);
}
let tipT,banT;
function tip(s,sec=4){$('tip').textContent=s;clearTimeout(tipT);tipT=setTimeout(()=>$('tip').textContent='',sec*1000)}
function banner(a,b){const e=$('ban');e.children[0].textContent=a;e.children[1].textContent=b;e.style.opacity=1;clearTimeout(banT);banT=setTimeout(()=>e.style.opacity=0,2200)}
function audio(){try{snd=snd||new(window.AudioContext||window.webkitAudioContext)();snd.resume()}catch(e){}return snd}
function beep(f,d){if(!audio())return;const o=snd.createOscillator(),g=snd.createGain();o.frequency.value=f;g.gain.setValueAtTime(.06,snd.currentTime);g.gain.exponentialRampToValueAtTime(.001,snd.currentTime+d);o.connect(g).connect(snd.destination);o.start();o.stop(snd.currentTime+d)}
function engine(v){if(!audio())return;if(!eng){const o=snd.createOscillator(),g=snd.createGain(),f=snd.createBiquadFilter();o.type='sawtooth';f.type='lowpass';f.frequency.value=320;g.gain.value=0;o.connect(f).connect(g).connect(snd.destination);o.start();eng={o,g}}
 const p=G&&G.p;eng.g.gain.value=v===0||!p||save.mute?0:p.to==='roll'?.075:.035;if(p)eng.o.frequency.value=p.k==='heli'?48+p.v:p.to==='ready'?46:p.to==='roll'?52+Math.min(1,p.spool)*26+p.v*1.4:58+p.v*1.7}
function show(h){const m=$('menu');m.innerHTML=h;m.classList.remove('hide');m.scrollTop=0}
function menu(){
 if(G){G.over=true;engine(0)}$('hud').classList.add('hide');let open=true;const k=save.k||'plane',dn=save.d??1;
 show(`<h1>🔥 כוננות אש</h1><p>אתם הטייסים. שואבים מים מהאגם, טסים אל האש ומטילים.</p>
 <div class="pick">${DIFF.map((d,i)=>`<button data-d="${i}" class="${dn===i?'on':''}">${d.n}</button>`).join('')}</div>
 <p style="font-size:13px">${['אש רגועה, בלי דלק.','אש מהירה, רוח משתנה, דלק מוגבל. מאבדים אם נשרפים 30% מהבתים.','אש פראית, שאיבה ממש נמוכה, מעט דלק. מאבדים אם נשרפים 20% מהבתים.'][dn]}</p>
 <div class="pick"><button data-k="plane" class="${k==='plane'?'on':''}">✈️ מטוס כיבוי</button><button data-k="heli" class="${k==='heli'?'on':''}">🚁 מסוק</button></div>`+
 LEVELS.map((L,i)=>{const s=star(i),h=`<button class="lv" data-l="${i}" ${open?'':'disabled'}><span>${i+1}. ${L.n}</span><span class="st">${open?'★'.repeat(s)+'☆'.repeat(3-s):'🔒'}</span></button>`;open=!!passed(i);return h}).join('')+
 `<button class="go" data-l="-1">🌡️ בלי סוף${save['best'+dn]?' · שיא '+save['best'+dn]+' ש׳':''}</button><button data-mute>${save.mute?'🔇 צליל כבוי':'🔊 צליל פועל'}</button><button data-ref>⚙️ רענון המשחק · גרסה 4</button><p><a class="alt" href="command.html">🗺️ מצב מפקד (המשחק הקודם)</a></p>`);
}
$('menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.l!==undefined)start(+d.l);else if(d.d!==undefined){save.d=+d.d;store();menu()}else if(d.k){save.k=d.k;store();menu()}else if('mute'in d){save.mute=!save.mute;store();menu()}else if('menu'in d)menu();else if('ref'in d)location.reload()});
$('bm').onclick=menu;
$('bp').onclick=()=>{paused=!paused;$('bp').textContent=paused?'▶':'⏸';if(paused)engine(0)};
/* touch: joystick + hold buttons, each with its own finger */
const st=$('stick');let sid=null;
const mv=e=>{const r=st.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/55,y=(e.clientY-r.top-r.height/2)/55;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}ctl.x=x;ctl.y=-y;$('knob').style.transform=`translate(${x*45}px,${y*45}px)`};
st.addEventListener('pointerdown',e=>{sid=e.pointerId;st.setPointerCapture(sid);mv(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===sid)mv(e)});
const rel=e=>{if(e.pointerId!==sid)return;sid=null;ctl.x=ctl.y=0;$('knob').style.transform=''};st.addEventListener('pointerup',rel);st.addEventListener('pointercancel',rel);
for(const[id,k]of[['drop','drop'],['bUp','up'],['bDn','dn']]){const b=$(id),set=v=>{ctl[k]=v;b.classList.toggle('on',!!v)};
 b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);set(1);if(k!=='dn'&&G&&G.p.to==='ready')G.p.go=true});['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,()=>set(0)))}
addEventListener('keydown',e=>{keys[e.key]=true});addEventListener('keyup',e=>{keys[e.key]=false});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('blur',()=>{ctl.x=ctl.y=ctl.up=ctl.dn=ctl.drop=0;for(const k in keys)keys[k]=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.over){paused=true;$('bp').textContent='▶';engine(0)}});
let last=0,manual=false;
function loop(ms){requestAnimationFrame(loop);const dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(!G)return;
 if(!paused&&!G.over&&!manual){tick(dt);engine()}if(!G.over){camera(dt);fx(paused?0:dt,ms/1000);hud(dt)}rnd.render(scene,cam)}
function boot(){FT.encoding=T.sRGBEncoding;mkPuff();resize();loadHerc().catch(e=>console.warn(e)).then(()=>{start(0);menu();window.READY=true;requestAnimationFrame(loop)})}
