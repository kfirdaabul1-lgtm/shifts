'use strict';
/* 3D view. Game units: x,y on a plane; 3D: X = x-200, Z = y-200. #cv is a transparent 2D layer on top (bars + touch). */
const cv=document.getElementById('cv'),g=cv.getContext('2d'),gl=document.getElementById('gl');
const R3={yaw:.14,pitch:1.02,zoom:1,w:1,h:1};
const T=THREE, V=new T.Vector3();
let ren=null,scene,cam,sun,hemi,fire,lamp,baseG,wallG,fireMesh,flames=[];
try{ren=new T.WebGLRenderer({canvas:gl,antialias:true,powerPreference:'high-performance'})}catch(e){}
const MC={};const mat=c=>MC[c]||(MC[c]=new T.MeshLambertMaterial({color:c}));
const BM={};const bmat=c=>BM[c]||(BM[c]=new T.MeshBasicMaterial({color:c}));
const G={box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,10),cone:new T.ConeGeometry(1,1,8),pyr:new T.ConeGeometry(1,1,4),sph:new T.SphereGeometry(1,10,8),disc:new T.CircleGeometry(1,14)};
function M(geo,c,sx,sy,sz,x,y,z,par,o){const m=new T.Mesh(G[geo],typeof c==='string'?mat(c):c);m.scale.set(sx,sy,sz);m.position.set(x,y,z);
  m.castShadow=!(o&&o.nc);m.receiveShadow=true;(par||scene).add(m);return m}
const box=(c,w,h,d,x,y,z,p,o)=>M('box',c,w,h,d,x,y+h/2,z,p,o);
const cyl=(c,r,h,x,y,z,p,o)=>M('cyl',c,r,h,r,x,y+h/2,z,p,o);
const cone=(c,r,h,x,y,z,p,o)=>M('cone',c,r,h,r,x,y+h/2,z,p,o);
const ball=(c,r,x,y,z,p,o)=>M('sph',c,r,r,r,x,y,z,p,o);
const srnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};

