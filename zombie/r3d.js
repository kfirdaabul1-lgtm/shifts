'use strict';
/* 3D view. Game units: x,y on a plane; 3D: X = x-200, Z = y-200. #cv is a transparent 2D layer on top (markers, bars, touch). */
const cv=document.getElementById('cv'),g=cv.getContext('2d'),gl=document.getElementById('gl');
const R3={yaw:.16,pitch:.92,zoom:1,w:1,h:1,hot:[]};
const T=THREE, V=new T.Vector3();
let ren=null,scene,cam,sun,hemi,fire,lamp,baseG,wallG,carG,flames=[];
try{ren=new T.WebGLRenderer({canvas:gl,antialias:true,powerPreference:'high-performance'})}catch(e){}
const srnd=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s)};
const lin=c=>new T.Color(c).convertSRGBToLinear();

/* ---------- procedural textures ---------- */
function canvasTex(size,paint){const c=document.createElement('canvas');c.width=c.height=size;const m=c.getContext('2d');let n=7;const r=()=>srnd(n++);paint(m,size,r);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;t.anisotropy=ren?Math.min(8,ren.capabilities.getMaxAnisotropy()):1;return t}
/* draws wrapped so the tile has no seams */
const wrap=(s,x,y,f)=>{for(const dx of[-s,0,s])for(const dy of[-s,0,s])f(x+dx,y+dy)};
function speckle(m,s,r,cols,n,a,b,alpha){for(let i=0;i<n;i++){const x=r()*s,y=r()*s,w=a+r()*(b-a);m.fillStyle=cols[(r()*cols.length)|0];m.globalAlpha=alpha||1;wrap(s,x,y,(X,Y)=>{m.beginPath();m.ellipse(X,Y,w,w*(.5+r()*.1),x,0,TAU);m.fill()})}m.globalAlpha=1}
const TEX={
  grass:()=>canvasTex(512,(m,s,r)=>{m.fillStyle='#55702f';m.fillRect(0,0,s,s);speckle(m,s,r,['#4a6428','#607c35','#6d8a3b','#41581f'],260,8,30,.35);
    for(let i=0;i<5200;i++){const x=r()*s,y=r()*s;m.strokeStyle=['#7d9a45','#3f561f','#8fa552','#526b2a'][(r()*4)|0];m.lineWidth=1;m.beginPath();m.moveTo(x,y);m.lineTo(x+(r()-.5)*5,y-3-r()*6);m.stroke()}}),
  dirt:()=>canvasTex(512,(m,s,r)=>{m.fillStyle='#93774f';m.fillRect(0,0,s,s);speckle(m,s,r,['#7d6240','#a68a60','#6e5638','#9c8157'],420,6,34,.4);speckle(m,s,r,['#b9a37a','#5d4a31','#8b8272'],1500,.6,2.6)}),
  asphalt:()=>canvasTex(256,(m,s,r)=>{m.fillStyle='#4b4a47';m.fillRect(0,0,s,s);speckle(m,s,r,['#5a5955','#3b3a37','#6a675f'],2400,.5,2);
    m.strokeStyle='#2f2e2b';for(let i=0;i<9;i++){m.lineWidth=.6+r();m.beginPath();let x=r()*s,y=r()*s;m.moveTo(x,y);for(let k=0;k<6;k++){x+=(r()-.5)*30;y+=r()*22;m.lineTo(x,y)}m.stroke()}}),
  wood:()=>canvasTex(256,(m,s,r)=>{for(let x=0;x<s;x+=32){const v=r()*24-12;m.fillStyle=`rgb(${138+v},${98+v},${62+v})`;m.fillRect(x,0,32,s);for(let i=0;i<26;i++){m.strokeStyle=r()<.5?'#5a3c2255':'#b98c5c44';m.lineWidth=.8+r()*1.4;const gx=x+r()*32;m.beginPath();m.moveTo(gx,0);m.bezierCurveTo(gx+r()*6-3,s*.3,gx+r()*6-3,s*.7,gx,s);m.stroke()}m.fillStyle='#2f1e10';m.fillRect(x,0,2,s);m.fillStyle='#2b2b2b';for(const y of[14,s-18]){m.beginPath();m.arc(x+16,y,2.2,0,TAU);m.fill()}}}),
  stone:()=>canvasTex(256,(m,s,r)=>{m.fillStyle='#6f6a5e';m.fillRect(0,0,s,s);for(let row=0;row<8;row++){const off=(row%2)*24;for(let i=0;i<6;i++){const v=r()*30-15,x=i*(s/5)-off,y=row*32;m.fillStyle=`rgb(${176+v},${166+v},${144+v})`;wrap(s,x,y,(X,Y)=>m.fillRect(X+2,Y+2,s/5-4,28))}}speckle(m,s,r,['#8d8677','#cfc7b2','#5f5a4f'],1400,.5,2.4,.6)}),
  plaster:()=>canvasTex(256,(m,s,r)=>{m.fillStyle='#d9d0ba';m.fillRect(0,0,s,s);speckle(m,s,r,['#c4baa0','#e8e1cd','#b3a98f'],420,3,20,.3);speckle(m,s,r,['#9a9078','#f0eadb'],900,.4,1.6,.7)}),
  roof:()=>canvasTex(256,(m,s,r)=>{m.fillStyle='#5e2a22';m.fillRect(0,0,s,s);for(let row=0;row<10;row++){const y=row*25.6,off=(row%2)*16;for(let i=0;i<9;i++){const x=i*32-off,v=r()*30-15;m.fillStyle=`rgb(${150+v},${68+v*.6},${52+v*.5})`;wrap(s,x,y,(X,Y)=>{m.beginPath();m.moveTo(X+1,Y);m.lineTo(X+31,Y);m.lineTo(X+31,Y+17);m.quadraticCurveTo(X+16,Y+29,X+1,Y+17);m.fill()})}}speckle(m,s,r,['#3c4a22','#2e1712'],160,1,4,.5)}),
  metal:()=>canvasTex(256,(m,s,r)=>{m.fillStyle='#b9bdbc';m.fillRect(0,0,s,s);for(let x=0;x<s;x+=16){const gr=m.createLinearGradient(x,0,x+16,0);gr.addColorStop(0,'#7f8584');gr.addColorStop(.5,'#e4e8e6');gr.addColorStop(1,'#858b8a');m.fillStyle=gr;m.fillRect(x,0,16,s)}speckle(m,s,r,['#8a5130','#6d3d22'],150,1,9,.45)}),
  canvas:()=>canvasTex(256,(m,s,r)=>{m.fillStyle='#cfc6ab';m.fillRect(0,0,s,s);for(let i=0;i<s;i+=3){m.fillStyle='#00000012';m.fillRect(i,0,1,s);m.fillRect(0,i,s,1)}speckle(m,s,r,['#a89e80','#e3dcc6','#8d8468'],200,3,22,.28)}),
  bark:()=>canvasTex(128,(m,s,r)=>{m.fillStyle='#5b4330';m.fillRect(0,0,s,s);for(let i=0;i<420;i++){m.fillStyle=r()<.5?'#34251888':'#8a6a4c77';const x=r()*s,y=r()*s;wrap(s,x,y,(X,Y)=>m.fillRect(X,Y,1.5+r()*2,6+r()*16))}}),
  noise:()=>canvasTex(128,(m,s,r)=>{m.fillStyle='#d6d6d6';m.fillRect(0,0,s,s);speckle(m,s,r,['#ffffff','#a9a9a9','#c4c4c4'],900,1,5,.6)}),
};
const TC={};const tex=k=>TC[k]||(TC[k]=TEX[k]());
/* material = texture key + tint. world units per texture tile: */
const SCALE={grass:150,dirt:110,asphalt:46,wood:26,stone:30,plaster:44,roof:28,metal:24,canvas:30,bark:14,noise:24};
const MC={};
function mat(t,c,o){const k=t+c+(o?JSON.stringify(o):'');if(MC[k])return MC[k];
  const m=new T.MeshStandardMaterial(Object.assign({color:lin(c||'#ffffff'),roughness:t==='metal'?.45:.92,metalness:t==='metal'?.35:0},t?{map:tex(t)}:{},o||{}));
  m.userData.sc=SCALE[t]||30;return MC[k]=m}
const glow=(c)=>mat(null,c,{emissive:lin(c),emissiveIntensity:1});
let winMat,glass;

/* ---------- geometry helpers ---------- */
const GC={};const geo=(k,f)=>GC[k]||(GC[k]=f());
const boxG=geo('box',()=>new T.BoxGeometry(1,1,1));
const cylG=(rt,rb,seg,open)=>geo(`c${rt},${rb},${seg},${open}`,()=>new T.CylinderGeometry(rt,rb,1,seg||18,1,!!open));
const sphG=geo('sph',()=>new T.SphereGeometry(1,18,12));
const rock=geo('rock',()=>jitter(new T.IcosahedronGeometry(1,1),.28,3));
function jitter(g0,a,seed){const p=g0.attributes.position,seen={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();
  const s=seen[k]||(seen[k]=1+(srnd(seed+Object.keys(seen).length)-.5)*a*2);p.setXYZ(i,p.getX(i)*s,p.getY(i)*s,p.getZ(i)*s)}g0.computeVertexNormals();return g0}
