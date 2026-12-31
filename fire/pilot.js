'use strict';
const $=id=>document.getElementById(id),T=THREE;
const mat=c=>new T.MeshLambertMaterial({color:c});
const box=(p,w,h,d,c,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
const cyl=(p,r1,r2,h,c,x=0,y=0,z=0,seg=12)=>{const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,seg),mat(c));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m};
const light=(p,c,x,y,z)=>{const m=new T.Mesh(new T.SphereGeometry(.09,6,6),new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);p.add(m);return m};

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
const rnd=new T.WebGLRenderer({antialias:true});rnd.setPixelRatio(Math.min(devicePixelRatio,1.6));document.body.prepend(rnd.domElement);
const cam=new T.PerspectiveCamera(65,1,1,700);
function resize(){rnd.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:62;cam.updateProjectionMatrix()}
addEventListener('resize',resize);
const DT=radial([[0,'rgba(220,242,255,.95)'],[1,'rgba(120,190,255,0)']]);
let seed=1;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
let G=null,scene,flames,smoke=[],drops=[],ring,paused=false,snd,eng;
const AIR={x:12,y:N-14};
const nearBase=(x,y,m)=>x>=AIR.x-m&&x<AIR.x+24+m&&y>=AIR.y-m&&y<AIR.y+5+m;
function blob(t,cx,cy,r,v,keep){for(let y=cy-r-1;y<=cy+r+1;y++)for(let x=cx-r-1;x<=cx+r+1;x++)if(inb(x,y)&&!nearBase(x,y,2)&&Math.hypot(x-cx,y-cy)<r+R()*2-1&&t[I(x,y)]!==keep)t[I(x,y)]=v}
function makeMap(L){
 const t=new Uint8Array(N*N);
 for(let k=0;k<110;k++)blob(t,R()*N|0,R()*N|0,3+R()*6|0,FOREST);
 const lakes=[[20+R()*8|0,30+R()*12|0,8],[68+R()*10|0,62+R()*10|0,9],[50+R()*10|0,86,6]];lakes.forEach(l=>blob(t,l[0],l[1],l[2],WATER));
 const tx=56+R()*16|0,ty=20+R()*16|0;blob(t,tx,ty,9,GRASS,WATER);
 let h=0,k=0;while(h<L.houses&&k++<2000){const x=tx+(R()*15-7|0),y=ty+(R()*15-7|0),i=I(x,y);if(t[i]===GRASS&&(x+y)%2===0){t[i]=HOUSE;h++}}
 for(let y=AIR.y;y<AIR.y+5;y++)for(let x=AIR.x;x<AIR.x+24;x++)t[I(x,y)]=PAVE;
 return{t,town:[tx,ty],houses:h,lakes};
}
const gcv=document.createElement('canvas');gcv.width=gcv.height=N*8;const gx=gcv.getContext('2d');let gtex,dirty=false;
function paint(i){const x=i%N,y=i/N|0,px=x*8,py=y*8,t=G.t[i];gx.fillStyle=G.burnt[i]?'#2a231f':['#6c6f34','#3f4f24','#1f6390','','#77684a','#46494f'][t];gx.fillRect(px,py,8,8);
 const k=(i*7919)%97;for(let n=0;n<3;n++){gx.fillStyle=(n+k)%2?'rgba(255,255,220,.08)':'rgba(0,0,0,.12)';gx.fillRect(px+(k*n*5)%7,py+(k+n*3)%7,2,2)}
 if(G.wet[i]>0&&t!==WATER&&t!==PAVE){gx.fillStyle='rgba(25,45,80,.42)';gx.fillRect(px,py,8,8)}dirty=true}