function init3d(){
  scene=new T.Scene();scene.background=new T.Color('#9db8c9');scene.fog=new T.Fog('#9db8c9',700,1500);
  cam=new T.PerspectiveCamera(40,1,10,3000);
  ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
  hemi=new T.HemisphereLight('#dfeaff','#56503c',.75);scene.add(hemi);
  sun=new T.DirectionalLight('#fff1d6',.8);sun.position.set(-220,340,160);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-340,right:340,top:340,bottom:-340,near:50,far:900});sun.shadow.bias=-.0015;scene.add(sun);
  fire=new T.PointLight('#ff9a3c',0,240,1.6);fire.position.set(34,16,48);scene.add(fire);
  lamp=new T.PointLight('#ffd58a',0,200,1.6);lamp.position.set(-6,26,46);scene.add(lamp);
  const flat=(c,w,d,x,z,y)=>{const m=box(c,w,1,d,x,y-1,z,scene,{nc:1});return m};
  flat('#55693c',2600,2600,0,0,0);
  for(let i=0;i<90;i++){const x=(srnd(i)-.5)*1100,z=(srnd(i+500)-.5)*1100;flat(['#4d6136','#5f7342','#65683f'][i%3],30+srnd(i+9)*70,30+srnd(i+19)*70,x,z,.05+i*.001)}
  flat('#4e4d48',34,2600,0,0,.3);flat('#4e4d48',2600,34,0,0,.31);
  for(let i=-1200;i<1200;i+=32){flat('#bdb690',3,14,0,i,.4);flat('#bdb690',14,3,i,0,.41)}
  /* forest, rocks, ruined houses, car wrecks */
  const spots=[];for(let i=0;spots.length<150&&i<900;i++){const a=srnd(i*3)*TAU,r=285+srnd(i*3+1)*430,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<34||Math.abs(z)<34)continue;spots.push([x,z,.7+srnd(i*3+2)*.8])}
  const inst=(geo,c,list)=>{const m=new T.InstancedMesh(geo,mat(c),list.length),d=new T.Object3D();list.forEach(([x,y,z,sx,sy,sz],i)=>{d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.updateMatrix();m.setMatrixAt(i,d.matrix)});m.castShadow=true;scene.add(m)};
  const trees=spots.slice(0,125);
  inst(G.cyl,'#5a3f2a',trees.map(([x,z,s])=>[x,7*s,z,3*s,14*s,3*s]));
  inst(G.cone,'#2f4d2a',trees.map(([x,z,s])=>[x,24*s,z,14*s,28*s,14*s]));
  inst(G.cone,'#3b5f33',trees.map(([x,z,s])=>[x,36*s,z,10*s,22*s,10*s]));
  inst(G.sph,'#7b7b70',spots.slice(125).map(([x,z,s])=>[x,3,z,8*s,5*s,7*s]));
  [[-300,-90],[300,110],[-110,310],[120,-330],[330,-300],[-340,300]].forEach(([x,z],i)=>{const h=new T.Group();h.position.set(x,0,z);h.rotation.y=i*1.3;scene.add(h);
    box(['#8d8272','#7d6b5c','#84807a'][i%3],46,24,34,0,0,0,h);const r=M('pyr','#5c3a31',36,18,28,0,33,0,h);r.rotation.y=Math.PI/4;
    for(const k of[-12,12])box('#1d2224',9,9,1,k,9,17.5,h,{nc:1});box('#2a1c14',8,15,1,0,0,17.5,h,{nc:1})});
  [[9,-270,.3],[-8,285,-.5],[265,9,1.7],[-290,-8,1.4]].forEach(([x,z,r],i)=>{const c=new T.Group();c.position.set(x,0,z);c.rotation.y=r;scene.add(c);
    const col=['#7a3b32','#3f5a73','#8a7a45','#555b60'][i];box(col,15,7,32,0,4,0,c);box(col,14,7,15,0,11,-2,c);for(const a of[-7,7])for(const b of[-10,10]){const w=cyl('#17181a',4,3,a,1,b,c);w.rotation.z=Math.PI/2}});
  baseG=new T.Group();wallG=new T.Group();scene.add(baseG,wallG);
  /* campfire */
  cyl('#4b4640',8,2,34,0,48,scene,{nc:1});for(let i=0;i<3;i++){const f=M('cone',bmat(['#ff7a1a','#ffb52e','#ffe27a'][i]),4.5-i,11-i*2,4.5-i,34,7,48,scene,{nc:1});flames.push(f)}
}

/* ---------- shelter, buildings, wall ---------- */
function church(p){
  box('#cfc5ae',38,30,62,-4,0,-6,p);
  const roof=(c,x,w,rz)=>{const m=box(c,w,3,66,x,0,-6,p);m.position.y=38.5;m.rotation.z=rz};
  roof('#8e3f33',-14.5,27,.69);roof('#a84d3d',6.5,27,-.69);
  for(const z of[-36.5,24.5]){const m=M('pyr','#cfc5ae',27,17,1.2,-4,38,z,p);m.rotation.y=Math.PI/4;m.scale.set(26,16,1.4)}
  box('#bdb29a',20,62,20,-4,0,32,p);const s=M('pyr','#7d332a',16,26,16,-4,75,32,p);s.rotation.y=Math.PI/4;
  box('#4a2f20',2.5,16,2.5,-4,87,32,p);box('#4a2f20',10,2.5,2.5,-4,96,32,p);
  box('#4a2f20',10,17,1,-4,0,42.5,p,{nc:1});ball('#2b2117',4,-4,44,42,p,{nc:1});
  for(const z of[-26,-6,14])for(const x of[-23.4,15.4])box(winMat,1,11,7,x,12,z,p,{nc:1});
}
let carMesh=null;
const glass=new THREE.MeshLambertMaterial({color:'#bfeaf0',transparent:true,opacity:.42});
const winMat=new THREE.MeshBasicMaterial({color:'#31414d'});