function add(par,g0,m,x,y,z,sx,sy,sz){const o=new T.Mesh(g0,m);o.position.set(x,y,z);if(sx!=null)o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;par.add(o);return o}
const box=(p,m,w,h,d,x,y,z)=>add(p,boxG,m,x,y+h/2,z,w,h,d);
const cyl=(p,m,r,h,x,y,z,seg,rt)=>add(p,cylG(rt==null?1:rt,1,seg),m,x,y+h/2,z,r,h,r);
const ball=(p,m,r,x,y,z,sx,sy,sz)=>add(p,sphG,m,x,y,z,r*(sx||1),r*(sy||1),r*(sz||1));
/* beam between two points */
const _a=new T.Vector3(),_b=new T.Vector3(),UPV=new T.Vector3(0,1,0);
function beam(p,m,r,a,b,seg){_a.fromArray(a);_b.fromArray(b);const d=_b.clone().sub(_a),len=d.length(),o=add(p,cylG(1,1,seg||8),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r);o.quaternion.setFromUnitVectors(UPV,d.normalize());return o}
/* gable roof / tent: ridge along z */
function gable(p,m,w,h,d,x,y,z,ry){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();
  const g0=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g0.translate(0,0,-d/2);const o=add(p,g0,m,x,y,z);if(ry)o.rotation.y=ry;return o}
/* pitched roof made of two slabs with overhang, plus the gable walls */
function roof(p,wallM,roofM,w,d,x,y,z,h,ry){const G0=new T.Group();G0.position.set(x,y,z);G0.rotation.y=ry||0;p.add(G0);gable(G0,wallM,w,h,d,0,0,0);
  const a=Math.atan2(h,w/2),len=Math.hypot(w/2,h)+3;for(const s of[-1,1]){const o=add(G0,boxG,roofM,s*(w/4+.9*Math.cos(a)),h/2-.2,0,len,1.6,d+6);o.rotation.z=-s*a}
  add(G0,boxG,roofM,0,h+1,0,2.4,1.6,d+6);return G0}

/* bake a group of static meshes into one mesh per material, with world-scaled texture coordinates */
function bake(group){group.updateMatrixWorld(true);const by=new Map(),dead=[];
  group.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.userData.keep)return;const src=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();src.applyMatrix4(o.matrixWorld);
    let b=by.get(o.material);if(!b)by.set(o.material,b={p:[],n:[]});const P=src.attributes.position.array,N=src.attributes.normal.array;for(let i=0;i<P.length;i++){b.p.push(P[i]);b.n.push(N[i])}dead.push(o)});
  dead.forEach(o=>o.parent.remove(o));
  for(const[m,b]of by){const g0=new T.BufferGeometry(),n=b.p.length/3,uv=new Float32Array(n*2),s=m.userData.sc||30;
    for(let i=0;i<n;i++){const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2],nx=Math.abs(b.n[i*3]),ny=Math.abs(b.n[i*3+1]),nz=Math.abs(b.n[i*3+2]);
      let u=x,v=y;if(ny>=nx&&ny>=nz){v=z}else if(nx>=nz){u=z}uv[i*2]=u/s;uv[i*2+1]=v/s}
    g0.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g0.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g0.setAttribute('uv',new T.BufferAttribute(uv,2));
    const o=new T.Mesh(g0,m);o.castShadow=!m.transparent&&!m.userData.flat;o.receiveShadow=true;group.add(o)}
  return group}
function clearG(gr){for(const c of[...gr.children]){gr.remove(c);c.traverse(o=>{if(o.isMesh&&!o.geometry.userData.shared&&!Object.values(GC).includes(o.geometry))o.geometry.dispose()})}}

/* ---------- world ---------- */
function init3d(){
  scene=new T.Scene();scene.background=new T.Color('#a9bfca');scene.fog=new T.Fog('#a9bfca',700,1500);
  cam=new T.PerspectiveCamera(34,1,10,4000);
  ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.ACESFilmicToneMapping;
  winMat=new T.MeshStandardMaterial({color:lin('#2c3e4a'),roughness:.25,metalness:.4,emissive:lin('#ffc766'),emissiveIntensity:0});
  glass=mat(null,'#cdf0f2',{transparent:true,opacity:.34,roughness:.12,metalness:.3,side:T.DoubleSide});
  hemi=new T.HemisphereLight('#dfeaff','#6a5a3e',.7);scene.add(hemi);
  sun=new T.DirectionalLight('#fff0d2',1.7);sun.position.set(-260,330,190);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-290,right:290,top:290,bottom:-290,near:60,far:900});sun.shadow.bias=-.0008;sun.shadow.normalBias=.6;sun.shadow.radius=3;scene.add(sun);
  fire=new T.PointLight('#ff8a2c',0,230,1.6);fire.position.set(34,16,50);scene.add(fire);
  lamp=new T.PointLight('#ffd58a',0,210,1.6);lamp.position.set(-4,30,48);scene.add(lamp);
  const world=new T.Group();scene.add(world);
  const flat=(m,w,d,x,z,y)=>box(world,m,w,1,d,x,y-1,z);
  const fm=(t,c,o)=>{const m=mat(t,c,o);m.userData.flat=1;return m};
  flat(fm('grass'),3000,3000,0,0,0);
  flat(fm('asphalt'),38,3000,0,0,.35);flat(fm('asphalt'),3000,38,0,0,.36);
  flat(fm('dirt','#b59a70'),46,3000,0,0,.2);flat(fm('dirt','#b59a70'),3000,46,0,0,.21);
  const paint=fm('noise','#d9cf9c');for(let i=-1200;i<1200;i+=34){if(Math.abs(i)<30)continue;flat(paint,2.4,15,0,i,.45);flat(paint,15,2.4,i,0,.46)}
  /* ruined houses and car wrecks */
  const walls=[mat('plaster','#b9ab92'),mat('stone','#c9b8a0'),mat('plaster','#9fa59b')],rf=mat('roof','#a89a92'),dark=mat(null,'#1c1f22',{roughness:.4});
  [[-300,-90],[300,110],[-110,310],[120,-330],[330,-300],[-340,300],[-250,-290],[300,-110]].forEach(([x,z],i)=>{const h=new T.Group();h.position.set(x,0,z);h.rotation.y=i*1.3;world.add(h);
    const w=walls[i%3];box(h,w,46,26,34,0,0,0);roof(h,w,rf,46,34,0,26,0,16,Math.PI/2);box(h,mat('stone'),5,16,5,13,28,-5);
    for(const k of[-13,13]){box(h,dark,9,10,1,k,9,17.2);box(h,mat('wood'),11,1.6,2,k,19,17.4)}box(h,mat('wood','#8a6a50'),9,17,1.4,0,0,17.4)});
  [[10,-275,.3,'#8a3f33'],[-9,290,-.5,'#46627e'],[268,10,1.8,'#9a8748'],[-295,-9,1.4,'#62676d']].forEach(([x,z,r,c],i)=>{const v=vehicle(c);v.position.set(x,0,z);v.rotation.y=r;v.rotation.z=i%2?.06:-.05;world.add(v)});
  /* forest */
  const spots=[];for(let i=0;spots.length<230&&i<1600;i++){const a=srnd(i*3)*TAU,r=250+srnd(i*3+1)*470,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.abs(x)<44||Math.abs(z)<44)continue;spots.push([x,z,.65+srnd(i*3+2)*.75])}
  const inst=(g0,m,list,shadow)=>{const im=new T.InstancedMesh(g0,m,list.length),d=new T.Object3D();list.forEach(([x,y,z,sx,sy,sz,ry],i)=>{d.position.set(x,y,z);d.scale.set(sx,sy,sz);d.rotation.set(0,ry||0,0);d.updateMatrix();im.setMatrixAt(i,d.matrix);
    if(m.userData.vary)im.setColorAt(i,new T.Color().setScalar(.75+srnd(i+m.id)*.4))});im.castShadow=shadow!==false;im.receiveShadow=true;scene.add(im)};
  const pine=jitter(new T.ConeGeometry(1,1,11,2),.14,11),leaf=jitter(new T.IcosahedronGeometry(1,2),.2,23);
  const pm=mat('noise','#3b5a2c');pm.userData.vary=1;const lm=mat('noise','#54752f');lm.userData.vary=1;
  const pines=spots.filter((_,i)=>i%3),oaks=spots.filter((_,i)=>!(i%3));
  inst(cylG(.7,1,9),mat('bark'),spots.map(([x,z,s])=>[x,10*s,z,3*s,20*s,3*s]));
  inst(pine,pm,pines.flatMap(([x,z,s])=>[[x,20*s,z,15*s,21*s,15*s,x],[x,29*s,z,12*s,19*s,12*s,z],[x,38*s,z,9*s,16*s,9*s,x+1],[x,46*s,z,6*s,13*s,6*s,z+2]]));
  inst(leaf,lm,oaks.flatMap(([x,z,s])=>[[x,27*s,z,14*s,12*s,14*s,x],[x+7*s,23*s,z+3*s,9*s,8*s,9*s,z],[x-7*s,24*s,z-2*s,9*s,9*s,9*s,x+2],[x-1*s,35*s,z+1*s,9*s,8*s,9*s,z+1]]));
  /* grass tufts, stones, bushes */
  const tufts=[];for(let i=0;tufts.length<1500&&i<4000;i++){const x=(srnd(i*5+1)-.5)*760,z=(srnd(i*5+2)-.5)*760;if(Math.abs(x)<26||Math.abs(z)<26)continue;const s=1.4+srnd(i*5+3)*2.2;tufts.push([x,s*.9,z,s*.5,s*2,s*.5,i])}
  const tm=mat(null,'#6f8c3a');tm.userData.vary=1;inst(new T.ConeGeometry(1,1,5,1,true),tm,tufts,false);
  const sm=mat('noise','#8f8c82');inst(rock,sm,spots.slice(0,45).map(([x,z,s],i)=>[x*.86,2*s,z*.9,5*s,3.4*s,4.4*s,i]));
  bake(world);
  baseG=new T.Group();wallG=new T.Group();scene.add(baseG,wallG);
  loadAvatars().catch(e=>console.warn('avatars',e)); /* the simple figures stay if this fails */
  /* campfire */
  const f=new T.Group();f.position.set(34,0,50);scene.add(f);
  for(let i=0;i<9;i++){const a=i/9*TAU;add(f,rock,sm,Math.cos(a)*8,1.6,Math.sin(a)*8,3,2.2,3)}
  for(let i=0;i<4;i++){const a=i/4*TAU+.4;beam(f,mat('bark'),1.3,[Math.cos(a)*7,.8,Math.sin(a)*7],[0,6,0])}
  bake(f);
  for(let i=0;i<3;i++){const o=add(scene,new T.ConeGeometry(1,1,9),new T.MeshBasicMaterial({color:['#ff6a14','#ffac25','#ffe480'][i],transparent:true,opacity:[.7,.8,.95][i],depthWrite:false}),34,8,50,4.6-i*1.3,13-i*2.5,4.6-i*1.3);o.castShadow=false;flames.push(o)}
}