function buildScene(){
 scene=new T.Scene();scene.background=new T.Color(0xc7a98a);scene.fog=new T.Fog(0xc7a98a,130,430);
 scene.add(new T.HemisphereLight(0xfff1dc,0x3f3522,.75));const sun=new T.DirectionalLight(0xffdcae,.8);sun.position.set(-30,50,20);scene.add(sun);
 gtex=new T.CanvasTexture(gcv);gtex.anisotropy=8;for(let i=0;i<N*N;i++)paint(i);
 const gr=new T.Mesh(new T.PlaneGeometry(N*S,N*S),new T.MeshLambertMaterial({map:gtex}));gr.rotation.x=-Math.PI/2;scene.add(gr);
 const out=new T.Mesh(new T.PlaneGeometry(2000,2000),mat(0x555a2c));out.rotation.x=-Math.PI/2;out.position.y=-.3;scene.add(out);
 for(let k=0;k<26;k++){const a=k/26*6.283+R()*.2,r=HW+40+R()*60,h=20+R()*40,m=new T.Mesh(new T.ConeGeometry(30+R()*30,h,5),mat(0x5d5a48));m.position.set(Math.cos(a)*r*1.1,h/2-2,Math.sin(a)*r*1.1);scene.add(m)}
 const list=[];for(let i=0;i<N*N;i++)if(G.t[i]===FOREST)for(let k=0;k<2;k++)list.push({i,x:W(i%N)+(R()-.5)*3.4,z:W(i/N|0)+(R()-.5)*3.4,s:1+R()*.9});
 const crown=new T.InstancedMesh(new T.ConeGeometry(1.1,2.8,6),mat(0xffffff),list.length),o=new T.Object3D(),col=new T.Color();G.trees={crown,at:{}};
 list.forEach((t,n)=>{o.position.set(t.x,1.5*t.s,t.z);o.scale.setScalar(t.s);o.updateMatrix();crown.setMatrixAt(n,o.matrix);crown.setColorAt(n,col.setHSL(.22+R()*.09,.38+R()*.2,.17+R()*.12));(G.trees.at[t.i]=G.trees.at[t.i]||[]).push(n)});
 crown.frustumCulled=false;scene.add(crown);
 G.hm={};for(let i=0;i<N*N;i++)if(G.t[i]===HOUSE){const g=new T.Group();box(g,2.6,1.6,2.2,[0xe8ddc8,0xd9c2a0,0xc9d3da][i%3],0,.8);const r=new T.Mesh(new T.ConeGeometry(2.2,1.4,4),mat([0xa8432f,0x55606e,0x8c5a3c][i%3]));r.position.y=2.3;r.rotation.y=Math.PI/4;g.add(r);g.position.set(W(i%N),0,W(i/N|0));scene.add(g);G.hm[i]=g}
 const ax=W(AIR.x),az=W(AIR.y);box(scene,88,.1,7,0x2f3237,ax+44,.1,az+12);for(let k=0;k<11;k++)box(scene,4,.1,.4,0xf0f0f0,ax+5+k*8,.2,az+12);
 box(scene,16,5,9,0x8796a5,ax+12,2.5,az+2);box(scene,17,.6,10,0x4d5966,ax+12,5.3,az+2);for(let k=0;k<3;k++)cyl(scene,1.6,1.6,4,0xdadfe4,ax+27+k*4,2,az+2);
 flames=new T.InstancedMesh(new T.PlaneGeometry(3.6,6).translate(0,2.6,0),new T.MeshBasicMaterial({map:FT,transparent:true,depthWrite:false}),2200);flames.frustumCulled=false;scene.add(flames);
 smoke=[];for(let n=0;n<70;n++){const s=new T.Sprite(new T.SpriteMaterial({map:ST,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);smoke.push({s,life:0})}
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
   const l=Math.hypot(dx,dy),al=(dx*wx+dy*wy)/l,k=(G.t[j]===FOREST?.012:G.t[j]===HOUSE?.018:.007)*(1+al*G.wind.s*2.2)*(l>1?.6:1)*G.fire[i]*(G.li===0?.5:1);if(Math.random()<k)add.push(j)}
  if(G.age[i]>(t===FOREST?30:t===HOUSE?22:16)){G.fire[i]=0;G.burnt[i]=1;if(t===FOREST){(G.trees.at[i]||[]).forEach(q=>G.trees.crown.setColorAt(q,new T.Color(0x14100c)));G.trees.crown.instanceColor.needsUpdate=true}
   if(t===HOUSE){G.lost++;const h=G.hm[i];h.scale.y=.3;h.traverse(o=>o.material&&o.material.color.set(0x241d18));tip('🏚️ בית נשרף')}paint(i)}
 }
 add.forEach(j=>G.fire[j]=Math.max(G.fire[j],.3));G.fireN=n;
}
function douse(px,pz,r,amt){const x0=C(px),y0=C(pz);let out=0;for(let y=y0-r;y<=y0+r;y++)for(let x=x0-r;x<=x0+r;x++)if(inb(x,y)&&Math.hypot(x-x0,y-y0)<=r+.3){const i=I(x,y);G.wet[i]=Math.max(G.wet[i],40);if(G.fire[i]>0){G.fire[i]-=amt;if(G.fire[i]<=0){G.fire[i]=0;G.age[i]=0;out++}}paint(i)}G.score+=out}
/* ---------- aircraft ---------- */
const KIND={plane:{n:'מטוס כיבוי',min:18,cruise:27,max:42,turn:1.15,rate:34,fill:55},heli:{n:'מסוק',min:-6,cruise:0,max:24,turn:1.8,rate:42,fill:48}};
const ctl={x:0,y:0,up:0,dn:0,drop:0},keys={};
function spawn(){
 const p=G.p,heli=p.k==='heli';p.m.position.set(W(AIR.x)+(heli?44:2),heli?1:1.2,W(AIR.y)+12);p.h=0;p.v=0;p.pitch=0;p.roll=0;p.takeoff=!heli;p.water=100;p.hp=100;
 cam.position.set(p.m.position.x-16,8,p.m.position.z);
}
function start(li){
 const endless=li<0,L=endless?{n:'משמרת בלי סוף',fires:3,waves:0,houses:20,wind:.6,head:6}:LEVELS[li];
 seed=endless?1+(Math.random()*1e6|0):211+li*5309;const m=makeMap(L);
 G={li,L,endless,t:m.t,town:m.town,houses:m.houses,lost:0,burnt:new Uint8Array(N*N),fire:new Float32Array(N*N),age:new Float32Array(N*N),wet:new Float32Array(N*N),
  wind:{a:Math.atan2(m.town[1]-48,m.town[0]-48)+(R()-.5),s:L.wind},waves:L.waves,next:55,acc:0,time:0,over:false,fireN:0,score:0};
 buildScene();for(let f=0;f<L.fires;f++)ignite();for(let n=0;n<L.head;n++)step();
 const k=save.k||'plane',mesh=k==='heli'?mHeli():mPlane();mesh.scale.setScalar(1.7);mesh.rotation.order='YZX';scene.add(mesh);G.p={k,m:mesh};spawn();paused=false;$('bp').textContent='⏸';
 $('menu').classList.add('hide');$('hud').classList.remove('hide');$('drop').classList.remove('on');ctl.drop=ctl.up=ctl.dn=0;
 const heli=k==='heli';$('bUp').textContent=heli?'▲':'מהר';$('bDn').textContent=heli?'▼':'לאט';
 tip(heli?'ג׳ויסטיק: קדימה/אחורה ופנייה. ▲▼ גובה. רחפו נמוך מעל אגם כדי למלא.':'ג׳ויסטיק: פנייה וגובה. מהר/לאט לשינוי מהירות. לאגם יורדים נמוך כדי לשאוב.',8);
 banner(L.n,heli?'ממריאים':'מזנקים');engine();
}
const ground=(x,z)=>{const a=C(x),b=C(z);if(!inb(a,b))return{h:0,water:false};const t=G.t[I(a,b)];return{h:t===FOREST&&!G.burnt[I(a,b)]?3:t===HOUSE?3:0,water:t===WATER}};
function fly(dt){
 const p=G.p,K=KIND[p.k],q=p.m.position,heli=p.k==='heli';
 let sx=cl(ctl.x+(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),-1,1),sy=cl(ctl.y+(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0),-1,1);
 const up=ctl.up||keys.w,dn=ctl.dn||keys.s;
 /* gently steer back when leaving the map */
 if(Math.abs(q.x)>HW||Math.abs(q.z)>HW){let d=Math.atan2(q.z,-q.x)-p.h;d=Math.atan2(Math.sin(d),Math.cos(d));sx=-cl(d*2,-1,1);tip('חוזרים לאזור הפעולה',1)}
 p.h-=sx*K.turn*dt;const g=ground(q.x,q.z);
 if(heli){const want=sy>0?sy*K.max:sy*6;p.v+=(want-p.v)*Math.min(1,dt*1.6);q.y=cl(q.y+((up?1:0)-(dn?1:0))*12*dt,g.water?2.6:g.h+1,60);p.pitch=-p.v/K.max*.3;p.roll+=(sx*.3-p.roll)*Math.min(1,dt*5)}
 else if(p.takeoff){p.v+=10*dt;if(p.v>18){p.pitch+=(.22-p.pitch)*dt*3;q.y+=p.v*Math.sin(p.pitch)*dt}if(q.y>9)p.takeoff=false;p.roll=0;p.h=0}
 else{const want=up?K.max:dn?K.min:K.cruise;p.v+=(want-p.v)*Math.min(1,dt*1.2);p.pitch+=(sy*.45-p.pitch)*Math.min(1,dt*3.5);p.roll+=(sx*.75-p.roll)*Math.min(1,dt*4);
  q.y=Math.min(65,q.y+p.v*Math.sin(p.pitch)*dt);
  if(g.water){if(q.y<1.6){q.y=1.6;p.pitch=Math.max(0,p.pitch)}}
  else if(q.y<g.h+1){q.y=g.h+2.5;p.pitch=.3;hurt(25,'פגעתם בקרקע! משכו למעלה')}}
 q.x+=Math.cos(p.h)*p.v*dt;q.z-=Math.sin(p.h)*p.v*dt;p.m.rotation.set(p.roll,p.h,p.pitch);
 /* water: scoop from lakes, drop on fires */
 const gn=ground(q.x,q.z);p.filling=gn.water&&q.y<(heli?7:5)&&p.water<100;
 if(p.filling){p.water=Math.min(100,p.water+K.fill*dt);for(let n=0;n<2;n++)part(q.x+(Math.random()-.5)*4,.4,q.z+(Math.random()-.5)*4,0,5,0,.5,1.6);if(p.water>=100)tip('המיכל מלא! אל האש',3)}
 const dropping=(ctl.drop||keys[' '])&&p.water>0&&!p.takeoff&&!p.filling;
 if(dropping){p.water=Math.max(0,p.water-K.rate*dt);p.acc=(p.acc||0)+dt;
  for(let n=0;n<3;n++)part(q.x+(Math.random()-.5)*3,q.y-1.2,q.z+(Math.random()-.5)*3,Math.cos(p.h)*p.v+(Math.random()-.5)*4,0,-Math.sin(p.h)*p.v+(Math.random()-.5)*4,4,2.4);
  if(p.acc>.1){const t=Math.sqrt(2*q.y/22);drops.push({land:1,t,x:q.x+Math.cos(p.h)*p.v*t,z:q.z-Math.sin(p.h)*p.v*t,r:q.y<22?3:4,a:(q.y<22?1.3:q.y<38?.9:.55)*p.acc*8});p.acc=0}
  if(p.water<=0)tip('נגמרו המים. חזרו לאגם 🔵',4)}
 p.dropping=dropping;
 const t=Math.sqrt(2*Math.max(0,q.y)/22);ring.position.set(q.x+Math.cos(p.h)*p.v*t,.6,q.z-Math.sin(p.h)*p.v*t);ring.visible=!p.takeoff&&p.water>0;
 /* heat over a fire */
 const a=C(q.x),b=C(q.z);if(inb(a,b)&&G.fire[I(a,b)]>0&&q.y<9)hurt(18*dt,'חם מדי! עלו גבוה יותר',true);
 if(p.hp<=0){banner('התרסקות','ממריאים מחדש');spawn()}else p.hp=Math.min(100,p.hp+2*dt);
}
let hurtT=0;function hurt(n,msg,soft){G.p.hp-=n;if(!soft||G.time-hurtT>2){hurtT=G.time;tip('⚠️ '+msg,2);navigator.vibrate&&navigator.vibrate(60)}}
/* ---------- effects ---------- */
let parts=[];
function part(x,y,z,vx,vy,vz,life,size){if(parts.length>260)return;const s=new T.Sprite(new T.SpriteMaterial({map:DT,transparent:true,depthWrite:false}));s.position.set(x,y,z);s.scale.setScalar(size);scene.add(s);parts.push({s,vx,vy,vz,life})}
const dm=new T.Object3D();
function fx(dt,now){
 let n=0;const lit=[];
 for(let i=0;i<N*N&&n<2197;i++)if(G.fire[i]>0){lit.push(i);for(let k=0;k<2;k++){const s=(.55+G.fire[i]*.75)*(G.t[i]===GRASS?.7:1.15)*(k?.75:1)*(1+Math.sin(now*(9+k*3)+i+k*2)*.22);
   dm.position.set(W(i%N)+Math.sin(i*3.1+k*2.4)*1.4,0,W(i/N|0)+Math.cos(i*1.7+k*2.4)*1.4);dm.rotation.set(0,Math.atan2(cam.position.x-dm.position.x,cam.position.z-dm.position.z),0);dm.scale.set(s,s,s);dm.updateMatrix();flames.setMatrixAt(n++,dm.matrix)}}
 flames.count=n;flames.instanceMatrix.needsUpdate=true;
 let spawnN=lit.length?2:0;
 for(const q of smoke){if(q.life<=0){if(spawnN>0&&Math.random()<.2){spawnN--;const i=lit[Math.random()*lit.length|0];q.life=1;q.s.position.set(W(i%N),5,W(i/N|0));q.s.visible=true}else continue}
  q.life-=dt*.14;const p=q.s.position;p.y+=dt*4;p.x+=Math.cos(G.wind.a)*G.wind.s*dt*6;p.z+=Math.sin(G.wind.a)*G.wind.s*dt*6;q.s.scale.setScalar(5+(1-q.life)*16);q.s.material.opacity=Math.max(0,q.life)*.6;if(q.life<=0)q.s.visible=false}
 parts=parts.filter(q=>{q.life-=dt;const p=q.s.position;p.x+=q.vx*dt;p.y+=q.vy*dt;p.z+=q.vz*dt;q.vy-=22*dt;q.s.scale.multiplyScalar(1+dt*.5);if(q.life<=0||p.y<0){scene.remove(q.s);q.s.material.dispose();return false}return true});
 if(dirty){gtex.needsUpdate=true;dirty=false}
}
function nearest(x,z,fn){let best=null,bd=1e12;for(let i=0;i<N*N;i++)if(fn(i)){const d=(W(i%N)-x)**2+(W(i/N|0)-z)**2;if(d<bd){bd=d;best=i}}return best==null?null:{x:W(best%N),z:W(best/N|0),d:Math.sqrt(bd)}}
function tick(dt){
 if(!G||G.over)return;G.time+=dt;G.acc+=dt;
 while(G.acc>=.5){G.acc-=.5;step()}
 fly(dt);
 drops=drops.filter(d=>{d.t-=dt;if(d.t>0)return true;douse(d.x,d.z,d.r,d.a);return false});
 const out=!G.fire.some(v=>v>0);G.next-=dt;
 if(G.endless){if(G.next<=0||out&&G.next<25){G.next=Math.max(25,50-G.time/30);ignite();G.wind.s=Math.min(1,.6+G.time/600);banner('מוקד החירום','מוקד אש חדש')}}
 else if(G.waves>0&&(G.next<=0||out&&G.next<28)){G.waves--;G.next=55;ignite();banner('מוקד החירום','מוקד אש חדש');beep(520,.5)}
 if(G.lost>G.houses*.5)finish(false);else if(!G.endless&&out&&!G.waves&&!G.fire.some(v=>v>0))finish(true);
}
function finish(win){
 G.over=true;engine(0);let st=0,extra='';
 if(win){st=1+(G.lost===0?1:0)+(G.time<120+G.li*40?1:0);save['l'+G.li]=Math.max(save['l'+G.li]||0,st);store()}
 if(G.endless){const s=Math.round(G.time);if(s>(save.best||0)){save.best=s;store();extra='<p>🏅 שיא חדש!</p>'}extra+=`<p>החזקתם ${s} שניות</p>`}
 show(`<h1>${win?'האש כבויה!':'העיירה אבדה'}</h1>${win?`<p class="st" style="font-size:40px">${'★'.repeat(st)}${'☆'.repeat(3-st)}</p>`:''}${extra}<p>כיביתם ${G.score} מוקדים<br>בתים שנשרפו: ${G.lost} מתוך ${G.houses}<br>זמן: ${Math.round(G.time)} שניות</p>`+
  (win&&G.li<LEVELS.length-1?`<button class="go" data-l="${G.li+1}">לשלב הבא</button>`:'')+`<button class="go" data-l="${G.li}">שוב</button><button data-menu>תפריט</button>`);
}
/* ---------- HUD ---------- */
const mx=$('map').getContext('2d');let mapT=0,goal=null;
function hud(dt){
 const p=G.p,q=p.m.position;
 $('gW').style.width=p.water+'%';$('gD').style.width=Math.max(0,p.hp)+'%';$('sA').textContent='גובה '+Math.round(q.y*4)+' מ׳'+(p.filling?' · שואב!':'');
 $('sF').textContent='🔥 '+G.fireN+(G.waves?' · עוד '+G.waves:'');$('sH').textContent='🏠 '+(G.houses-G.lost)+'/'+G.houses;
 mapT-=dt;if(mapT<=0){mapT=.2;const k=110/N;
  for(let i=0;i<N*N;i++){const t=G.t[i];mx.fillStyle=G.fire[i]>0?'#ff5a1f':t===HOUSE&&!G.burnt[i]?'#fff':G.burnt[i]?'#222':['#6c6f34','#3f4f24','#2d8fd0','','#444','#999'][t];mx.fillRect((i%N)*k,(i/N|0)*k,k+1,k+1)}
  mx.save();mx.translate((q.x+HW)/(N*S)*110,(q.z+HW)/(N*S)*110);mx.rotate(-p.h);mx.fillStyle='#ffe14d';mx.strokeStyle='#000';mx.beginPath();mx.moveTo(8,0);mx.lineTo(-5,-5);mx.lineTo(-5,5);mx.closePath();mx.fill();mx.stroke();mx.restore();
  goal=p.water<12?{n:'💧 למים',...nearest(q.x,q.z,i=>G.t[i]===WATER)}:{n:'🔥 לאש',...nearest(q.x,q.z,i=>G.fire[i]>0)}}
 const a=$('arrow');if(goal&&goal.d>18){let d=Math.atan2(-(goal.z-q.z),goal.x-q.x)-p.h;d=Math.atan2(Math.sin(d),Math.cos(d));a.style.visibility='visible';a.firstChild.textContent='⬆';a.firstChild.style.transform=`rotate(${-d}rad)`;a.lastChild.textContent=goal.n+' · '+Math.round(goal.d*4)+' מ׳'}else a.style.visibility='hidden';
}
function camera(dt){
 const p=G.p,q=p.m.position,back=p.k==='heli'?15:18,k=Math.min(1,dt*5),fx_=Math.cos(p.h),fz=-Math.sin(p.h);
 cam.position.x+=(q.x-fx_*back-cam.position.x)*k;cam.position.z+=(q.z-fz*back-cam.position.z)*k;cam.position.y+=(q.y+8-cam.position.y)*k;
 cam.lookAt(q.x+fx_*16,q.y-2,q.z+fz*16);
}
let tipT,banT;
function tip(s,sec=4){$('tip').textContent=s;clearTimeout(tipT);tipT=setTimeout(()=>$('tip').textContent='',sec*1000)}
function banner(a,b){const e=$('ban');e.children[0].textContent=a;e.children[1].textContent=b;e.style.opacity=1;clearTimeout(banT);banT=setTimeout(()=>e.style.opacity=0,2200)}
function audio(){try{snd=snd||new(window.AudioContext||window.webkitAudioContext)();snd.resume()}catch(e){}return snd}
function beep(f,d){if(!audio())return;const o=snd.createOscillator(),g=snd.createGain();o.frequency.value=f;g.gain.setValueAtTime(.06,snd.currentTime);g.gain.exponentialRampToValueAtTime(.001,snd.currentTime+d);o.connect(g).connect(snd.destination);o.start();o.stop(snd.currentTime+d)}
function engine(v){if(!audio())return;if(!eng){const o=snd.createOscillator(),g=snd.createGain(),f=snd.createBiquadFilter();o.type='sawtooth';f.type='lowpass';f.frequency.value=320;g.gain.value=0;o.connect(f).connect(g).connect(snd.destination);o.start();eng={o,g}}
 const p=G&&G.p;eng.g.gain.value=v===0||!p||save.mute?0:.035;if(p)eng.o.frequency.value=p.k==='heli'?48+p.v:58+p.v*1.7}