function buildBase(){
  baseG.clear();const u=S.up,W=WR();
  box('#8a775a',W*2,.8,W*2,0,.1,0,baseG,{nc:1});
  box('#77674d',26,.3,W-30,0,.9,(W+30)/2,baseG,{nc:1});
  church(baseG);
  /* greenhouse */
  for(let b=0;b<Math.min(u.farm+(u.land||1)-1,6);b++){const x=-92+(b%2)*34,z=30+Math.floor(b/2)*27;if(z>W-12)continue;
    box('#6b5136',31,3,23,x,0,z,baseG);for(let i=0;i<4;i++)for(const k of[-5,5])cone('#5fae3c',3,8,x-11+i*7.4,3,z+k,baseG,{nc:1});
    for(const a of[-15,15]){for(const c of[-11,11])box('#e8f4f2',1.6,13,1.6,x+a,0,z+c,baseG);box('#e8f4f2',1.6,1.6,23,x+a,13,z,baseG)}
    for(const s of[-1,1]){const m=box(glass,17,.8,23,x+s*7.6,0,z,baseG,{nc:1});m.position.y=16.6;m.rotation.z=-s*.45}
    box('#e8f4f2',1.6,1.6,24,x,19.6,z,baseG)}
  /* well + pump */
  {const x=66,z=36;cyl('#8f8c80',12,9,x,0,z,baseG);cyl('#3b7fb0',9,.6,x,9,z,baseG,{nc:1});for(const k of[-11,11])box('#5a3f2a',2.4,23,2.4,x+k,0,z,baseG);
    const rf=M('pyr','#7a4a32',18,9,12,x,27.5,z,baseG);rf.rotation.y=Math.PI/4;
    box('#2f6f9f',11,9,9,x+21,0,z,baseG);cyl('#9aa5aa',1.6,14,x+21,9,z,baseG);box('#9aa5aa',12,2.4,2.4,x+15,21,z,baseG);
    for(let i=1;i<u.well;i++){const tx=x+24-((i-1)%2)*22,tz=z+22+Math.floor((i-1)/2)*20;if(tz>W-12)continue;cyl('#3f86b8',8,15,tx,0,tz,baseG);cyl('#d8e4ea',8.6,2,tx,15,tz,baseG)}}
  /* fuel depot + the truck */
  {const x=88,z=-6;box('#55504a',34,1.4,34,x,0,z,baseG,{nc:1});for(let i=0;i<u.fuel+1;i++){const bx=x-9+(i%3)*9.5,bz=z-7+Math.floor(i/3)*12;cyl(i%2?'#b23a2a':'#c9781e',4.2,11,bx,0,bz,baseG);cyl('#3a3a3a',4.5,1,bx,7,bz,baseG,{nc:1})}
    if(u.fuel>=3){const t=cyl('#cfd3d6',7,28,x,0,z+13,baseG);t.rotation.z=Math.PI/2;t.position.y=10}}
  carMesh=new T.Group();carMesh.position.set(40,0,W-26);baseG.add(carMesh);
  box('#3f6f4a',17,9,34,0,5,0,carMesh);box('#35603f',16,9,13,0,14,6,carMesh);box('#9fd0e8',14,5,1,0,16,12.8,carMesh,{nc:1});for(const a of[-9,9])for(const b of[-11,11]){const w=cyl('#17181a',5,3.4,a,1,b,carMesh);w.rotation.z=Math.PI/2}
  /* housing: tents then cabins */
  for(let i=0;i<u.house+(u.land||1)-1;i++){const x=50+(i%3)*27,z=-94+Math.floor(i/3)*27;if(x>W-14)continue;
    if(i<2){const t=M('pyr',i?'#5d7a4a':'#7d7248',17,18,17,x,9,z,baseG);t.rotation.y=Math.PI/4;box('#20180f',6,8,1,x,0,z+9.5,baseG,{nc:1})}
    else{box('#8a6440',22,14,20,x,0,z,baseG);const r=M('pyr','#6b3529',18,11,16,x,19.5,z,baseG);r.rotation.y=Math.PI/4;box(winMat,6,5,1,x-4,5,z+10.4,baseG,{nc:1});box('#2a1c14',5,9,1,x+5,0,z+10.4,baseG,{nc:1})}}
  for(const[k,x,z]of[['shop',-78,-76],['clinic',-84,-20],['radio',-26,-92]])if(!u[k]){box('#a8946c',30,.6,24,x,.6,z,baseG,{nc:1});for(const a of[-15,15])for(const b of[-12,12])box('#e0b450',2,7,2,x+a,0,z+b,baseG)}
  {const x=W*.66,z=W*.72;box('#4c5544',24,12,18,x,0,z,baseG);box('#333a30',27,3,21,x,12,z,baseG);for(let i=0;i<u.gun;i++)box('#8a7a45',5,5,5,x-12+i*6,0,z+13,baseG)}
  if(u.shop){const x=-78,z=-76;box('#6e5138',34,14,24,x,0,z,baseG);box('#3d4448',38,3,28,x,15,z,baseG);for(let i=0;i<u.shop;i++)box('#a9824f',16,3,4,x+28,i*3.1,z+6,baseG);cyl('#3d4448',3,14,x-12,17,z-6,baseG)}
  if(u.clinic){const x=-84,z=-20;box('#e8e4da',28,15,22,x,0,z,baseG);box('#b9b4a8',31,3,25,x,15,z,baseG);box('#c0392b',10,1,3,x,18,z,baseG,{nc:1});box('#c0392b',3,1,10,x,18.2,z,baseG,{nc:1})}
  if(u.radio){const x=-26,z=-92;for(let i=0;i<4;i++){box('#8b9499',8-i*1.4,15,8-i*1.4,x,i*15,z,baseG)}ball(bmat('#ff3b30'),2.5,x,63,z,baseG,{nc:1});box('#8b9499',16,1,1,x,54,z,baseG)}
  for(let i=0;i<14;i++){const x=(srnd(i+40)-.5)*W*1.7,z=(srnd(i+80)-.5)*W*1.7;if(Math.abs(x)<46&&z>-50&&z<60||Math.abs(x)<W*.55&&Math.abs(z)<W*.55)continue;
    i%2?box('#9b7446',8,8,8,x,0,z,baseG):cyl('#5f6b4a',4,10,x,0,z,baseG)}
}
function buildWall(){
  wallG.clear();const u=S.up,W=WR(),lv=u.wall,hpw=S.wall/wallMax(lv),H=13+lv*2.4;
  const col=lv<3?'#7a5130':lv<5?'#9b988c':'#7f97a6',col2=lv<3?'#8c6038':lv<5?'#aba89b':'#94adbc';
  const n=Math.round(W*2/(lv<3?9:18)),step=W*2/n;
  for(let s=0;s<4;s++)for(let i=0;i<n;i++){const p=-W+step*(i+.5),[x,z]=s===0?[p,-W]:s===1?[W,p]:s===2?[-p,W]:[-W,-p],k=s*100+i;
    if(S.wall<=0){if(srnd(k)<.45){const b=box(col,step*.7,3+srnd(k+1)*4,6,x,0,z,wallG);b.rotation.y=srnd(k+2)*3}continue}
    if(hpw<.5&&srnd(k+7)<(hpw<.25?.22:.09))continue;
    if(s===2&&Math.abs(x)<17){box('#4d3320',step*.95,H*.8,4,x,0,z,wallG);continue}
    const hh=H*(hpw<.75&&srnd(k+3)<.25?.6:1),side=s%2===1;
    if(lv<3){cyl(k%2?col:col2,step*.52,hh,x,0,z,wallG);cone(col2,step*.52,5,x,hh,z,wallG,{nc:1})}
    else{box(k%2?col:col2,side?7:step*.99,hh,side?step*.99:7,x,0,z,wallG);if(i%2)box(col2,side?8:step*.55,5,side?step*.55:8,x,hh,z,wallG)}}
  if(S.wall>0)for(const s of[-1,1])box('#5a3f2a',5,H+7,6,s*17,0,W,wallG);
  for(let i=0;i<4;i++){const[gx,gy]=towerPos(i),x=gx-200,z=gy-200;
    if(i<u.tower){for(const a of[-9,9])for(const b of[-9,9])box('#5f4127',3.4,H+18,3.4,x+a,0,z+b,wallG);
      box('#8d6a43',26,3,26,x,H+18,z,wallG);for(const a of[-12,12]){box('#6b4a2c',2,8,26,x+a,H+21,z,wallG);box('#6b4a2c',26,8,2,x,H+21,z+a,wallG)}
      for(const a of[-11,11])for(const b of[-11,11])box('#5f4127',2,16,2,x+a,H+29,z+b,wallG);
      const r=M('pyr','#6b3529',23,14,23,x,H+52,z,wallG);r.rotation.y=Math.PI/4;const m=person3('#31424f',true);m.position.set(x,H+21,z);m.rotation.y=Math.atan2(x,z);wallG.add(m)}
    else if(S.wall>0)box(col2,13,H+4,13,x,0,z,wallG)}
  for(const[x,z]of[[-W,0],[W,0],[0,-W]])if(S.wall>0&&lv>=2){cyl('#4a3522',1.5,H+10,x*.985,0,z*.985,wallG);ball(bmat('#ffb347'),2.6,x*.985,H+12,z*.985,wallG,{nc:1})}
}