/* ---------- vehicles ---------- */
function vehicle(col){
  const v=new T.Group(),paint=mat('noise',col,{roughness:.45,metalness:.45}),dark=mat(null,'#141517',{roughness:.85}),hub=mat(null,'#c9ccce',{roughness:.3,metalness:.8}),win=mat(null,'#33505f',{roughness:.1,metalness:.6});
  const side=(pts,w,m,dx)=>{const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g0=new T.ExtrudeGeometry(s,{depth:w-3,bevelEnabled:true,bevelSize:1.5,bevelThickness:1.5,bevelSegments:2});g0.translate(0,0,-(w-3)/2);const o=add(v,g0,m,dx||0,0,0);o.rotation.y=-Math.PI/2;return o};
  side([[-20,5],[20,5],[20,11],[12,13],[-20,13]],18,paint);
  side([[-6,13],[11,13],[6,21],[-5,21]],17,paint);
  side([[-4.6,14.5],[8.4,14.5],[5.6,19.4],[-4.6,19.4]],19.4,win);
  box(v,dark,14,4,13,0,13,-13);box(v,dark,19,3,3,0,4,20.5);box(v,dark,19,3,3,0,4,-21);
  for(const x of[-6,6]){ball(v,glow('#fff2c4'),1.7,x,9.4,21);box(v,glow('#c22a20'),3,2,1,x*1.2,9,-21.6)}
  for(const x of[-9.4,9.4])for(const z of[-12,13]){const w=cyl(v,dark,5.6,4,x,3.6,z,20);w.rotation.z=Math.PI/2;const h=cyl(v,hub,2.4,4.4,x,3.4,z,12);h.rotation.z=Math.PI/2}
  return v}

/* ---------- shelter and buildings ---------- */
const LAYOUT={shop:[-78,-76],clinic:[-84,-20],radio:[-28,-92],house:[74,-74],fuel:[86,-6],farm:[-76,46],well:[62,38],kitchen:[46,4],gun:null};
function church(p){
  const st=mat('stone'),pl=mat('stone','#f1e7d2'),rf=mat('roof'),wd=mat('wood','#8a6248'),gold=mat(null,'#d9b25a',{metalness:.8,roughness:.3});
  box(p,mat('stone','#a29a89'),44,4,70,-4,0,-6);box(p,pl,38,28,62,-4,4,-6);roof(p,pl,rf,38,62,-4,32,-6,19);
  for(const z of[-28,-9,10])for(const s of[-1,1]){box(p,st,4,22,4,-4+s*20.5,4,z+9);
    box(p,winMat,1.2,12,6,-4+s*19.2,13,z);const a=add(p,cylG(1,1,16),winMat,-4+s*19.2,25,z,3,1.2,3);a.rotation.z=Math.PI/2;box(p,st,2,1.6,9,-4+s*19.6,11.5,z)}
  box(p,pl,21,58,21,-4,4,31);box(p,st,24,3,24,-4,62,31);box(p,st,23,2,23,-4,42,31);
  const sp=add(p,cylG(0,1,8),rf,-4,79,31,15,28,15);sp.rotation.y=Math.PI/8;
  beam(p,gold,.9,[-4,92,31],[-4,106,31]);beam(p,gold,.9,[-8,101,31],[0,101,31]);
  for(const[dx,dz,rx]of[[0,10.8,0],[-10.8,0,1],[10.8,0,1]]){box(p,mat(null,'#17130f'),rx?1:7,10,rx?7:1,-4+dx,47,31+dz)}
  box(p,wd,11,16,1.4,-4,4,42);const d=add(p,cylG(1,1,20),wd,-4,20,42,5.5,1.4,5.5);d.rotation.x=Math.PI/2;
  const rose=add(p,cylG(1,1,20),winMat,-4,35,41.8,4.6,1,4.6);rose.rotation.x=Math.PI/2;const rim=add(p,new T.TorusGeometry(5,.9,8,22),st,-4,35,42.4);
  for(let i=0;i<3;i++)box(p,st,19-i*3,1.4,4,-4,i*1.3,50-i*3)}
function greenhouse(p,x,z){
  const soil=mat('dirt','#7a5c40'),wd=mat('wood'),fr=mat(null,'#eef3ef',{roughness:.5}),green=mat('noise','#5d9a37'),red=mat(null,'#c8402c');
  box(p,wd,31,4,25,x,0,z);box(p,soil,28,4.6,22,x,0,z);
  for(const dz of[-6,0,6])for(let i=0;i<5;i++){const px=x-11+i*5.5;add(p,rock,green,px,6.4,z+dz,2.4,2.8,2.4);if((i+dz)%2===0)ball(p,red,.8,px+1.4,7,z+dz+1.6)}
  const arc=add(p,cylG(1,1,16,true),glass,x,4.5,z,1,1,1);arc.geometry=geo('tunnel',()=>new T.CylinderGeometry(1,1,1,16,1,true,-Math.PI/2,Math.PI));arc.rotation.set(-Math.PI/2,0,0);arc.scale.set(14.5,24,15);arc.userData.keep=1;arc.castShadow=false;
  for(const dz of[-12,-4,4,12]){const t=add(p,geo('rib',()=>new T.TorusGeometry(1,.05,6,18,Math.PI)),fr,x,4.5,z+dz,14.5,15,14)}
  for(const a of[0,Math.PI/2,Math.PI]){beam(p,fr,.5,[x+Math.cos(a)*14.5,4.5+Math.sin(a)*15,z-12],[x+Math.cos(a)*14.5,4.5+Math.sin(a)*15,z+12])}}
function well(p,u,W){
  const x=62,z=38,st=mat('stone'),wd=mat('wood','#9a7454'),iron=mat('metal','#6d7478'),blue=mat('noise','#2f6f9f',{metalness:.4,roughness:.45}),water=mat(null,'#2d6f8f',{roughness:.08,metalness:.5});
  add(p,cylG(1,1,24,true),mat('stone','#d8cfbb',{side:T.DoubleSide}),x,5.5,z,12,11,12);add(p,new T.TorusGeometry(12,2,8,28),st,x,11,z).rotation.x=Math.PI/2;cyl(p,water,11,1,x,7,z,24);
  for(const k of[-12,12])beam(p,wd,1.5,[x+k,0,z],[x+k,31,z]);beam(p,wd,1.2,[x-12,23,z],[x+12,23,z]);beam(p,iron,.35,[x+2,23,z],[x+2,15,z]);cyl(p,wd,2.6,4,x+2,11.5,z,12);
  roof(p,wd,mat('roof','#d8b5a0'),22,28,x,31,z,8,Math.PI/2);
  /* hand pump: bigger with every level */
  const px=x+22;box(p,st,13,2,13,px,0,z);cyl(p,blue,2.6,15,px,2,z,14);cyl(p,blue,3.3,4,px,15,z,14);beam(p,blue,1.1,[px,13,z],[px-7,11,z]);beam(p,iron,.8,[px,19,z],[px+9,23,z]);ball(p,iron,1.5,px+9,23,z);
  for(let i=1;i<u.well;i++){const tx=x+24-((i-1)%2)*22,tz=z+23+Math.floor((i-1)/2)*20;if(tz>W-12)continue;
    for(const a of[-4,4])for(const b of[-4,4])beam(p,wd,.9,[tx+a,0,tz+b],[tx+a,8,tz+b]);cyl(p,mat('wood','#b08d68'),7.6,13,tx,8,tz,20);for(const y of[10,18]){add(p,new T.TorusGeometry(7.7,.5,6,24),iron,tx,y,tz).rotation.x=Math.PI/2}cyl(p,iron,8.4,3,tx,21,tz,20,.1)}}