function show(h){const m=$('menu');m.innerHTML=h;m.classList.remove('hide');m.scrollTop=0}
function menu(){
 if(G){G.over=true;engine(0)}$('hud').classList.add('hide');let open=true;const k=save.k||'plane';
 show(`<h1>🔥 כוננות אש</h1><p>אתם הטייסים. שואבים מים מהאגם, טסים אל האש ומטילים.</p>
 <div class="pick"><button data-k="plane" class="${k==='plane'?'on':''}">✈️ מטוס כיבוי</button><button data-k="heli" class="${k==='heli'?'on':''}">🚁 מסוק</button></div>`+
 LEVELS.map((L,i)=>{const s=save['l'+i]||0,h=`<button class="lv" data-l="${i}" ${open?'':'disabled'}><span>${i+1}. ${L.n}</span><span class="st">${open?'★'.repeat(s)+'☆'.repeat(3-s):'🔒'}</span></button>`;open=!!s;return h}).join('')+
 `<button class="go" data-l="-1">🌡️ בלי סוף${save.best?' · שיא '+save.best+' ש׳':''}</button><button data-mute>${save.mute?'🔇 צליל כבוי':'🔊 צליל פועל'}</button><button data-ref>⚙️ רענון המשחק · גרסה 2</button><p><a class="alt" href="command.html">🗺️ מצב מפקד (המשחק הקודם)</a></p>`);
}
$('menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.l!==undefined)start(+d.l);else if(d.k){save.k=d.k;store();menu()}else if('mute'in d){save.mute=!save.mute;store();menu()}else if('menu'in d)menu();else if('ref'in d)location.reload()});
$('bm').onclick=menu;
$('bp').onclick=()=>{paused=!paused;$('bp').textContent=paused?'▶':'⏸';if(paused)engine(0)};
/* touch: joystick + hold buttons, each with its own finger */
const st=$('stick');let sid=null;
const mv=e=>{const r=st.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/55,y=(e.clientY-r.top-r.height/2)/55;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}ctl.x=x;ctl.y=-y;$('knob').style.transform=`translate(${x*45}px,${y*45}px)`};
st.addEventListener('pointerdown',e=>{sid=e.pointerId;st.setPointerCapture(sid);mv(e)});st.addEventListener('pointermove',e=>{if(e.pointerId===sid)mv(e)});
const rel=e=>{if(e.pointerId!==sid)return;sid=null;ctl.x=ctl.y=0;$('knob').style.transform=''};st.addEventListener('pointerup',rel);st.addEventListener('pointercancel',rel);
for(const[id,k]of[['drop','drop'],['bUp','up'],['bDn','dn']]){const b=$(id),set=v=>{ctl[k]=v;b.classList.toggle('on',!!v)};
 b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);set(1)});['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,()=>set(0)))}
addEventListener('keydown',e=>{keys[e.key]=true});addEventListener('keyup',e=>{keys[e.key]=false});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('blur',()=>{ctl.x=ctl.y=ctl.up=ctl.dn=ctl.drop=0;for(const k in keys)keys[k]=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.over){paused=true;$('bp').textContent='▶';engine(0)}});
let last=0,manual=false;
function loop(ms){requestAnimationFrame(loop);const dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(!G)return;
 if(!paused&&!G.over&&!manual){tick(dt);engine()}if(!G.over){camera(dt);fx(paused?0:dt,ms/1000);hud(dt)}rnd.render(scene,cam)}
resize();start(0);menu();requestAnimationFrame(loop);
