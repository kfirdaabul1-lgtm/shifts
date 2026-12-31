'use strict';
const $=id=>document.getElementById(id),N=56,H=N/2,T=THREE;
const GRASS=0,FOREST=1,WATER=2,DIRT=3,HOUSE=4,PAVE=5;
const UNITS={truck:{ic:'🚒',n:'כבאית',sp:4.2},heli:{ic:'🚁',n:'מסוק',sp:9},dozer:{ic:'🚜',n:'דחפור',sp:2.4},plane:{ic:'✈️',n:'מטוס כיבוי',sp:17}};
const LEVELS=[
 {n:'אש ראשונה',u:['truck'],fires:1,houses:6,wind:.15,forest:.2,tip:'בחרו את הכבאית ולחצו ליד האש. כשנגמרים המים היא חוזרת לבד למלא.'},
 {n:'עיניים מהאוויר',u:['truck','heli'],fires:2,houses:8,wind:.35,forest:.35,tip:'המסוק ממלא מהאגם וחוזר לאותה נקודה עד שהיא כבויה.'},
 {n:'קו הגנה',u:['truck','heli','dozer'],fires:2,houses:10,wind:.5,forest:.4,tip:'הדחפור חושף אדמה בדרך שהוא עובר. אש לא עוברת אותה.'},
 {n:'מטוס מכבה',u:['truck','heli','dozer','plane'],fires:3,houses:10,wind:.55,forest:.45,tip:'המטוס מטיל פס אדום מעכב אש לרוחב הרוח. שלחו אותו לפני החזית.'},
 {n:'רוח מזרחית',u:['truck','heli','dozer','plane'],fires:3,houses:12,wind:.75,forest:.45},
 {n:'יער בוער',u:['truck','heli','dozer','plane'],fires:4,houses:12,wind:.6,forest:.65},
 {n:'שתי חזיתות',u:['truck','truck','heli','dozer','plane'],fires:5,houses:14,wind:.65,forest:.5},
 {n:'שרב כבד',u:['truck','truck','heli','heli','dozer','plane'],fires:6,houses:16,wind:.85,forest:.55},
 {n:'הסופה',u:['truck','truck','heli','heli','dozer','plane'],fires:7,houses:18,wind:1,forest:.6},
 {n:'קיץ שחור',u:['truck','truck','heli','heli','dozer','plane','plane'],fires:8,houses:20,wind:1,forest:.65},
];
let save={};try{save=JSON.parse(localStorage.getItem('fire_v1'))||{}}catch(e){}
const store=()=>{try{localStorage.setItem('fire_v1',JSON.stringify(save))}catch(e){}};

/* ---------- renderer ---------- */
const rnd3=new T.WebGLRenderer({antialias:true});
rnd3.setPixelRatio(Math.min(devicePixelRatio,1.75));document.body.prepend(rnd3.domElement);
rnd3.shadowMap.enabled=true;rnd3.shadowMap.type=T.PCFSoftShadowMap;
const cam=new T.OrthographicCamera(-1,1,1,-1,1,400),look=new T.Vector3(),off=new T.Vector3(60,62,60);
let zoom=17,scene,flames,smoke,G=null,snd=null;
function resize(){const w=innerWidth,h=innerHeight;rnd3.setSize(w,h);const a=w/h,s=a<1?zoom:zoom*.75;cam.left=-s*a;cam.right=s*a;cam.top=s;cam.bottom=-s;cam.updateProjectionMatrix()}
function place(){look.x=Math.max(-H,Math.min(H,look.x));look.z=Math.max(-H,Math.min(H,look.z));cam.position.copy(look).add(off);cam.lookAt(look)}
addEventListener('resize',resize);