function fuelDepot(p,u){
  const x=86,z=-6,pad=mat('asphalt','#c9c6bd'),steel=mat('metal','#e6e2d6'),red=mat('noise','#a8321f',{metalness:.3,roughness:.5}),dark=mat(null,'#17181a');
  box(p,pad,36,1.4,42,x,0,z+2);
  /* tank */
  const r=6+u.fuel*.9;const t=cyl(p,steel,r,24,x-3,r+2,z-9,22);t.position.y=r+4;t.rotation.z=Math.PI/2;
  for(const s of[-1,1]){ball(p,steel,r,x-3+s*12,r+4,z-9,.35,1,1);box(p,mat('stone'),3,5,r*1.7,x-3+s*8,0,z-9)}
  box(p,red,1.6,r*2+.6,r*2+.6,x-3,4,z-9);
  /* pump with hose */
  box(p,red,7,15,5,x-9,1,z+12);box(p,mat('plaster'),5,5,5.6,x-9,9,z+12);box(p,dark,9,2,7,x-9,16,z+12);beam(p,dark,.6,[x-5.5,12,z+12],[x-2,4,z+15]);beam(p,dark,.6,[x-2,4,z+15],[x+1,8,z+13]);
  for(let i=0;i<u.fuel;i++){const bx=x+5+(i%2)*8.6,bz=z+4+Math.floor(i/2)*9;cyl(p,i%2?red:mat('noise','#5d6b3f',{metalness:.3}),4,11,bx,1,bz,18);for(const y of[4,9.5]){add(p,new T.TorusGeometry(4.1,.4,6,18),dark,bx,y,bz).rotation.x=Math.PI/2}}}
function cabin(p,x,z){const lg=mat('bark','#d0ab86'),rf=mat('roof','#c59a86'),wd=mat('wood','#7a5a40');
  for(let i=0;i<5;i++){for(const s of[-1,1]){beam(p,lg,1.6,[x-12,1.6+i*3,z+s*9],[x+12,1.6+i*3,z+s*9]);beam(p,lg,1.6,[x+s*10.6,3+i*3,z-10.4],[x+s*10.6,3+i*3,z+10.4])}}
  roof(p,wd,rf,21,23,x,15.4,z,9,Math.PI/2);box(p,winMat,5,5,.8,x-5,6,z+10.6);box(p,wd,7,1,1.4,x-5,11,z+10.8);box(p,wd,6,11,1,x+5,0,z+10.9);box(p,mat('stone'),3.6,12,3.6,x+6,16,z-4)}
function tent(p,x,z,col){const m=mat('canvas',col,{side:T.DoubleSide}),wd=mat('wood');gable(p,m,20,14,21,x,0,z);
  const s=new T.Shape();s.moveTo(-4,0);s.lineTo(4,0);s.lineTo(0,10);add(p,new T.ShapeGeometry(s),mat(null,'#15100b'),x,0,z+10.7);
  beam(p,wd,.6,[x,0,z+11],[x,16,z+11]);for(const k of[-1,1]){beam(p,mat(null,'#c9bd98'),.25,[x,14,z+11],[x+k*9,0,z+15]);box(p,wd,1,2.4,1,x+k*9,0,z+15)}}
function sandbags(p,cx,cz,len,ry,rows){const m=mat('canvas','#a8956a'),gr=new T.Group();gr.position.set(cx,0,cz);gr.rotation.y=ry;p.add(gr);
  for(let r=0;r<(rows||3);r++)for(let i=0;i<len-(r%2);i++)ball(gr,m,3.4,(i-(len-(r%2)-1)/2)*6.2,1.8+r*3,0,1.05,.52,.72)}
function armory(p,u,W){const x=W*.66,z=W*.72,conc=mat('stone','#8f958a'),met=mat('metal','#5d684a'),iron=mat(null,'#23262a',{metalness:.7,roughness:.4}),crate=mat('wood','#8d8552');
  box(p,conc,24,13,18,x,0,z-3);box(p,met,28,2,22,x,13,z-3);box(p,mat(null,'#111311'),9,9,1,x,0,z+6.2);
  sandbags(p,x-10,z+12,3,0);sandbags(p,x+14,z+12,2,0);
  for(let i=0;i<u.gun;i++){const gx=x-10+i*5;beam(p,iron,.7,[gx,15,z-9],[gx,26,z-7]);box(p,mat('wood','#6d4a30'),1.6,4,2.4,gx,15,z-8.6)}
  for(let i=0;i<Math.min(u.gun,3);i++){box(p,crate,7,5,7,x+16,i*5,z-4);box(p,iron,7.2,.8,7.2,x+16,i*5+2,z-4)}}
function workshop(p,u,x,z){const wd=mat('wood'),met=mat('metal','#9ba1a3'),lg=mat('bark','#d0ab86'),end=mat('wood','#e0bd8c'),iron=mat(null,'#2b2e31',{metalness:.7,roughness:.4});
  for(const a of[-16,16])for(const b of[-11,11])beam(p,wd,1.3,[x+a,0,z+b],[x+a,b<0?21:17,z+b]);
  const r=box(p,met,38,1.4,28,x,18.6,z);r.rotation.x=.17;box(p,wd,32,13,1.6,x,0,z-11);
  box(p,wd,18,1.6,8,x-4,8,z);for(const a of[-12,4])for(const b of[-3,3])beam(p,wd,.8,[x+a,0,z+b],[x+a,8,z+b]);
  const saw=add(p,cylG(1,1,24),mat('metal','#dfe3e4'),x-7,11.6,z,4,.6,4);saw.rotation.x=Math.PI/2;box(p,iron,6,2,2,x+1,9.6,z);
  for(let i=0;i<2+u.shop;i++){const row=i<4?0:1,k=i<4?i:i-4;beam(p,lg,2.2,[x+17+k*4.4+row*2.2,2.2+row*3.8,z-6],[x+17+k*4.4+row*2.2,2.2+row*3.8,z+10]);ball(p,end,2,x+17+k*4.4+row*2.2,2.2+row*3.8,z+10,1,1,.25)}}
function clinic(p,x,z){const w=mat('canvas','#ffffff',{side:T.DoubleSide}),red=mat(null,'#c5271c');
  box(p,w,28,10,21,x,0,z);roof(p,w,mat('canvas','#e9e6da'),28,21,x,10,z,10,Math.PI/2);
  box(p,mat(null,'#2a2620'),7,9,1,x,0,z+10.8);
  for(const[dx,dz]of[[-8,11],[8,11]]){box(p,red,6,1.8,.6,x+dx,5.2,z+dz);box(p,red,1.8,6,.6,x+dx,3.1,z+dz)}
  const c=new T.Group();c.position.set(x,17.6,z+8);c.rotation.x=.75;p.add(c);box(c,w,11,.8,11,0,0,0);box(c,red,9,1,3,0,.4,0);box(c,red,3,1,9,0,.45,0)}
function mast(p,u,x,z){const st=mat('metal','#c9cfd2'),red=mat(null,'#c43225'),H=52+u.radio*8;
  const at=(i,y)=>{const k=1-y/H*.78,c=[[-1,-1],[1,-1],[1,1],[-1,1]][i%4];return[x+c[0]*9*k,y,z+c[1]*9*k]};
  for(let i=0;i<4;i++){beam(p,st,.9,at(i,0),at(i,H));for(let y=0;y<H-8;y+=11){beam(p,st,.4,at(i,y),at(i+1,y+11));beam(p,st,.4,at(i,y+11),at(i+1,y+11))}}
  beam(p,red,.6,[x,H,z],[x,H+14,z]);ball(p,glow('#ff3b30'),2.2,x,H+15,z);
  const d=add(p,geo('dish',()=>new T.SphereGeometry(1,18,10,0,TAU,0,1.1)),mat(null,'#e8ebe9',{side:T.DoubleSide,metalness:.3}),x+5,H*.72,z+4,8,8,8);d.rotation.x=-Math.PI/2-.3;
  box(p,mat('plaster','#cfc8b2'),10,9,9,x+13,0,z+3);box(p,winMat,4,3,.6,x+13,4,z+7.8)}
function plot(p,x,z){const d=mat('dirt','#8d6b45'),wd=mat('wood'),rope=mat(null,'#e0c24a'),brick=mat('noise','#a9573c');
  box(p,d,30,.7,24,x,.5,z);const c=[[-15,-12],[15,-12],[15,12],[-15,12]];
  c.forEach(([a,b],i)=>{beam(p,wd,.9,[x+a,0,z+b],[x+a,8,z+b]);const n=c[(i+1)%4];beam(p,rope,.35,[x+a,6.5,z+b],[x+n[0],6.5,z+n[1]])});
  for(let r=0;r<3;r++)for(let i=0;i<3-r;i++)box(p,brick,5.4,2.4,3,x-6+i*6+r*3,1+r*2.5,z+3);
  for(let i=0;i<3;i++)beam(p,wd,1.2,[x-10,2+i*.3,z-7+i*3],[x+10,2+i*.3,z-6+i*3])}