/* ---------- characters ---------- */
function limb(par,c,x,y,w,h,z){const p=new T.Group();p.position.set(x,y,z||0);box(c,w,h,w,0,-h,0,p);par.add(p);return p}
function person3(shirt,gun){
  const m=new T.Group();m.userData.legs=[limb(m,'#2f3338',-1.9,7,2.6,7),limb(m,'#2f3338',1.9,7,2.6,7)];
  box(shirt,7,7.5,4,0,7,0,m);ball('#e8b98e',2.9,0,17.4,0,m);box('#3b2a1c',5.6,2,5.6,0,19,0,m);
  m.userData.arms=[limb(m,shirt,-4.6,14,2,6.5),limb(m,shirt,4.6,14,2,6.5)];
  if(gun){m.userData.arms[1].rotation.x=-1.35;m.userData.arms[0].rotation.x=-1.1;box('#1c1e20',1.4,1.8,11,2.6,11,6,m)}
  return m}
function zombie3(kind){
  const m=new T.Group(),skin='#a9d46f',shirt=kind==='big'?'#4d5637':kind==='fast'?'#8a4a3a':['#5e6b52','#52606b','#6b5d6e'][Math.floor(Math.random()*3)];
  m.userData.legs=[limb(m,'#3a3b30',-2,7,2.7,7),limb(m,'#3a3b30',2,7,2.7,7)];
  const t=box(shirt,7.4,8,4.4,0,6.6,.4,m);t.rotation.x=.22;ball(skin,3.3,0,17,2.4,m);
  for(const s of[-1.3,1.3])box(bmat('#ff2a1a'),.9,.9,.6,s,17.2,5.4,m,{nc:1});
  m.userData.arms=[limb(m,skin,-4.6,13.6,2,7.5,1),limb(m,skin,4.6,13.6,2,7.5,1)];
  m.userData.arms.forEach(a=>a.rotation.x=-1.45);
  m.scale.setScalar(kind==='big'?2.3:kind==='fast'?1.35:1.65);return m}