const mat=c=>new T.MeshLambertMaterial({color:c});
const box=(p,w,h,d,c,x=0,y=0,z=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
const cyl=(p,r1,r2,h,c,x=0,y=0,z=0,seg=12)=>{const m=new T.Mesh(new T.CylinderGeometry(r1,r2,h,seg),mat(c));m.position.set(x,y,z);m.castShadow=true;p.add(m);return m};
const light=(p,c,x,y,z)=>{const m=new T.Mesh(new T.SphereGeometry(.09,6,6),new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);p.add(m);return m};

/* ---------- models (front = +x) ---------- */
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

/* ---------- textures ---------- */
function radial(stops){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,38,2,32,32,31);stops.forEach(s=>g.addColorStop(s[0],s[1]));x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
function flameTex(){const c=document.createElement('canvas');c.width=64;c.height=96;const x=c.getContext('2d');const tongue=(w,h,col)=>{x.fillStyle=col;x.beginPath();x.moveTo(32,92-h);x.bezierCurveTo(32+w*.3,92-h*.6,32+w,92-h*.35,32+w*.7,80);x.quadraticCurveTo(32,100,32-w*.7,80);x.bezierCurveTo(32-w,92-h*.35,32-w*.3,92-h*.6,32,92-h);x.fill()};
 tongue(28,88,'rgba(226,60,8,.85)');tongue(19,62,'rgba(255,140,10,.95)');tongue(10,36,'rgba(255,232,120,1)');return new T.CanvasTexture(c)}
const FT=flameTex(),ST=radial([[0,'rgba(90,84,80,.75)'],[1,'rgba(90,84,80,0)']]),WT=radial([[0,'rgba(190,230,255,.95)'],[1,'rgba(120,190,255,0)']]),RT=radial([[0,'rgba(235,60,50,.95)'],[1,'rgba(200,30,30,0)']]);

/* ---------- map ---------- */
let seed=1;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const I=(x,y)=>y*N+x,inb=(x,y)=>x>=0&&y>=0&&x<N&&y<N,W=x=>x-H+.5,C=w=>Math.floor(w+H);
const BASE={x:3,y:N-14,w:20,h:11};
const inBase=(x,y,m=0)=>x>=BASE.x-m&&x<BASE.x+BASE.w+m&&y>=BASE.y-m&&y<BASE.y+BASE.h+m;
function blob(t,cx,cy,r,fn){for(let y=cy-r-2;y<=cy+r+2;y++)for(let x=cx-r-2;x<=cx+r+2;x++)if(inb(x,y)&&!inBase(x,y,1)&&Math.hypot(x-cx,y-cy)<r+R()*1.6-.8)fn(I(x,y))}
function makeMap(L){
 const t=new Uint8Array(N*N);
 let cover=0,tries=0;while(cover<L.forest*N*N*.75&&tries++<300)blob(t,R()*N|0,R()*N|0,2+R()*5|0,i=>{if(t[i]!==FOREST){t[i]=FOREST;cover++}});
 const lakes=[[10+R()*10|0,8+R()*10|0],[36+R()*10|0,34+R()*12|0]];lakes.forEach(l=>blob(t,l[0],l[1],4,i=>t[i]=WATER));
 const tx=34+R()*10|0,ty=10+R()*10|0;blob(t,tx,ty,7,i=>{if(t[i]===FOREST)t[i]=GRASS});
 let h=0;tries=0;while(h<L.houses&&tries++<900){const x=tx+(R()*13-6|0),y=ty+(R()*13-6|0),i=I(x,y);if(inb(x,y)&&t[i]===GRASS&&(x+y)%2===0){t[i]=HOUSE;h++}}
 let x=BASE.x+BASE.w,y=BASE.y+2;while(x!==tx||y!==ty){if(x!==tx)x+=Math.sign(tx-x);else y+=Math.sign(ty-y);const i=I(x,y);if(t[i]!==HOUSE&&t[i]!==WATER)t[i]=DIRT}
 for(let y=BASE.y;y<BASE.y+BASE.h;y++)for(let x=BASE.x;x<BASE.x+BASE.w;x++)t[I(x,y)]=PAVE;
 return{t,town:[tx,ty],houses:h};
}
const gcv=document.createElement('canvas');gcv.width=gcv.height=N*12;const gx=gcv.getContext('2d');let gtex;
function paint(i){const x=i%N,y=i/N|0,px=x*12,py=y*12,t=G.t[i];let c=['#6c6f34','#3f4f24','#245a7c','#8a6c48','#6e6650','#4a4e54'][t];
 if(G.burnt[i]&&t!==PAVE)c='#2b2420';gx.fillStyle=c;gx.fillRect(px,py,12,12);
 if(t!==PAVE){const k=(i*7919)%97;for(let n=0;n<5;n++){gx.fillStyle=(n+k)%2?'rgba(255,255,220,.07)':'rgba(0,0,0,.1)';gx.fillRect(px+(k*n*5)%10,py+(k+n*7)%10,2,2)}}
 if(G.ret[i]>0){gx.fillStyle='rgba(220,50,40,.75)';gx.fillRect(px,py,12,12)}
 else if(G.wet[i]>0){gx.fillStyle='rgba(30,50,80,.35)';gx.fillRect(px,py,12,12)}
 gtex.needsUpdate=true}
function buildScene(){
 scene=new T.Scene();scene.background=new T.Color(0x3d4128);
 scene.add(new T.HemisphereLight(0xfff1dc,0x3f3522,.62));const sun=new T.DirectionalLight(0xffdcae,.85);sun.position.set(-30,50,15);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 const sc=sun.shadow.camera;sc.left=sc.bottom=-42;sc.right=sc.top=42;scene.add(sun);
 gtex=new T.CanvasTexture(gcv);gtex.anisotropy=4;for(let i=0;i<N*N;i++)paint(i);
 const gr=new T.Mesh(new T.PlaneGeometry(N,N),new T.MeshLambertMaterial({map:gtex}));gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;scene.add(gr);
 /* trees: two per forest cell */
 const list=[];for(let i=0;i<N*N;i++)if(G.t[i]===FOREST)for(let k=0;k<2;k++)list.push({i,x:W(i%N)+(R()-.5)*.8,z:W(i/N|0)+(R()-.5)*.8,s:.7+R()*.6});
 const crown=new T.InstancedMesh(new T.IcosahedronGeometry(.42,0),mat(0xffffff),list.length),trunk=new T.InstancedMesh(new T.CylinderGeometry(.05,.08,.6,5),mat(0x6b5138),list.length),o=new T.Object3D(),col=new T.Color();
 G.trees={crown,trunk,list,at:{}};
 list.forEach((t,n)=>{o.position.set(t.x,.3*t.s,t.z);o.scale.setScalar(t.s);o.updateMatrix();trunk.setMatrixAt(n,o.matrix);o.position.y=.8*t.s;o.scale.set(t.s,t.s*1.15,t.s);o.rotation.y=R()*6;o.updateMatrix();crown.setMatrixAt(n,o.matrix);
  crown.setColorAt(n,col.setHSL(.22+R()*.08,.35+R()*.2,.2+R()*.12));(G.trees.at[t.i]=G.trees.at[t.i]||[]).push(n)});
 crown.castShadow=true;scene.add(crown,trunk);
 G.hm={};for(let i=0;i<N*N;i++)if(G.t[i]===HOUSE){const g=new T.Group();box(g,.8,.5,.7,[0xe8ddc8,0xd9c2a0,0xc9d3da][i%3],0,.25);const r=new T.Mesh(new T.ConeGeometry(.68,.45,4),mat([0xa8432f,0x55606e,0x8c5a3c][i%3]));r.position.y=.72;r.rotation.y=Math.PI/4;r.castShadow=true;g.add(r);g.position.set(W(i%N),0,W(i/N|0));scene.add(g);G.hm[i]=g}
 buildBase();
 flames=new T.InstancedMesh(new T.PlaneGeometry(1.25,1.9).translate(0,.8,0),new T.MeshBasicMaterial({map:FT,transparent:true,depthWrite:false}),1400);flames.frustumCulled=false;scene.add(flames);
 smoke=[];for(let n=0;n<90;n++){const s=new T.Sprite(new T.SpriteMaterial({map:ST,transparent:true,depthWrite:false}));s.visible=false;scene.add(s);smoke.push({s,life:0})}
 G.parts=[];
 G.mark=new T.Mesh(new T.RingGeometry(.7,.95,28),new T.MeshBasicMaterial({color:0xffd23f,side:T.DoubleSide,depthTest:false}));G.mark.rotation.x=-Math.PI/2;G.mark.visible=false;G.mark.renderOrder=5;scene.add(G.mark);
}
function buildBase(){
 const g=new T.Group();scene.add(g);const x0=BASE.x-H,z0=BASE.y-H,flat=(w,d,c,x,z,y=.03)=>box(g,w,.02,d,c,x0+x,y,z0+z);
 flat(19.4,2.4,0x34373c,10,9.4);for(let k=0;k<9;k++)flat(1.1,.14,0xf0f0f0,1.6+k*2.1,9.4,.05);
 const hg=new T.Group();box(hg,6,1.7,3,0x8796a5,0,.85);box(hg,6.2,.2,3.2,0x4d5966,0,1.8);box(hg,4,1.2,.1,0x2c343d,0,.6,1.52);hg.position.set(x0+4,0,z0+2);g.add(hg);
 for(let k=0;k<3;k++)cyl(g,.55,.55,1.3,0xdadfe4,x0+8.3+k*1.3,.65,z0+1);
 const hp=new T.Mesh(new T.RingGeometry(1.3,1.48,32),new T.MeshBasicMaterial({color:0xf2b213}));hp.rotation.x=-Math.PI/2;hp.position.set(x0+15,.06,z0+3);g.add(hp);
 flat(.25,1.4,0xffffff,14.6,3,.06);flat(.25,1.4,0xffffff,15.4,3,.06);flat(.8,.25,0xffffff,15,3,.06);
}

/* ---------- game ---------- */
function start(li){
 const endless=li<0,L=endless?{n:'משמרת קיץ',u:LEVELS[9].u,fires:3,houses:20,wind:.6,forest:.55}:LEVELS[li];
 seed=endless?1+(Math.random()*1e6|0):101+li*7717;
 const m=makeMap(L);
 G={li,L,endless,t:m.t,town:m.town,houses:m.houses,lost:0,burnt:new Uint8Array(N*N),fire:new Float32Array(N*N),age:new Float32Array(N*N),wet:new Float32Array(N*N),ret:new Float32Array(N*N),
  units:[],sel:0,time:0,acc:0,speed:1,over:false,burntN:0,fuelN:0,next:45,wind:{a:Math.atan2(m.town[1]-28,m.town[0]-28)+(R()-.5),s:L.wind}};
 for(const t of G.t)if(t!==WATER&&t!==PAVE&&t!==DIRT)G.fuelN++;
 buildScene();
 G.fireN=0;for(let f=0;f<L.fires;f++)ignite();
 /* the fire has a head start, and more outbreaks arrive during the mission */
 for(let n=0;n<(endless?8:li?5+li*2:0);n++)step();G.waves=endless||!li?0:1+li;G.next=endless?45:22;
 const cnt={};L.u.forEach(k=>addUnit(k,cnt[k]=(cnt[k]||0)+1));
 look.set((W(BASE.x+10)+W(m.town[0]))/2,0,(W(BASE.y+4)+W(m.town[1]))/2);zoom=19;resize();place();
 $('menu').classList.add('hide');$('top').classList.remove('hide');$('bar').classList.remove('hide');$('bs').textContent='×1';
 bar();tip(L.tip||'בחרו כלי למטה, ואז לחצו על המפה. גוררים להזזה, שתי אצבעות לזום.');banner('מוקד החירום',L.n);
}
function ignite(){
 for(let k=0;k<500;k++){const x=4+(R()*(N-8)|0),y=4+(R()*(N-8)|0),i=I(x,y),d=Math.hypot(x-G.town[0],y-G.town[1]);
  if((G.t[i]===FOREST||(k>300&&G.t[i]===GRASS))&&!G.burnt[i]&&!inBase(x,y,6)&&d>13&&d<27&&((G.town[0]-x)*Math.cos(G.wind.a)+(G.town[1]-y)*Math.sin(G.wind.a))/d>(k<250?.75:.2)){for(const[a,b]of[[0,0],[1,0],[0,1]]){const j=I(x+a,y+b);if(flammable(j))G.fire[j]=.7}G.lastFire=[x,y];return}}
}
const flammable=i=>(G.t[i]===FOREST||G.t[i]===GRASS||G.t[i]===HOUSE)&&!G.burnt[i];
function addUnit(k,n){
 const m={truck:mTruck,heli:mHeli,dozer:mDozer,plane:mPlane}[k]();scene.add(m);
 let x,z;if(k==='truck'){x=W(BASE.x+4+n*2.4);z=W(BASE.y+5.5)}else if(k==='dozer'){x=W(BASE.x+10);z=W(BASE.y+5.5)}else if(k==='heli'){x=W(BASE.x+15-(n-1)*3.6)-.5;z=W(BASE.y+3)-.5}else{x=W(BASE.x+1+(n-1)*5);z=W(BASE.y+9)}
 m.position.set(x,k==='heli'?.8:k==='plane'?.45:0,z);G.units.push({k,n,m,home:{x,z},water:100,path:null,target:null,state:'idle',t:0});
}
/* A* on the grid for ground units */
function path(sx,sy,tx,ty){
 const s=I(sx,sy);let goal=I(tx,ty);const g=new Float32Array(N*N).fill(1e9),from=new Int32Array(N*N).fill(-1),open=[[0,s]],done=new Uint8Array(N*N);g[s]=0;let best=s,bd=1e9;
 while(open.length){let bi=0;for(let k=1;k<open.length;k++)if(open[k][0]<open[bi][0])bi=k;const[,c]=open.splice(bi,1)[0];if(done[c])continue;done[c]=1;const cx=c%N,cy=c/N|0,h=Math.hypot(cx-tx,cy-ty);if(h<bd){bd=h;best=c}if(c===goal)break;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const x=cx+dx,y=cy+dy;if(!inb(x,y))continue;const j=I(x,y),t=G.t[j];if(t===WATER||t===HOUSE)continue;
   const nc=g[c]+Math.hypot(dx,dy)*(t===FOREST&&!G.burnt[j]?1.8:t===DIRT||t===PAVE?.7:1)+(G.fire[j]>0?6:0);if(nc<g[j]){g[j]=nc;from[j]=c;open.push([nc+Math.hypot(x-tx,y-ty)*.8,j])}}}
 const out=[];for(let c=best;c!==s&&c>=0;c=from[c])out.unshift([W(c%N),W(c/N|0)]);return out;
}
function nearest(x,z,fn){let best=null,bd=1e9;for(let i=0;i<N*N;i++)if(fn(i)){const d=(W(i%N)-x)**2+(W(i/N|0)-z)**2;if(d<bd){bd=d;best=i}}return best==null?null:{i:best,x:W(best%N),z:W(best/N|0),d:Math.sqrt(bd)}}
function douse(cx,cz,r,amt){const x0=C(cx),y0=C(cz);for(let y=y0-r;y<=y0+r;y++)for(let x=x0-r;x<=x0+r;x++)if(inb(x,y)&&Math.hypot(x-x0,y-y0)<=r+.3){const i=I(x,y);G.wet[i]=Math.max(G.wet[i],14);if(G.fire[i]>0){G.fire[i]-=amt;if(G.fire[i]<=0){G.fire[i]=0;G.age[i]=0}}paint(i)}}
const fireNear=(x,z,r)=>nearest(x,z,i=>G.fire[i]>0&&Math.hypot(W(i%N)-x,W(i/N|0)-z)<=r);
function move(u,tx,tz,sp,dt){const p=u.m.position,dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),s=sp*dt;if(d>.02)u.m.rotation.y=Math.atan2(-dz,dx);if(d<=s){p.x=tx;p.z=tz;return true}p.x+=dx/d*s;p.z+=dz/d*s;return false}
function order(u,x,z){
 if(u.k==='plane'){if(u.state!=='idle'){tip('המטוס עדיין בגיחה');return}u.target={x,z};u.state='taxi';u.water=100;banner('מטוס '+u.n,'מזנקים');beep(180,1.2,'sawtooth');return}
 if(u.k==='heli'){u.target={x,z};u.state=u.water>0?'go':'tofill';banner('מסוק '+u.n,'עיניים על האש');beep(90,.6,'square');return}
 const p=u.m.position;u.path=path(C(p.x),C(p.z),C(x),C(z));u.target={x,z};u.state='drive';beep(440,.12);
}
function unit(u,dt){
 const p=u.m.position,sp=UNITS[u.k].sp,d=u.m.userData;u.t+=dt;
 d.blink&&d.blink.forEach((l,n)=>l.visible=(u.t*3+n*.5)%1<.55);
 if(u.k==='truck'){
  const atHome=nearest(p.x,p.z,i=>G.t[i]===WATER||G.t[i]===PAVE);
  if(atHome&&atHome.d<2.2)u.water=Math.min(100,u.water+40*dt);
  const f=u.water>0&&fireNear(p.x,p.z,3.6);
  if(f){u.water-=7*dt;douse(f.x,f.z,1,.8*dt);spray(p.x,1.2,p.z,f.x,.2,f.z,WT);u.m.rotation.y=Math.atan2(-(f.z-p.z),f.x-p.x)}
  if(u.path&&u.path.length){if(!(f&&Math.hypot(u.target.x-p.x,u.target.z-p.z)<3)){const n=u.path[0];if(move(u,n[0],n[1],sp*(G.t[I(C(p.x),C(p.z))]===DIRT?1.5:1),dt))u.path.shift()}}
  else if(u.state==='drive')u.state='idle';
  else if(u.state==='idle'&&u.water<=0){const w=nearest(p.x,p.z,i=>(G.t[i]===GRASS||G.t[i]===DIRT||G.t[i]===PAVE)&&!G.fire[i]&&nbWater(i));const to=w&&w.d<atHome.d+6?w:atHome;u.back=u.target;u.path=path(C(p.x),C(p.z),C(to.x),C(to.z));u.state='refill';u.target=to}
  if(u.state==='refill'&&u.water>=100&&u.back){order(u,u.back.x,u.back.z);u.back=null}
 }else if(u.k==='dozer'){
  if(u.path&&u.path.length){const n=u.path[0];if(move(u,n[0],n[1],sp,dt)){u.path.shift();clear(C(n[0]),C(n[1]))}}else u.state='idle';
 }else if(u.k==='heli'){
  d.rotor.rotation.y+=dt*(u.state==='idle'?3:28);d.tail.rotation.z+=dt*30;d.bucket.visible=u.state!=='idle';
  const alt=u.state==='fill'?2.4:u.state==='idle'?.8:4.2;p.y+=(alt-p.y)*Math.min(1,dt*2.5);
  if(u.state==='tofill'){const w=nearest(p.x,p.z,i=>G.t[i]===WATER)||u.home;if(move(u,w.x,w.z,sp,dt))u.state='fill'}
  else if(u.state==='fill'){u.water=Math.min(100,u.water+55*dt);if(u.water>=100)u.state='go'}
  else if(u.state==='go'){const f=fireNear(u.target.x,u.target.z,6);const to=f||u.target;if(move(u,to.x,to.z,sp,dt)){if(f){douse(f.x,f.z,2,1.1);for(let k=0;k<16;k++)part(p.x+(Math.random()-.5)*2,p.y-2,p.z+(Math.random()-.5)*2,0,-4,0,WT,.8);u.water-=50;beep(300,.3,'triangle');u.state=u.water>0?'go':'tofill'}else u.state='home'}}
  else if(u.state==='home'){if(move(u,u.home.x,u.home.z,sp,dt))u.state='idle'}
 }else{
  d.props.forEach(q=>q.rotation.x+=dt*(u.state==='idle'?0:35));
  const rz=W(BASE.y+9);
  if(u.state==='taxi'){if(move(u,W(BASE.x),rz,3.5,dt)){u.state='takeoff';u.v=3;u.m.rotation.y=0}}
  else if(u.state==='takeoff'){u.v+=8*dt;p.x+=u.v*dt;if(u.v>11)p.y+=4*dt;if(p.x>W(BASE.x+BASE.w)){u.state='run';const a=G.wind.a+Math.PI/2,dx=Math.cos(a)*7,dz=Math.sin(a)*7,t=u.target;u.a={x:t.x-dx,z:t.z-dz};u.b={x:t.x+dx,z:t.z+dz}}}
  else if(u.state==='run'){p.y+=(7-p.y)*Math.min(1,dt);if(move(u,u.a.x,u.a.z,sp,dt))u.state='drop'}
  else if(u.state==='drop'){p.y+=(5-p.y)*Math.min(1,dt*2);const done=move(u,u.b.x,u.b.z,sp*.6,dt);for(let k=0;k<3;k++)part(p.x+(Math.random()-.5),p.y-.5,p.z+(Math.random()-.5),0,-6,0,RT,.8);
    const x0=C(p.x),y0=C(p.z);for(let y=y0-1;y<=y0+1;y++)for(let x=x0-1;x<=x0+1;x++)if(inb(x,y)){const i=I(x,y);if(G.t[i]!==WATER&&G.t[i]!==PAVE){G.ret[i]=70;if(G.fire[i]>0){G.fire[i]=Math.max(0,G.fire[i]-.7)}paint(i)}}if(done)u.state='rtb'}
  else if(u.state==='rtb'){if(move(u,W(BASE.x-4),rz,sp,dt)){u.state='land';u.m.rotation.y=0}}
  else if(u.state==='land'){p.x+=Math.max(3,(W(BASE.x+BASE.w-3)-p.x))*dt;p.y+=(.45-p.y)*Math.min(1,dt*1.6);if(p.x>W(BASE.x+BASE.w-5))u.state='park'}
  else if(u.state==='park'){p.y=.45;if(move(u,u.home.x,u.home.z,4,dt)){u.state='load';u.water=0;u.m.rotation.y=0}}
  else if(u.state==='load'){u.water+=7*dt;if(u.water>=100){u.water=100;u.state='idle';tip('המטוס מוכן לגיחה')}}
 }
}
const nbWater=i=>{const x=i%N,y=i/N|0;return[[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>inb(x+a,y+b)&&G.t[I(x+a,y+b)]===WATER)};
function clear(x,y){for(const[a,b]of[[0,0],[1,0],[0,1]]){if(!inb(x+a,y+b))continue;const i=I(x+a,y+b),t=G.t[i];if(t===GRASS||t===FOREST){if(t===FOREST)treesAt(i,0);G.t[i]=DIRT;G.fire[i]=0;paint(i)}}}
const zero=new T.Matrix4().makeScale(0,0,0),dark=new T.Color(0x15100c);
function treesAt(i,burn){const tr=G.trees;(tr.at[i]||[]).forEach(n=>{if(burn){tr.crown.setColorAt(n,dark);tr.crown.instanceColor.needsUpdate=true}else{tr.crown.setMatrixAt(n,zero);tr.trunk.setMatrixAt(n,zero);tr.crown.instanceMatrix.needsUpdate=tr.trunk.instanceMatrix.needsUpdate=true}})}
/* fire spread, twice a second */
function step(){
 const wx=Math.cos(G.wind.a),wy=Math.sin(G.wind.a),add=[];let n=0;
 for(let i=0;i<N*N;i++){
  if(G.wet[i]>0){G.wet[i]-=.5;if(G.wet[i]<=0)paint(i)}if(G.ret[i]>0){G.ret[i]-=.5;if(G.ret[i]<=0)paint(i)}
  if(G.fire[i]<=0)continue;n++;const x=i%N,y=i/N|0,t=G.t[i];G.age[i]+=.5;G.fire[i]=Math.min(1,G.fire[i]+.08);
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const a=x+dx,b=y+dy;if(!inb(a,b))continue;const j=I(a,b);if(G.fire[j]>0||!flammable(j)||G.wet[j]>0||G.ret[j]>0)continue;
   const l=Math.hypot(dx,dy),al=(dx*wx+dy*wy)/l,k=(G.t[j]===FOREST?.052:G.t[j]===HOUSE?.075:.038)*(1+al*G.wind.s*2.2)*(l>1?.6:1)*G.fire[i]*(G.li===0?.5:1);if(Math.random()<k)add.push(j)}
  if(G.age[i]>(t===FOREST?24:t===HOUSE?18:13)){G.fire[i]=0;G.burnt[i]=1;G.burntN++;if(t===FOREST)treesAt(i,1);if(t===HOUSE){G.lost++;const h=G.hm[i];h.scale.y=.35;h.traverse(o=>o.material&&o.material.color.set(0x241d18));tip('🏚️ בית נשרף');beep(120,.5,'sawtooth')}paint(i)}
 }
 add.forEach(j=>G.fire[j]=Math.max(G.fire[j],.3));G.fireN=n;
}
function finish(win){
 G.over=true;let st=0;
 if(win){st=1+(G.lost===0?1:0)+(G.burntN<G.fuelN*.1?1:0);save['l'+G.li]=Math.max(save['l'+G.li]||0,st);store()}
 let extra='';if(G.endless){const s=Math.round(G.time);if(s>(save.best||0)){save.best=s;store();extra='<p>🏅 שיא חדש!</p>'}extra+=`<p>החזקתם ${s} שניות</p>`}
 const li=G.li;show(`<h1>${win?'האש כבויה!':'העיירה אבדה'}</h1>${win?`<p class="st" style="font-size:40px">${'★'.repeat(st)}${'☆'.repeat(3-st)}</p>`:''}${extra}<p>בתים שנשרפו: ${G.lost} מתוך ${G.houses}<br>שטח שנשרף: ${Math.round(G.burntN/G.fuelN*100)}%</p>`+
  (win&&li<LEVELS.length-1?`<button class="go" data-l="${li+1}">לשלב הבא</button>`:'')+`<button class="go" data-l="${li}">שוב</button><button data-menu>תפריט</button>`);
}
/* ---------- effects ---------- */
function part(x,y,z,vx,vy,vz,tex,life){if(G.parts.length>140)return;const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));s.position.set(x,y,z);s.scale.setScalar(.7);scene.add(s);G.parts.push({s,vx,vy,vz,life})}
function spray(x,y,z,tx,ty,tz,tex){const t=.45;part(x,y,z,(tx-x)/t+(Math.random()-.5),(ty-y)/t+2,(tz-z)/t+(Math.random()-.5),tex,t)}
const dm=new T.Object3D();
function fx(dt,now){
 let n=0;const lit=[];
 for(let i=0;i<N*N&&n<1399;i++)if(G.fire[i]>0){lit.push(i);for(let k=0;k<2;k++){const s=(.6+G.fire[i]*.8)*(G.t[i]===GRASS?.85:1.3)*(k?.7:1)*(1+Math.sin(now*(9+k*3)+i+k*2)*.22);
   dm.position.set(W(i%N)+Math.sin(i*3.1+k*2.4)*.38,k*.2,W(i/N|0)+Math.cos(i*1.7+k*2.4)*.38);dm.quaternion.copy(cam.quaternion);dm.scale.set(s,s,s);dm.updateMatrix();flames.setMatrixAt(n++,dm.matrix)}}
 flames.count=n;flames.instanceMatrix.needsUpdate=true;
 let spawn=Math.min(3,lit.length?1+(lit.length>40):0);
 for(const q of smoke){if(q.life<=0){if(spawn>0&&Math.random()<.25){spawn--;const i=lit[Math.random()*lit.length|0];q.life=1;q.s.position.set(W(i%N),1.3,W(i/N|0));q.s.visible=true}else continue}
  q.life-=dt*.22;const p=q.s.position;p.y+=dt*1.4;p.x+=Math.cos(G.wind.a)*G.wind.s*dt*3;p.z+=Math.sin(G.wind.a)*G.wind.s*dt*3;q.s.scale.setScalar(1.5+(1-q.life)*4.5);q.s.material.opacity=Math.max(0,q.life)*.8;if(q.life<=0)q.s.visible=false}
 G.parts=G.parts.filter(q=>{q.life-=dt;const p=q.s.position;p.x+=q.vx*dt;p.y+=q.vy*dt;p.z+=q.vz*dt;q.vy-=6*dt;if(q.life<=0||p.y<0){scene.remove(q.s);q.s.material.dispose();return false}return true});
}
function tick(dt){
 if(!G||G.over)return;G.time+=dt;G.acc+=dt;
 while(G.acc>=.5){G.acc-=.5;step()}
 G.units.forEach(u=>unit(u,dt));
 G.wind.a+=Math.sin(G.time*.05)*dt*.015;
 if(G.endless){G.next-=dt;if(G.next<=0){G.next=Math.max(20,50-G.time/20);ignite();G.wind.s=Math.min(1,.6+G.time/600);banner('מוקד החירום','מוקד אש חדש')}if(G.lost>G.houses*.5)finish(false)}
 else if(G.lost>G.houses*.5)finish(false);
 else{G.next-=dt;const out=!G.fire.some(v=>v>0);if(G.waves>0&&(G.next<=0||(out&&G.next<15))){G.waves--;G.next=Math.max(16,28-G.li);ignite();banner('מוקד החירום','מוקד אש חדש');beep(520,.5,'square')}else if(out&&!G.waves&&G.time>3)finish(true)}
}
/* ---------- UI ---------- */
function bar(){$('bar').innerHTML=G.units.map((u,i)=>`<button class="u" data-u="${i}"><b>${UNITS[u.k].ic}</b>${UNITS[u.k].n}<small></small><em><s></s></em></button>`).join('')}
const STATE={idle:'ממתין',drive:'בדרך',refill:'ממלא',go:'תוקף',tofill:'למילוי',fill:'שואב',home:'חוזר',taxi:'מסיע',takeoff:'ממריא',run:'בדרך',drop:'מטיל!',rtb:'חוזר',land:'נוחת',park:'חונה',load:'טוען'};
function hud(){
 const u=G.units[G.sel];
 [...$('bar').children].forEach((b,i)=>{const v=G.units[i];b.classList.toggle('on',i===G.sel);b.querySelector('small').textContent=STATE[v.state];b.querySelector('s').style.width=(v.k==='dozer'?100:v.water)+'%'});
 $('sF').textContent='🔥 '+G.fireN+(G.waves?' · עוד '+G.waves:'');$('sH').textContent='🏠 '+(G.houses-G.lost)+'/'+G.houses;
 const a=G.wind.a,sx=Math.cos(a)-Math.sin(a),sy=(Math.cos(a)+Math.sin(a))*.6;$('sW').textContent='רוח '+'→↘↓↙←↖↑↗'.match(/./gu)[(Math.round(Math.atan2(sy,sx)/(Math.PI/4))+8)%8];
 G.mark.visible=!!u;if(u)G.mark.position.set(u.m.position.x,.1,u.m.position.z);
}
let tipT,banT;
function tip(s){$('tip').textContent=s;clearTimeout(tipT);tipT=setTimeout(()=>$('tip').textContent='',6000)}
function banner(a,b){const e=$('ban');e.children[0].textContent=a;e.children[1].textContent=b;e.style.opacity=1;clearTimeout(banT);banT=setTimeout(()=>e.style.opacity=0,2200)}
function beep(f,d,type='sine'){try{snd=snd||new(window.AudioContext||window.webkitAudioContext)();const o=snd.createOscillator(),g=snd.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.05,snd.currentTime);g.gain.exponentialRampToValueAtTime(.001,snd.currentTime+d);o.connect(g).connect(snd.destination);o.start();o.stop(snd.currentTime+d)}catch(e){}}
function show(h){const m=$('menu');m.innerHTML=h;m.classList.remove('hide');m.scrollTop=0}
function menu(){
 if(G)G.over=true;$('top').classList.add('hide');$('bar').classList.add('hide');$('tip').textContent='';$('ban').style.opacity=0;
 let open=true;show(`<h1>🔥 כוננות אש</h1><p>פקדו על כבאיות, מסוקים, דחפורים ומטוסי כיבוי, והצילו את העיירה.</p>`+
  LEVELS.map((L,i)=>{const s=save['l'+i]||0,h=`<button class="lv" data-l="${i}" ${open?'':'disabled'}><span>${i+1}. ${L.n}</span><span class="st">${open?'★'.repeat(s)+'☆'.repeat(3-s):'🔒'}</span></button>`;open=!!s;return h}).join('')+
  `<button class="go" data-l="-1">🌡️ משמרת קיץ (בלי סוף)${save.best?' · שיא '+save.best+' ש׳':''}</button><button data-ref>⚙️ רענון המשחק · גרסה 1</button>`);
}
$('menu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.l!==undefined)start(+b.dataset.l);else if('menu'in b.dataset)menu();else if('ref'in b.dataset)location.reload()});
$('bar').addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(!b)return;G.sel=+b.dataset.u;const p=G.units[G.sel].m.position;if(G.units[G.sel].state!=='idle'){look.set(p.x,0,p.z);place()}beep(600,.08)});
$('bm').onclick=menu;
$('bs').onclick=()=>{G.speed=G.speed===1?2:G.speed===2?0:1;$('bs').textContent=G.speed?'×'+G.speed:'⏸'};
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0),pts=new Map();let moved=0,pinch=0;
const hit=(x,y)=>{ray.setFromCamera({x:x/innerWidth*2-1,y:-y/innerHeight*2+1},cam);return ray.ray.intersectPlane(ground,new T.Vector3())};
const cv=rnd3.domElement;
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===1)moved=0;else moved=99;pinch=0});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p||!G)return;const ox=p.x,oy=p.y;p.x=e.clientX;p.y=e.clientY;
 if(pts.size===1){moved+=Math.abs(p.x-ox)+Math.abs(p.y-oy);if(moved>8){const a=hit(ox,oy),b=hit(p.x,p.y);look.add(a.sub(b));place()}}
 else{const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch){zoom=Math.max(8,Math.min(34,zoom*pinch/d));resize()}pinch=d}});
const up=e=>{if(pts.delete(e.pointerId)&&e.type==='pointerup'&&!pts.size&&moved<=8&&G&&!G.over){const h=hit(e.clientX,e.clientY);if(Math.abs(h.x)<H&&Math.abs(h.z)<H)order(G.units[G.sel],h.x,h.z)}pinch=0};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
addEventListener('wheel',e=>{zoom=Math.max(8,Math.min(34,zoom*(e.deltaY>0?1.1:.9)));resize()});
let last=0;
function loop(ms){requestAnimationFrame(loop);const dt=Math.min(.05,(ms-last)/1000||0);last=ms;if(!G)return;for(let k=0;k<G.speed;k++)tick(dt);fx(G.speed?dt:0,ms/1000);if(!G.over)hud();rnd3.render(scene,cam)}
start(0);menu();resize();requestAnimationFrame(loop);