function expandSign(p,W){const x=-W*.7,z=W-13,wd=mat('wood');for(const k of[-7,7])beam(p,wd,1,[x+k,0,z],[x+k,15,z]);box(p,mat('wood','#d9b888'),19,10,1.6,x,9,z);
  const ink=mat(null,'#3a2a1a');for(const s of[-1,1]){beam(p,ink,.5,[x,14,z+1.2],[x+s*7,14,z+1.2]);beam(p,ink,.5,[x+s*7,14,z+1.2],[x+s*4.5,16,z+1.2]);beam(p,ink,.5,[x+s*7,14,z+1.2],[x+s*4.5,12,z+1.2])}}

function kitchen(p,u,x,z){const wd=mat('wood'),st=mat('stone'),iron=mat(null,'#2b2e31',{metalness:.7,roughness:.35});
  for(const a of[-10,10])for(const b of[-8,8])beam(p,wd,.9,[x+a,0,z+b],[x+a,15,z+b]);
  roof(p,wd,mat('canvas',['#c9563f','#c9563f','#d8a23a','#4f7f9f'][u.kitchen]),22,18,x,15,z,6,Math.PI/2);
  box(p,st,9,7,8,x-5,0,z-2);cyl(p,iron,3.2,4,x-5,7,z-2,18);cyl(p,st,1.6,22,x-9,0,z-6,10);
  box(p,wd,10,1.4,7,x+5,7,z+2);for(const a of[2,8])box(p,wd,1,7,1,x+a,0,z+2);
  for(let i=0;i<u.kitchen;i++){cyl(p,iron,1.6,2.4,x+2+i*3.2,8.4,z+2,12)}}
/* barbed wire and spikes outside the wall */
function traps(p,u,W){const wd=mat('bark'),wire=mat('metal','#8d9296'),R=W+17;
  if(!u.wire){for(const x of[W*.45,W*.62,W*.79]){beam(p,wd,1,[x,0,R-2],[x+1,7,R-2])}return}
  for(let s=0;s<4;s++)for(let t=-W;t<=W;t+=Math.max(9,17-u.wire*2)){if((s===2||s===0)&&Math.abs(t)<30)continue;if(s%2&&Math.abs(t)<30)continue;
    const P=(a,off)=>s===0?[a,-R-off]:s===1?[R+off,a]:s===2?[-a,R+off]:[-R-off,-a],[x,z]=P(t,0),[x1,z1]=P(t-3,-3),[x2,z2]=P(t+3,3),[x3,z3]=P(t+3,-3),[x4,z4]=P(t-3,3);
    beam(p,wd,.8,[x1,0,z1],[x2,8,z2]);beam(p,wd,.8,[x3,0,z3],[x4,8,z4]);const c=add(p,geo('coil',()=>new T.TorusGeometry(1,.07,5,14)),wire,x,4,z,4,4,4);c.rotation.y=s%2?0:Math.PI/2;
    if(u.wire>2){const[a,b]=P(t,9);add(p,cylG(0,1,7),wd,a,3,b,1.4,7,1.4)}}}

function buildBase(){
  clearG(baseG);const u=S.up,W=WR(),dirt=mat('dirt');dirt.userData.flat=1;
  box(baseG,dirt,W*2,.9,W*2,0,.1,0);
  const path=mat('stone','#c2ae8a');for(let z=56;z<W-4;z+=9)box(baseG,path,20-(z%2)*3,.5,7,0,.8,z);
  church(baseG);
  if(!u.farm)plot(baseG,...LAYOUT.farm);
  for(let b=0;b<Math.min(u.farm,6);b++){const x=-92+(b%2)*34,z=30+Math.floor(b/2)*29;if(z>W-14)continue;greenhouse(baseG,x,z)}
  if(u.well)well(baseG,u,W);else plot(baseG,...LAYOUT.well);
  if(u.fuel)fuelDepot(baseG,u);else if(!locked('fuel'))plot(baseG,...LAYOUT.fuel);
  if(u.gun>1)armory(baseG,u,W);else if(!locked('gun'))plot(baseG,W*.66,W*.72);
  if(u.kitchen)kitchen(baseG,u,...LAYOUT.kitchen);else plot(baseG,...LAYOUT.kitchen);
  traps(baseG,u,W);
  carG=vehicle('#4a6b48');carG.visible=false;carG.position.set(38,0,W-30);carG.traverse(o=>o.userData.keep=1);baseG.add(carG);
  for(let i=0;i<u.house;i++){const x=50+(i%3)*27,z=-94+Math.floor(i/3)*28;if(x>W-14)continue;if(i<2)tent(baseG,x,z,i?'#8fa576':'#b7a676');else cabin(baseG,x,z)}
  if(u.shop)workshop(baseG,u,-82,-74);else if(!locked('shop'))plot(baseG,...LAYOUT.shop);
  if(u.clinic)clinic(baseG,...LAYOUT.clinic);else if(!locked('clinic'))plot(baseG,...LAYOUT.clinic);
  if(u.radio)mast(baseG,u,...LAYOUT.radio);else if(!locked('radio'))plot(baseG,...LAYOUT.radio);
  if(u.land<UP.land.max)expandSign(baseG,W);
  /* crates, barrels and a log pile */
  for(let i=0;i<22;i++){const x=(srnd(i+40)-.5)*W*1.8,z=(srnd(i+80)-.5)*W*1.8;if(Math.abs(x)<W*.86&&Math.abs(z)<W*.86)continue;
    if(i%2){box(baseG,mat('wood','#c39a68'),8,8,8,x,0,z)}else{cyl(baseG,mat('noise','#6a6f52',{metalness:.3}),4,10,x,0,z,16)}}
  const wp=mat('noise','#4f7a2e');for(let i=0;i<70;i++){const x=(srnd(i+300)-.5)*W*1.9,z=(srnd(i+400)-.5)*W*1.9;add(baseG,new T.ConeGeometry(1,1,5,1,true),wp,x,1.6,z,1.2,3.4,1.2)}
  bake(baseG);
}
function buildWall(){
  clearG(wallG);const u=S.up,W=WR(),lv=u.wall,hpw=S.wall/wallMax(lv),H=13+Math.min(lv,6)*2.4;
  const logM=[mat('bark','#c9a27c'),mat('bark','#e0bd94')],tipM=mat('wood','#e8c896'),stM=[mat('stone','#d9d0bc'),mat('stone','#c3b9a4')],steel=[mat('metal','#9fb0bb'),mat('metal','#8697a3')],wd=mat('wood'),dark=mat('wood','#7d5a3c'),iron=mat(null,'#2c2e30',{metalness:.7,roughness:.4});
  const n=Math.round(W*2/(lv<3?7.2:17)),step=W*2/n;
  for(let s=0;s<4;s++)for(let i=0;i<n;i++){const p=-W+step*(i+.5),[x,z]=s===0?[p,-W]:s===1?[W,p]:s===2?[-p,W]:[-W,-p],k=s*100+i,side=s%2===1;
    if(S.wall<=0){if(srnd(k)<.45){const a=srnd(k+2)*3;beam(wallG,logM[0],2.4,[x-Math.cos(a)*6,2,z-Math.sin(a)*6],[x+Math.cos(a)*6,3,z+Math.sin(a)*6])}continue}
    if(hpw<.5&&srnd(k+7)<(hpw<.25?.22:.09))continue;
    if(s===2&&Math.abs(x)<18)continue;
    const hh=H*(hpw<.75&&srnd(k+3)<.25?.55:1)*(.95+srnd(k+9)*.1);
    if(lv<3){cyl(wallG,logM[k%2],step*.52,hh,x,0,z,10);add(wallG,cylG(0,1,10),tipM,x,hh+2.6,z,step*.52,5.2,step*.52)}
    else{const m=(lv<5?stM:steel)[k%2];box(wallG,m,side?8:step,hh,side?step:8,x,0,z);box(wallG,lv<5?stM[1]:steel[1],side?10:step+1,1.8,side?step+1:10,x,hh,z);
      if(i%2)box(wallG,m,side?9:step*.55,4.5,side?step*.55:9,x,hh+1.8,z)}}
  if(S.wall>0){ /* gate */
    for(const s of[-1,1]){beam(wallG,logM[0],3.4,[s*19,0,W],[s*19,H+9,W]);box(wallG,dark,17,H,2.6,s*8.6,0,W);for(const y of[3,H-4])box(wallG,iron,16,1.4,3.2,s*8.6,y,W);beam(wallG,iron,.6,[s*15.5,4,W+1.8],[s*2,H-4,W+1.8])}
    beam(wallG,logM[1],2,[-19,H+8,W],[19,H+8,W]);
    if(lv<3)for(const y of[H*.3,H*.72])for(const s of[-1,1]){beam(wallG,wd,.9,[s*19,y,W-s*0-4],[s*(W-2),y,W-4]);beam(wallG,wd,.9,[-W+4,y,s*19],[-W+4,y,s*(W-2)])}}
  for(let i=0;i<4;i++){const[gx,gy]=towerPos(i),x=gx-200,z=gy-200;
    if(i<u.tower){const Y=H+19;for(const a of[-10,10])for(const b of[-10,10]){beam(wallG,dark,1.7,[x+a*1.15,0,z+b*1.15],[x+a,Y,z+b]);beam(wallG,dark,1,[x+a,Y,z+b],[x+a,Y+19,z+b])}
      for(const a of[-10,10]){beam(wallG,wd,.8,[x+a*1.1,3,z-11],[x+a,Y-2,z+10]);beam(wallG,wd,.8,[x-11,3,z+a*1.1],[x+10,Y-2,z+a])}
      box(wallG,wd,28,2.4,28,x,Y,z);for(const a of[-13,13]){box(wallG,wd,1.6,8,27,x+a,Y+2,z);box(wallG,wd,27,8,1.6,x,Y+2,z+a)}
      const r=add(wallG,cylG(0,1,4),mat('roof','#c59a86'),x,Y+25,z,23,13,23);r.rotation.y=Math.PI/4;
      const m=avReady?avatar('guard'+(i%2),null,true):person3('#3c4a55',true);m.position.set(x,Y+2.4,z);m.scale.setScalar(avReady?15:1.25);m.rotation.y=Math.atan2(x,z);m.traverse(o=>o.userData.keep=1);wallG.add(m)}
    else if(S.wall>0){const m=lv<3?logM[0]:(lv<5?stM:steel)[0];cyl(wallG,m,7.5,H+5,x,0,z,16);add(wallG,cylG(0,1,16),lv<3?tipM:mat('roof'),x,H+10,z,8.6,9,8.6)}}
  if(S.wall>0&&lv>=2)for(const[x,z]of[[-W+6,0],[W-6,0],[0,-W+6],[-24,W-5],[24,W-5]]){beam(wallG,dark,.9,[x,0,z],[x,H+8,z]);ball(wallG,glow('#ffb347'),2,x,H+9.4,z)}
  bake(wallG)}