let baseKey='',wallKey='';const ZM=new Map(),PM=new Map(),FXM=new Map();
const shotGeo=new T.BufferGeometry();shotGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*2*80),3));
const shotLines=new T.LineSegments(shotGeo,new T.LineBasicMaterial({color:'#ffe58a'}));shotLines.frustumCulled=false;
const flashes=[];
function prune(map,keep){for(const[k,m]of map)if(!keep.has(k)){scene.remove(m);map.delete(k)}}

function sync(now){
  const u=S.up,bk=[u.fuel,u.gun,u.farm,u.well,u.house,u.shop,u.clinic,u.radio,u.land].join();
  if(bk!==baseKey){baseKey=bk;buildBase()}
  const hp=S.wall/wallMax(u.wall),wk=[u.wall,u.tower,u.land,S.wall<=0?0:hp<.25?1:hp<.5?2:hp<.75?3:4].join();
  if(wk!==wallKey){wallKey=wk;buildWall()}
  /* people */
  const W=WR(),gs=S.night?guards():[],keep=new Set();
  const list=S.night?gs:homePpl();
  list.forEach((p,i)=>{const key=p.id+(S.night?'g':'d');keep.add(key);let m=PM.get(key);
    const col=p.hurt?'#a33a3a':S.night?'#35566e':['#35566e','#7a5a9a','#b07a30','#4d7a52'][i%4];
    if(!m){m=person3(col,S.night);m.scale.setScalar(1.45);PM.set(key,m);scene.add(m)}
    if(S.night){const[x,y]=guardPos(i,gs.length);m.position.set(x-200,0,y-200);const z=nearest(x,y,guardRange());m.rotation.y=z?Math.atan2(z.x-x,z.y-y):Math.atan2(x-200,y-200)}
    else{const a=now/(3600+i*170)*(i%2?1:-1)+i*2.1,r=Math.min(W-20,54+(i*23)%Math.max(30,W-70)),x=Math.cos(a)*r,z=Math.sin(a)*r;
      m.position.set(x,0,z);m.rotation.y=Math.atan2(-Math.sin(a)*(i%2?1:-1),Math.cos(a)*(i%2?1:-1));
      const sw=Math.sin(now/130+i)*.6;m.userData.legs[0].rotation.x=sw;m.userData.legs[1].rotation.x=-sw;m.userData.arms[0].rotation.x=-sw*.7;m.userData.arms[1].rotation.x=sw*.7}});
  if(!heroAway()){keep.add('hero');let m=PM.get('hero'+(S.night?'g':''));
    const key='hero'+(S.night?'g':'');keep.delete('hero');keep.add(key);
    if(!m){m=person3('#d9a21b',S.night);m.scale.setScalar(1.75);box('#c0392b',7.5,9,1,0,5,-2.6,m);PM.set(key,m);scene.add(m)}
    m.position.set(S.night?0:-14,0,S.night?54:72);m.rotation.y=0}
  if(carMesh)carMesh.visible=!S.trips.some(t=>t.car);
  prune(PM,keep);
  /* zombies */
  const zk=new Set(zs);
  for(const z of zs){let m=ZM.get(z);if(!m){m=zombie3(z.kind);ZM.set(z,m);scene.add(m)}
    const x=z.x-200,y=z.y-200,sw=Math.sin(z.w)*.7;m.position.set(x,Math.abs(sw)*.8,y);m.rotation.y=Math.atan2(-x,-y);m.rotation.z=sw*.1;
    m.userData.legs[0].rotation.x=sw;m.userData.legs[1].rotation.x=-sw;m.userData.arms[0].rotation.x=-1.45+sw*.3;m.userData.arms[1].rotation.x=-1.45-sw*.3}
  prune(ZM,zk);
  /* blood, explosions */
  const fk=new Set(fx);
  for(const f of fx){let m=FXM.get(f);
    if(!m){if(f.pool){m=new T.Mesh(G.disc,bmat('#3d5a1f'));m.rotation.x=-Math.PI/2;m.scale.setScalar(f.r*1.3);m.position.set(f.x-200,1.4+Math.random()*.2,f.y-200)}
      else if(f.boom){m=new T.Mesh(G.sph,new T.MeshBasicMaterial({color:'#ffb13b',transparent:true}));m.position.set(f.x-200,8,f.y-200)}
      else{m=new T.Mesh(G.sph,bmat(f.c.slice(0,7)==='#fff8'?'#ffffff':f.c));m.scale.setScalar(f.r*.8);m.position.set(f.x-200,f.c==='#fff8'?3:13,f.y-200)}
      FXM.set(f,m);scene.add(m)}
    if(f.pool)m.scale.setScalar(f.r*1.3*Math.min(1,f.t/2));else if(f.boom){m.scale.setScalar(f.r*(1.15-f.t*1.6));m.material.opacity=clamp(f.t*2.5,0,1)}}
  prune(FXM,fk);
  const a=shotGeo.attributes.position.array;let n=0;
  for(const s of shots.slice(0,80)){const tall=Math.hypot(Math.abs(s.x-200)-W,Math.abs(s.y-200)-W)<20?H0()+30:14;a.set([s.x-200,tall,s.y-200,s.x2-200,13,s.y2-200],n*6);
    let f=flashes[n];if(!f){f=new T.Mesh(G.sph,bmat('#fff2a8'));f.scale.setScalar(2.4);scene.add(f);flashes[n]=f}f.visible=true;f.position.set(s.x-200,tall,s.y-200);n++}
  for(let i=n;i<flashes.length;i++)flashes[i].visible=false;
  shotGeo.setDrawRange(0,n*2);shotGeo.attributes.position.needsUpdate=true;if(!shotLines.parent)scene.add(shotLines)}