/* ---------- characters ---------- */
const skinned=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
/* merge coloured primitives into one geometry: [geometry, colour, position, scale, tiltX] */
function fuse(parts){const p=[],n=[],c=[],o=new T.Object3D();
  for(const[g0,col,pos,sc,rx,rz]of parts){const s=g0.index?g0.toNonIndexed():g0.clone();o.position.fromArray(pos);o.scale.fromArray(sc);o.rotation.set(rx||0,0,rz||0);o.updateMatrix();s.applyMatrix4(o.matrix);
    const k=lin(col),P=s.attributes.position.array,N=s.attributes.normal.array;for(let i=0;i<P.length;i+=3){p.push(P[i],P[i+1],P[i+2]);n.push(N[i],N[i+1],N[i+2]);c.push(k.r,k.g,k.b)}s.dispose()}
  const g0=new T.BufferGeometry();g0.setAttribute('position',new T.Float32BufferAttribute(p,3));g0.setAttribute('normal',new T.Float32BufferAttribute(n,3));g0.setAttribute('color',new T.Float32BufferAttribute(c,3));g0.computeBoundingSphere();return g0}
const lc=new T.CylinderGeometry(1,.78,1,9),ls=new T.SphereGeometry(1,11,8),lb=new T.BoxGeometry(1,1,1),FC={};
const mesh=g0=>{const m=new T.Mesh(g0,skinned);m.castShadow=true;return m};
function figure(key,o){
  const P=FC[key]||(FC[key]={
    body:fuse([[lc,o.shirt,[0,11,0],[3.4,7.4,2.2],Math.PI],[ls,o.shirt,[0,14,0],[3.9,1.9,2.4]],[lc,o.pants,[0,7.4,0],[2.9,1.8,1.9]],[lc,'#2b2118',[0,8,0],[3,.7,2]],
      [lc,o.skin,[0,15.4,o.lean*.6],[1,1.4,1]],[ls,o.skin,[0,17.9,o.lean],[2.5,2.8,2.5]],...(o.hair?[[ls,o.hair,[0,19.2,o.lean-.35],[2.75,2,2.8]]]:[]),
      [ls,o.eyes,[-.95,18.1,o.lean+2.3],[.42,.34,.3]],[ls,o.eyes,[.95,18.1,o.lean+2.3],[.42,.34,.3]],...(o.pack?[[lb,o.pack,[0,11.6,-2.8],[4.8,6,2.4]]]:[])]),
    leg:fuse([[lc,o.pants,[0,-3.4,0],[1.45,6.8,1.45]],[ls,'#231c17',[0,-7,.6],[1.35,1,2.1]]]),
    arm:fuse([[ls,o.shirt,[0,0,0],[1.35,1.35,1.35]],[lc,o.shirt,[0,-2,0],[1.2,4,1.2]],[lc,o.skin,[0,-5,0],[.85,3.4,.85]],[ls,o.skin,[0,-7,0],[.95,1.1,.95]]]),
    gun:o.gun&&fuse([[lb,'#17181a',[2.6,11.3,6.6],[1.2,1.7,9]],[lc,'#17181a',[2.6,11.7,12.6],[.5,4,.5],Math.PI/2],[lb,'#5d3d24',[2.6,10.6,3],[1.3,2.4,3.4]]])});
  const m=new T.Group(),limb=(g0,x,y,z)=>{const p=new T.Group();p.position.set(x,y,z||0);p.add(mesh(g0));m.add(p);return p};
  m.add(mesh(P.body));m.userData.legs=[limb(P.leg,-1.6,7.4),limb(P.leg,1.6,7.4)];m.userData.arms=[limb(P.arm,-4.3,13.6),limb(P.arm,4.3,13.6)];
  if(o.gun){m.userData.arms[1].rotation.x=-1.2;m.userData.arms[0].rotation.x=-1;m.add(mesh(P.gun))}
  return m}
const HAIR=['#3b2a1c','#151210','#7a4a26','#b08a4a'],SKIN=['#e2b08a','#c98f68','#f0c6a0','#a8734f'];
function person3(shirt,gun,look){const k=look||0;return figure('p'+shirt+gun+k,{shirt,pants:['#2f3a46','#4a4032','#2b2b2e'][k%3],skin:SKIN[k%4],hair:HAIR[k%4],eyes:'#241a12',lean:0,gun,pack:gun?'#4a4a30':null})}
function zombie3(kind){const v=(Math.random()*3)|0,shirt=kind==='big'?'#4d5637':kind==='fast'?'#8a4a3a':['#5e6b52','#52606b','#6b5d6e'][v];
  const m=figure('z'+kind+v,{shirt,pants:'#3a3b30',skin:['#94ae6e','#a3b888','#869e70'][v],hair:v===1?null:'#3a3a2a',eyes:'#ff3020',lean:1.6});
  m.userData.arms.forEach((a,i)=>a.rotation.x=-1.4-i*.15);m.scale.setScalar(kind==='big'?2.15:kind==='fast'?1.3:1.55);return m}

/* ---------- realistic people (Microsoft Rocketbox avatars, MIT licence, see av/LICENSE.md) ----------
   each model: arms-down mesh with 11 joints; all joint axes are world axes, so limbs swing on rotation.x */
const AVK=['civ0','civ1','civ2','civ3','civ4','guard0','guard1','hero','gardener','cook','builder','water'],ALPHA=['civ0','civ1','civ3','civ4','gardener','builder'],ZSRC=['civ0','civ1','civ2','civ4'];
const PARENT=[-1,0,1,1,3,1,5,0,7,0,9],AV={},AVM={};let avReady=false;
async function loadAvatars(){
  const L=new T.TextureLoader(),tx=async(n,srgb)=>{const t=await L.loadAsync(`av/${n}.jpg`);if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=4;return t};
  const mk=(map,alpha)=>new T.MeshStandardMaterial(Object.assign({map,color:lin('#d8d4cc'),roughness:.85,skinning:true},alpha?{alphaMap:alpha,alphaTest:.45,side:T.DoubleSide}:{}));
  await Promise.all(AVK.map(async k=>{const res=await fetch(`av/${k}.bin`);if(!res.ok)throw new Error(k);const buf=await res.arrayBuffer(),hl=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl)));
    let o=4+hl;const take=(C,n)=>{const a=new C(buf.slice(o,o+n*C.BYTES_PER_ELEMENT));o+=n*C.BYTES_PER_ELEMENT;return a};
    const P=take(Int16Array,h.n*3),U=take(Uint16Array,h.n*2),I=take(Uint16Array,h.i),N=take(Int8Array,h.n*3),SI=take(Uint8Array,h.n*4),SW=take(Uint8Array,h.n*4),g0=new T.BufferGeometry();
    g0.setAttribute('position',new T.BufferAttribute(Float32Array.from(P,v=>v/1e4),3));g0.setAttribute('normal',new T.BufferAttribute(N,3,true));g0.setAttribute('uv',new T.BufferAttribute(U,2,true));
    g0.setAttribute('skinIndex',new T.Uint16BufferAttribute(Uint16Array.from(SI),4));g0.setAttribute('skinWeight',new T.BufferAttribute(SW,4,true));g0.setIndex(new T.BufferAttribute(I,1));
    g0.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.5);g0.userData.shared=1;AV[k]={g:g0,j:h.joints};
    const al=ALPHA.includes(k)?await tx(k+'_a'):null;AVM[k]=mk(await tx(k,true),al);
    const z=ZSRC.indexOf(k);if(z>=0)AVM['z'+z]=mk(await tx('z'+z,true),al)}));
  avReady=true;
  for(const m of[PM,ZM]){for(const o of m.values())scene.remove(o);m.clear()}wallKey=''}
let rifleG=null;
function avatar(key,skin,gun){
  const A=AV[key],mesh=new T.SkinnedMesh(A.g,AVM[skin||key]),B=A.j.map(()=>new T.Bone());
  B.forEach((b,i)=>{const p=PARENT[i];b.position.fromArray(A.j[i]);if(p>=0){b.position.sub(_a.fromArray(A.j[p]));B[p].add(b)}});
  mesh.add(B[0]);mesh.updateMatrixWorld(true);mesh.bind(new T.Skeleton(B));mesh.castShadow=true;
  const G0=new T.Group();G0.add(mesh);
  G0.userData={av:true,chest:B[1],head:B[2],arms:[B[3],B[5]],fores:[B[4],B[6]],legs:[B[7],B[9]],calves:[B[8],B[10]]};
  if(gun){rifleG=rifleG||fuse([[lb,'#141517',[0,0,0],[.055,.085,.5]],[lc,'#141517',[0,.012,.4],[.018,.34,.018],Math.PI/2],[lb,'#4c3320',[0,-.02,-.33],[.05,.11,.2]],[lb,'#1d1f21',[0,-.11,.06],[.04,.16,.075],.25],[lb,'#141517',[0,.065,-.02],[.03,.035,.16]]]);
    rifleG.userData.shared=1;const rf=new T.Mesh(rifleG,skinned);rf.castShadow=true;rf.position.set(-.07,.04,.33);rf.rotation.set(.04,.16,0);B[1].add(rf);
    B[3].rotation.set(-.55,0,-.12);B[4].rotation.set(-1.05,0,-.5);B[5].rotation.set(-.3,0,.12);B[6].rotation.set(-1.25,0,.35)}
  return G0}
const MODEL={guard:p=>'guard'+(p.id%2),gardener:()=>'gardener',cook:()=>'cook',builder:()=>'builder',water:()=>'water',scav:()=>'civ0'};
const modelOf=p=>MODEL[p.job]?MODEL[p.job](p):'civ'+(p.id%5);

/* ---------- per frame ---------- */
let baseKey='',wallKey='';const ZM=new Map(),PM=new Map(),FXM=new Map();
const shotGeo=new T.BufferGeometry();shotGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*2*80),3));
const shotLines=new T.LineSegments(shotGeo,new T.LineBasicMaterial({color:'#ffe58a'}));shotLines.frustumCulled=false;
const flashes=[],fxG=new T.SphereGeometry(1,10,8),discG=new T.CircleGeometry(1,20),FXMAT={};
const flatMat=c=>FXMAT[c]||(FXMAT[c]=new T.MeshBasicMaterial({color:c}));
function prune(map,keep){for(const[k,m]of map)if(!keep.has(k)){scene.remove(m);map.delete(k)}}
function walk(m,sw){const u=m.userData,[a,b]=u.legs;a.rotation.x=sw;b.rotation.x=-sw;
  if(u.calves){u.calves[0].rotation.x=Math.max(0,sw)*1.3;u.calves[1].rotation.x=Math.max(0,-sw)*1.3}}
function sync(now){
  const u=S.up,bk=[u.kitchen,u.wire,u.fuel,u.gun,u.farm,u.well,u.house,u.shop,u.clinic,u.radio,u.land].join();
  if(bk!==baseKey){baseKey=bk;buildBase()}
  const hp=S.wall/wallMax(u.wall),wk=[u.wall,u.tower,u.land,S.wall<=0?0:hp<.25?1:hp<.5?2:hp<.75?3:4].join();
  if(wk!==wallKey){wallKey=wk;buildWall()}
  const W=WR(),gs=S.night?guards():[],keep=new Set(),list=S.night?gs:homePpl();
  const AT={scav:[-W+24,30],gardener:[-74,46],water:[50,42],cook:[46,18],builder:[-W+22,-20]},JC={gardener:'#3f8a3a',water:'#2f7fc0',cook:'#e8e4da',builder:'#d4761f',scav:'#8a7a50'},seen={};
  list.forEach((p,i)=>{const col=p.hurt?'#9a3a34':S.night?'#3d566b':JC[p.job]||['#3d5f7a','#7a5670','#a8773a','#54724c'][i%4],model=modelOf(p),key=p.id+col+model+(S.night?'n':'d');keep.add(key);let m=PM.get(key);
    if(!m){if(avReady){m=avatar(model,null,!!S.night);m.scale.setScalar(21)}else{m=person3(col,!!S.night,p.id);m.scale.setScalar(1.4)}PM.set(key,m);scene.add(m)}
    if(S.night){const[x,y]=guardPos(i,gs.length);m.position.set(x-200,0,y-200);const z=nearest(x,y,guardRange());m.rotation.y=z?Math.atan2(z.x-x,z.y-y):Math.atan2(x-200,y-200);walk(m,0)}
    else if(AT[p.job]&&!p.hurt){const k=seen[p.job]=(seen[p.job]||0)+1,[ax,az]=AT[p.job],sw=Math.sin(now/220+i*2);
      m.position.set(ax+(k-1)*11,0,az+((k-1)%2)*7);m.rotation.y=p.job==='gardener'?0:Math.PI;walk(m,0);m.userData.arms[0].rotation.x=-.7-sw*.35;m.userData.arms[1].rotation.x=-.7+sw*.35;if(m.userData.av){m.userData.chest.rotation.x=.18;m.userData.fores[0].rotation.x=m.userData.fores[1].rotation.x=-.6}}
    else{const d=i%2?1:-1,a=now/(3600+i*170)*d+i*2.1,r=Math.min(W-20,54+(i*23)%Math.max(30,W-70));m.position.set(Math.cos(a)*r,0,Math.sin(a)*r);m.rotation.y=Math.atan2(-Math.sin(a)*d,Math.cos(a)*d);
      const sw=Math.sin(now/170+i)*(m.userData.av?.42:.55);walk(m,sw);m.userData.arms[0].rotation.x=-sw*.7;m.userData.arms[1].rotation.x=sw*.7;if(m.userData.av){m.userData.chest.rotation.x=0;m.userData.fores[0].rotation.x=m.userData.fores[1].rotation.x=-.25}}});
  if(!heroAway()){const key='hero'+(S.night?'n':'d');keep.add(key);let m=PM.get(key);
    if(!m){if(avReady){m=avatar('hero',null,!!S.night);m.scale.setScalar(23)}else{m=person3('#8a6420',!!S.night,8);m.scale.setScalar(1.7)}PM.set(key,m);scene.add(m)}
    m.position.set(S.night?0:-16,0,S.night?56:74);m.rotation.y=.1}
  if(carG)carG.visible=S.up.fuel>0&&!S.trips.some(t=>t.car);
  prune(PM,keep);
  const zk=new Set(zs);
  for(const z of zs){let m=ZM.get(z);if(!m){if(avReady){const v=(Math.random()*4)|0;m=avatar(ZSRC[v],'z'+v);m.scale.setScalar(z.kind==='big'?29:z.kind==='fast'?19:21);
      const u=m.userData;u.chest.rotation.set(z.kind==='fast'?.5:.3,0,(Math.random()-.5)*.25);u.head.rotation.set(-.15,0,(Math.random()-.5)*.6);u.fores[0].rotation.x=-.25;u.fores[1].rotation.x=-.45}else m=zombie3(z.kind);ZM.set(z,m);scene.add(m)}
    const x=z.x-200,y=z.y-200,sw=Math.sin(z.w)*.6;m.position.set(x,Math.abs(sw)*.8,y);m.rotation.y=Math.atan2(-x,-y);m.rotation.z=sw*.1;walk(m,sw);
    m.userData.arms[0].rotation.x=-1.45+sw*.3;m.userData.arms[1].rotation.x=-1.3-sw*.3}
  prune(ZM,zk);
  const fk=new Set(fx);
  for(const f of fx){let m=FXM.get(f);
    if(!m){if(f.pool){m=new T.Mesh(discG,flatMat('#33491c'));m.rotation.x=-Math.PI/2;m.position.set(f.x-200,1.4+Math.random()*.2,f.y-200)}
      else if(f.boom){m=new T.Mesh(fxG,new T.MeshBasicMaterial({color:'#ffb13b',transparent:true}));m.position.set(f.x-200,8,f.y-200)}
      else{m=new T.Mesh(fxG,flatMat(f.c.slice(0,7)==='#fff8'?'#ffffff':f.c));m.scale.setScalar(f.r*.8);m.position.set(f.x-200,f.c==='#fff8'?3:13,f.y-200)}
      FXM.set(f,m);scene.add(m)}
    if(f.pool)m.scale.setScalar(f.r*1.3*Math.min(1,f.t/2));else if(f.boom){m.scale.setScalar(f.r*(1.15-f.t*1.6));m.material.opacity=clamp(f.t*2.5,0,1)}}
  prune(FXM,fk);
  const a=shotGeo.attributes.position.array;let n=0;
  for(const s of shots.slice(0,80)){const tall=Math.hypot(Math.abs(s.x-200)-W,Math.abs(s.y-200)-W)<20?H0()+30:15;a.set([s.x-200,tall,s.y-200,s.x2-200,14,s.y2-200],n*6);
    let f=flashes[n];if(!f){f=new T.Mesh(fxG,flatMat('#fff2a8'));f.scale.setScalar(2.2);scene.add(f);flashes[n]=f}f.visible=true;f.position.set(s.x-200,tall,s.y-200);n++}
  for(let i=n;i<flashes.length;i++)flashes[i].visible=false;
  shotGeo.setDrawRange(0,n*2);shotGeo.attributes.position.needsUpdate=true;if(!shotLines.parent)scene.add(shotLines)}
const H0=()=>13+Math.min(S.up.wall,6)*2.4;