const H0=()=>13+S.up.wall*2.4;

/* ---------- camera + frame ---------- */
function resize(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);R3.w=r.width||1;R3.h=r.height||1;cv.width=R3.w*d;cv.height=R3.h*d;g.setTransform(d,0,0,d,0,0);
  if(ren){ren.setPixelRatio(d);ren.setSize(R3.w,R3.h,false)}}
function placeCam(){
  const asp=R3.w/R3.h;cam.aspect=asp;const need=(WR()+16)*1.13,tv=Math.tan(cam.fov*Math.PI/360),dist=clamp(need/(tv*Math.min(asp*1.05,1.25)),260,1500)/R3.zoom;
  const cp=Math.cos(R3.pitch);cam.position.set(Math.sin(R3.yaw)*cp*dist,Math.sin(R3.pitch)*dist,Math.cos(R3.yaw)*cp*dist);cam.lookAt(0,8,0);cam.updateProjectionMatrix();
  scene.fog.near=dist+250;scene.fog.far=dist+1000}
const DAYC=new THREE.Color('#9db8c9'),DUSK=new THREE.Color('#c9825a'),NIGHT=new THREE.Color('#33427a');
function toScreen(x,h,y){V.set(x-200,h,y-200).project(cam);return V.z>1?null:[(V.x+1)/2*R3.w,(1-V.y)/2*R3.h]}
function pickZombie(px,py){let best=null,bd=44*44;for(const z of zs){const p=toScreen(z.x,12,z.y);if(!p)continue;const d=(p[0]-px)**2+(p[1]-py)**2;if(d<bd){bd=d;best=z}}return best}
function draw(now){
  g.clearRect(0,0,R3.w,R3.h);R3.tags=[];
  if(!ren){g.fillStyle='#fff';g.font='14px system-ui';g.textAlign='center';g.fillText('התלת־ממד לא נתמך בדפדפן הזה',R3.w/2,R3.h/2);return}
  if(!scene)init3d();
  sync(now);placeCam();
  const night=S.night?clamp(S.t/3,0,1):0,dusk=S.night?0:clamp((S.t-DAY+18)/18,0,1),dawnK=!S.night&&S.t<4?1-S.t/4:0;
  const c=scene.background;c.copy(DAYC).lerp(DUSK,Math.max(dusk,dawnK));if(night)c.copy(DUSK).lerp(NIGHT,night);scene.fog.color.copy(c);
  hemi.intensity=.82-night*.14-dusk*.12;sun.intensity=.82-night*.34-dusk*.2;sun.color.set(night?'#8fa4e8':dusk>.3?'#ffb27a':'#fff1d6');
  const fl=1+Math.sin(now/90)*.08+Math.sin(now/37)*.06;fire.intensity=night*1.5*fl+.15;lamp.intensity=night*1.1;winMat.color.set(night>.3||dusk>.6?'#ffd27a':'#31414d');
  flames.forEach((f,i)=>{f.scale.y=(11-i*2)*(1+Math.sin(now/70+i*2)*.22)});
  ren.render(scene,cam);
  if(S.night)marks();else labels();
  g.fillStyle='#000a';for(const z of zs){if(z.hp>=z.max)continue;const p=toScreen(z.x,z.kind==='big'?40:28,z.y);if(!p)continue;g.fillStyle='#000a';g.fillRect(p[0]-10,p[1],20,3);g.fillStyle='#e05a47';g.fillRect(p[0]-10,p[1],20*clamp(z.hp/z.max,0,1),3)}
  const bar=(y,f,col,label)=>{g.fillStyle='#000a';g.fillRect(R3.w/2-90,y,180,13);g.fillStyle=col;g.fillRect(R3.w/2-90,y,180*clamp(f,0,1),13);g.fillStyle='#fff';g.font='bold 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(label,R3.w/2,y+7)};
  const hpw=S.wall/wallMax(S.up.wall);bar(6,hpw,hpw>.4?'#5f8a3a':'#c0503d',`חומה ${Math.ceil(S.wall)}/${wallMax(S.up.wall)}`);bar(22,S.home/homeMax,'#a0485a',`מקלט ${Math.ceil(S.home)}/${homeMax}`);
}

/* tappable building signs */
function tag(key,x,h,z,text,col){const p=toScreen(x+200,h,z+200);if(!p)return;g.font='bold 11px system-ui';g.textAlign='center';g.textBaseline='middle';
  const up=key&&UP[key]&&canPay(key),t=(up?'⬆️ ':'')+text,w=g.measureText(t).width+12,H=23,px=clamp(p[0],w/2+3,R3.w-w/2-3);let py=clamp(p[1],50,R3.h-90);
  for(let i=0;i<8;i++){const o=R3.tags.find(q=>Math.abs(q.x-px)<(q.w+w)/2+2&&Math.abs(q.y-py)<H+2);if(!o)break;py=o.y+(py>=o.y?H+3:-H-3)}
  g.fillStyle=col||'#14181ad9';g.strokeStyle=up?'#8ee45a':'#ffffff40';g.lineWidth=up?2.5:1;g.beginPath();g.rect(px-w/2,py-H/2,w,H);g.fill();g.stroke();g.fillStyle='#fff';g.fillText(t,px,py+1);
  R3.tags.push({key,x:px,y:py,w,h:H})}
function labels(){const u=S.up,W=WR(),lv=k=>u[k]?` ${u[k]}`:' · לבנות';
  tag('crew',-4,100,16,'⛪ האנשים','#8e3f33');
  tag('wall',-W*.5,H0()+6,-W,'🧱 חומה'+lv('wall'));
  tag('tower',W,H0()+52,-W,'🗼 מגדל'+lv('tower'));
  tag('radio',-26,66,-92,'📻 קשר'+lv('radio'));
  tag('house',76,30,-72,'🛏️ מגורים'+lv('house'));
  tag('shop',-78,24,-76,'🪚 סדנה'+lv('shop'));
  tag('clinic',-88,24,-18,'⛑️ מרפאה'+lv('clinic'));
  tag('fuel',86,22,-6,'⛽ דלק'+lv('fuel'));
  tag('farm',-76,24,48,'🌱 חממה'+lv('farm'));
  tag('well',68,30,36,'🚰 באר'+lv('well'));
  tag('gun',W*.66,16,W*.72,'🔫 נשקייה'+lv('gun'));
  if(!heroAway())tag('crew',-14,36,72,'⭐ אתם','#8a5a18');
  tag('land',-W*.6,8,W,'🏞️ הרחבה'+lv('land'));
  tag('map',0,H0()+8,W,'🗺️ יציאה למסע','#8a5a18')}
function marks(){for(const z of zs){const p=toScreen(z.x,z.kind==='big'?46:34,z.y);if(!p)continue;g.fillStyle='#ff3b30';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(p[0]-6,p[1]-11);g.lineTo(p[0]+6,p[1]-11);g.lineTo(p[0],p[1]-2);g.closePath();g.fill();g.stroke()}}

/* touch: tap = shoot, drag = rotate, two fingers = zoom */
const ptr=new Map();let moved=0,pinch=0;
cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(_){}if(!ptr.size)moved=0;ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===2){const[a,b]=[...ptr.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);moved=99}});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
  if(ptr.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved>12){R3.yaw-=dx*.008;R3.pitch=clamp(R3.pitch+dy*.005,.45,1.35)}}
  else{const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)R3.zoom=clamp(R3.zoom*d/pinch,.5,2.6);pinch=d}});
const up=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(e.type==='pointerup'&&!ptr.size&&moved<=12){audio();const r=cv.getBoundingClientRect();tapAt(e.clientX-r.left,e.clientY-r.top)}};
cv.addEventListener('touchend',e=>e.preventDefault(),{passive:false}); /* no ghost click on the window that a tap opens */
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();R3.zoom=clamp(R3.zoom*(e.deltaY<0?1.1:.9),.6,2.6)},{passive:false});