/* ---------- camera + frame ---------- */
function resize(){const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2.5);R3.w=r.width||1;R3.h=r.height||1;cv.width=R3.w*d;cv.height=R3.h*d;g.setTransform(d,0,0,d,0,0);
  if(ren){ren.setPixelRatio(d);ren.setSize(R3.w,R3.h,false)}}
function placeCam(){
  const asp=R3.w/R3.h;cam.aspect=asp;const need=(WR()+16)*1.1,tv=Math.tan(cam.fov*Math.PI/360),dist=clamp(need/(tv*Math.min(asp*1.05,1.25)),300,1900)/R3.zoom;
  const cp=Math.cos(R3.pitch);cam.position.set(Math.sin(R3.yaw)*cp*dist,Math.sin(R3.pitch)*dist,Math.cos(R3.yaw)*cp*dist);cam.lookAt(0,10,0);cam.updateProjectionMatrix();
  scene.fog.near=dist+220;scene.fog.far=dist+1100}
const DAYC=new THREE.Color('#a9bfca'),DUSK=new THREE.Color('#c9825a'),NIGHT=new THREE.Color('#26345e'),BG=new THREE.Color();
function toScreen(x,h,y){V.set(x-200,h,y-200).project(cam);return V.z>1?null:[(V.x+1)/2*R3.w,(1-V.y)/2*R3.h]}
function pickZombie(px,py){let best=null,bd=44*44;for(const z of zs){const p=toScreen(z.x,14,z.y);if(!p)continue;const d=(p[0]-px)**2+(p[1]-py)**2;if(d<bd){bd=d;best=z}}return best}

/* what a tap on the camp opens: screen points on every building, the closest wins */
function hotspots(){
  const u=S.up,W=WR(),h=[],at=(key,x,y,z,r)=>{const p=toScreen(x+200,y,z+200);if(p)h.push({key,x:p[0],y:p[1],r:r||30})};
  at('crew',-4,28,0,34);at('crew',-4,66,31,26);if(!heroAway())at('crew',-16,20,74,22);
  if(!locked('shop'))at('shop',-78,8,-76,34);if(!locked('clinic'))at('clinic',-84,12,-20,34);if(!locked('radio')){at('radio',-28,26,-92);at('radio',-28,58,-92,24)}
  at('house',62,10,-84,30);at('house',92,10,-72,30);if(!locked('fuel'))at('fuel',86,12,-8,34);
  at('farm',-90,10,34,28);at('farm',-58,10,34,26);at('farm',-76,8,62,26);at('well',64,14,38,32);if(!locked('gun'))at('gun',W*.66,10,W*.72,32);
  at('kitchen',46,9,4,28);at('wire',W*.62,4,W+15,30);at('wire',-W-17,4,W*.4,24);
  if(u.land<UP.land.max)at('land',-W*.7,14,W-13,28);
  for(let i=0;i<4;i++){const[x,y]=towerPos(i);at('tower',x-200,i<u.tower?H0()+14:H0()*.6,y-200,30)}
  at('map',0,9,W,30);at('map',38,10,W-30,26);
  for(let t=-W*.8;t<=W*.8;t+=18){at('wall',t,10,-W,16);at('wall',-W,10,t,16);at('wall',W,10,t,16);if(Math.abs(t)>30)at('wall',t,10,W,16)}
  return h}
function hitBuilding(px,py){let best=null,bd=1.6;for(const o of hotspots()){const d=Math.hypot(o.x-px,o.y-py)/o.r;if(d<bd){bd=d;best=o}}return best&&best.key}
/* a small green arrow over whatever can be built or upgraded now (no names) */
function badges(){
  const W=WR(),POS={shop:[-78,30,-76],clinic:[-84,30,-20],radio:[-28,S.up.radio?86:30,-92],house:[76,38,-84],fuel:[86,38,-8],farm:[-76,34,44],well:[62,52,38],gun:[W*.66,36,W*.72],
    kitchen:[46,32,4],wire:[W*.62,16,W+17],wall:[-W*.45,H0()+12,-W],tower:[W,S.up.tower>2?H0()+58:H0()+24,-W],land:[-W*.7,30,W-13]};
  for(const k in POS){if(!canPay(k))continue;const[x,y,z]=POS[k],p=toScreen(x+200,y,z+200);if(!p||p[1]<40||p[1]>R3.h-60)continue;const[px,py]=p;
    g.fillStyle='#2f8f2f';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(px,py,8.5,0,TAU);g.fill();g.stroke();g.beginPath();g.moveTo(px-4,py+1);g.lineTo(px,py-4);g.lineTo(px+4,py+1);g.moveTo(px,py-3.5);g.lineTo(px,py+4.5);g.lineWidth=2;g.stroke()}
  if(!heroAway()){const p=toScreen(184,37,274);if(p){g.font='14px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('⭐',p[0],p[1])}}}
function marks(){for(const z of zs){const p=toScreen(z.x,z.kind==='big'?52:38,z.y);if(!p)continue;g.fillStyle='#ff3b30';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(p[0]-6,p[1]-11);g.lineTo(p[0]+6,p[1]-11);g.lineTo(p[0],p[1]-2);g.closePath();g.fill();g.stroke()}}

let qLast=0,qSlow=0,qLow=false;
function quality(now){const d=now-qLast;qLast=now;if(qLow||d<=0||d>1000)return;qSlow=Math.max(0,qSlow+(d>45?1:-1));
  if(qSlow>120){qLow=true;ren.setPixelRatio(Math.min(devicePixelRatio||1,1.4));ren.setSize(R3.w,R3.h,false);sun.castShadow=false}}
function draw(now){
  g.clearRect(0,0,R3.w,R3.h);
  if(!ren){g.fillStyle='#fff';g.font='14px system-ui';g.textAlign='center';g.fillText('התלת־ממד לא נתמך בדפדפן הזה',R3.w/2,R3.h/2);return}
  if(!scene)init3d();
  sync(now);placeCam();
  const night=S.night?clamp(S.t/3,0,1):0,dusk=S.night?0:clamp((S.t-DAY+18)/18,0,1),dawnK=!S.night&&S.t<4?1-S.t/4:0;
  BG.copy(DAYC).lerp(DUSK,Math.max(dusk,dawnK));if(night)BG.copy(DUSK).lerp(NIGHT,night);scene.background.copy(BG);scene.fog.color.copy(BG).convertSRGBToLinear();
  hemi.intensity=.72-night*.18-dusk*.14;sun.intensity=1.75-night*1.15-dusk*.55;sun.color.set(night?'#8fa4e8':dusk>.3?'#ffab6e':'#fff0d2');
  const fl=1+Math.sin(now/90)*.08+Math.sin(now/37)*.06;fire.intensity=night*1.9*fl+.2;lamp.intensity=night*1.4;winMat.emissiveIntensity=night>.3||dusk>.6?.95:0;
  flames.forEach((f,i)=>{f.scale.y=(13-i*2.5)*(1+Math.sin(now/70+i*2)*.22);f.rotation.y=now/300+i});
  quality(now);ren.render(scene,cam);
  if(S.night)marks();else badges();
  for(const z of zs){if(z.hp>=z.max)continue;const p=toScreen(z.x,z.kind==='big'?46:32,z.y);if(!p)continue;g.fillStyle='#000a';g.fillRect(p[0]-10,p[1],20,3);g.fillStyle='#e05a47';g.fillRect(p[0]-10,p[1],20*clamp(z.hp/z.max,0,1),3)}
  const bar=(y,f,col,label)=>{g.fillStyle='#000a';g.fillRect(R3.w/2-90,y,180,13);g.fillStyle=col;g.fillRect(R3.w/2-90,y,180*clamp(f,0,1),13);g.fillStyle='#fff';g.font='bold 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(label,R3.w/2,y+7)};
  const hpw=S.wall/wallMax(S.up.wall);bar(6,hpw,hpw>.4?'#5f8a3a':'#c0503d',`חומה ${Math.ceil(S.wall)}/${wallMax(S.up.wall)}`);bar(22,S.home/homeMax,'#a0485a',`מקלט ${Math.ceil(S.home)}/${homeMax}`);
}

/* touch: tap = shoot, drag = rotate, two fingers = zoom */
const ptr=new Map();let moved=0,pinch=0;
cv.addEventListener('pointerdown',e=>{if(R3.street){audio();const q=cv.getBoundingClientRect();tapStreet(e.clientX-q.left,e.clientY-q.top);return}try{cv.setPointerCapture(e.pointerId)}catch(_){}if(!ptr.size)moved=0;ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===2){const[a,b]=[...ptr.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);moved=99}});
cv.addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;
  if(ptr.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved>12){R3.yaw-=dx*.008;R3.pitch=clamp(R3.pitch+dy*.005,.45,1.35)}}
  else{const[a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)R3.zoom=clamp(R3.zoom*d/pinch,.5,2.6);pinch=d}});
const up=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(e.type==='pointerup'&&!ptr.size&&moved<=12){audio();const r=cv.getBoundingClientRect();tapAt(e.clientX-r.left,e.clientY-r.top)}};
cv.addEventListener('touchend',e=>e.preventDefault(),{passive:false}); /* no ghost click on the window that a tap opens */
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();R3.zoom=clamp(R3.zoom*(e.deltaY<0?1.1:.9),.6,2.6)},{passive:false});
