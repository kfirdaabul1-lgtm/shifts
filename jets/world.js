'use strict';
const $=id=>document.getElementById(id);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const lerp=(a,b,t)=>a+(b-a)*t, ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
const UP=V(0,1,0), ARENA=3600;

/* ---------- save ---------- */
let SAVE={open:1,plane:0,assist:true,inv:false,mute:false};
try{Object.assign(SAVE,JSON.parse(localStorage.getItem('jets-save')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('jets-save',JSON.stringify(SAVE))}catch(e){}};

/* ---------- renderer ---------- */
const R=new THREE.WebGLRenderer({canvas:$('c3'),antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.98;
const scene=new THREE.Scene();
const cam=new THREE.PerspectiveCamera(68,1,1.5,30000);
const SUN=V(-.55,.36,.45).normalize();
const HAZE=0xb4cadc;
scene.fog=new THREE.Fog(HAZE,2600,11500);

function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);}t.anisotropy=8;return t;}

/* tiling noise, 3 independent channels, shared by ground, water and sky */
const NOISE=(()=>{const S=512,data=new Uint8Array(S*S*4);
 const layer=()=>{const out=new Float32Array(S*S);let amp=.5;for(let cell=64;cell>=2;cell/=2){const n=S/cell,g=new Float32Array(n*n).map(Math.random);
   for(let y=0;y<S;y++){const fy=y/cell,y0=fy|0,ty=fy-y0,v=ty*ty*(3-2*ty),r0=(y0%n)*n,r1=((y0+1)%n)*n;
    for(let x=0;x<S;x++){const fx=x/cell,x0=fx|0,tx=fx-x0,u=tx*tx*(3-2*tx),a=x0%n,b=(x0+1)%n;
     const top=g[r0+a]+(g[r0+b]-g[r0+a])*u,bot=g[r1+a]+(g[r1+b]-g[r1+a])*u;out[y*S+x]+=(top+(bot-top)*v)*amp;}}
   amp*=.55;}
  let lo=1e9,hi=-1e9;for(const q of out){if(q<lo)lo=q;if(q>hi)hi=q;}
  for(let i=0;i<out.length;i++)out[i]=(out[i]-lo)/(hi-lo);return out;};
 [layer(),layer(),layer()].forEach((l,c)=>{for(let i=0;i<l.length;i++)data[i*4+c]=l[i]*255;});
 const t=new THREE.DataTexture(data,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;})();

/* ---------- sky ---------- */
const TIME={value:0},U={s:{value:SUN},nz:{value:NOISE},t:TIME,haze:{value:new THREE.Color(HAZE)}};
const SKYFN=`uniform vec3 s,haze;uniform sampler2D nz;uniform float t;
 vec3 skyCol(vec3 n){float h=max(n.y,0.);
  vec3 c=mix(haze,vec3(.36,.60,.86),smoothstep(0.,.16,h));c=mix(c,vec3(.10,.30,.66),smoothstep(.1,.75,h));
  float u=max(dot(n,s),0.);c+=vec3(1.,.72,.42)*(pow(u,6.)*.22+pow(u,60.)*.25)+vec3(1.,.95,.82)*pow(u,1400.)*2.5;return c;}`;
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:U,
 vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;${SKYFN}
 void main(){vec3 n=normalize(d);vec3 c=skyCol(n);
  if(n.y>0.){vec2 p=n.xz/(n.y+.16);float a=texture2D(nz,p*.09+vec2(t*.0012,0.)).r,b=texture2D(nz,p*vec2(.55,.22)+vec2(a*.3,t*.002)).g;
   float cl=smoothstep(.52,.85,a*.65+b*.45)*smoothstep(.02,.2,n.y);c=mix(c,vec3(.97,.97,.99)+vec3(.1,.06,0.)*pow(max(dot(n,s),0.),5.),cl*.62);}
  else c=haze;
  gl_FragColor=vec4(c,1.);}`});
const sky=new THREE.Mesh(new THREE.SphereGeometry(16000,48,24),skyMat);sky.renderOrder=-1;scene.add(sky);
scene.add(new THREE.HemisphereLight(0xbcd6ff,0x6a604c,.85));
const sunL=new THREE.DirectionalLight(0xffe9c6,1.35);sunL.position.copy(SUN);scene.add(sunL);
let ENV=null;
{const p=new THREE.PMREMGenerator(R),s=new THREE.Scene();const em=skyMat.clone();em.uniforms=U;
 em.fragmentShader=em.fragmentShader.replace(/\}\s*$/,'\n#include <encodings_fragment>\n}');
 s.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,16),em));ENV=p.fromScene(s).texture;p.dispose();}

/* ---------- terrain ---------- */
function hash(x,z){const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);}
function noise(x,z){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
 return lerp(lerp(hash(xi,zi),hash(xi+1,zi),u),lerp(hash(xi,zi+1),hash(xi+1,zi+1),u),v);}
function fbm(x,z){let s=0,a=.5;for(let i=0;i<5;i++){s+=noise(x,z)*a;x*=2.03;z*=2.01;a*=.5;}return s;}
function ridge(x,z){let s=0,a=.55,w=1;for(let i=0;i<5;i++){let n=1-Math.abs(noise(x,z)*2-1);n*=n*w;w=clamp(n*1.6,0,1);s+=n*a;x*=2.1;z*=2.07;a*=.5;}return s;}
const shore=z=>Math.sin(z*.0011)*260+Math.sin(z*.0031)*90;
const BUILDINGS=new Map();
const RUNWAY={x:1220,z:-3300,w:70,l:1100};
const PADS=[[1750,-1500],[1750,1100],[800,3150]];
function height(x,z){
 const coast=x+shore(z);                     /* sea to the west (x<0); water line at coast=140 */
 if(coast<-500)return -30;
 const land=clamp((coast+200)/500,0,1);
 let h=lerp(-30,14,land);
 const m=clamp((coast-1300)/2000,0,1);
 if(m>0)h+=m*(Math.pow(ridge(x*.0006+7,z*.0006+3),1.25)*820+fbm(x*.0012,z*.0012)*300-90*m);
 const rw=clamp((Math.max(Math.abs(x-RUNWAY.x)-160,Math.abs(z-RUNWAY.z)-RUNWAY.l/2-120))/200,0,1);
 if(rw<1)return lerp(14,h,rw);
 for(const [c,pz] of PADS){const d=clamp((Math.hypot(coast-c,z-pz)-430)/260,0,1);if(d<1)return lerp(40,h,d);}
 return h;}
{const S=18000,N=300,g=new THREE.PlaneGeometry(S,S,N,N);g.rotateX(-Math.PI/2);
 const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i),p.getZ(i)));
 g.computeVertexNormals();
 const m=new THREE.ShaderMaterial({uniforms:U,
  vertexShader:`varying vec3 w,nm;void main(){w=position;nm=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 w,nm;${SKYFN}
  float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
  void main(){
   vec3 n1=texture2D(nz,w.xz*.00021).rgb,n2=texture2D(nz,w.xz*.0019).rgb,n3=texture2D(nz,w.xz*.017).rgb;
   vec3 N=normalize(nm);
   float coast=w.x+sin(w.z*.0011)*260.+sin(w.z*.0031)*90.;
   float slope=1.-N.y,hn=w.y+(n2.r-.5)*140.;
   vec3 c=mix(vec3(.33,.40,.18),vec3(.55,.52,.29),smoothstep(.35,.7,n1.r+(n2.g-.5)*.5));
   /* farm fields */
   if(w.y<110.&&slope<.08){vec2 q=mat2(.94,-.34,.34,.94)*w.xz/vec2(230.,170.),id=floor(q),f=fract(q);float k=hh(id);
    vec3 fc=k<.25?vec3(.28,.42,.15):k<.45?vec3(.72,.62,.33):k<.6?vec3(.47,.34,.22):k<.8?vec3(.42,.52,.22):vec3(.60,.57,.36);
    fc*=.92+.12*sin((k<.5?f.x:f.y)*95.);
    float edge=step(.025,f.x)*step(.035,f.y);fc=mix(vec3(.55,.50,.38),fc,edge);
    c=mix(c,fc,smoothstep(.40,.52,n1.g)*smoothstep(520.,800.,coast));}
   /* forests */
   float fo=smoothstep(.52,.62,n1.b+(n2.b-.5)*.55)*smoothstep(60.,130.,w.y)*(1.-smoothstep(430.,560.,hn));
   c=mix(c,vec3(.14,.25,.12)*(.75+.6*n3.g),fo);
   /* rock and snow */
   vec3 rock=mix(vec3(.50,.43,.34),vec3(.34,.31,.29),n2.g)*(.82+.36*n3.r)*(.93+.1*sin(w.y*.07+n2.r*9.));
   c=mix(c,rock,max(smoothstep(.16,.34,slope+(n2.b-.5)*.16),smoothstep(420.,620.,hn)));
   c=mix(c,vec3(.93,.95,.98),smoothstep(640.,760.,hn)*(1.-smoothstep(.30,.52,slope)));
   /* beach and sea bed */
   c=mix(vec3(.86,.77,.56)*(.9+.2*n3.b),c,smoothstep(225.,330.,coast+(n2.r-.5)*80.));
   c=mix(c,vec3(.62,.56,.42),1.-smoothstep(132.,150.,coast));
   /* town streets */
   if(abs(w.z)<2650.&&coast>330.&&coast<1150.){vec2 f=abs(fract(w.xz/55.)-.5);float road=step(.43,max(f.x,f.y));
    float e=smoothstep(330.,400.,coast)*(1.-smoothstep(1050.,1150.,coast))*(1.-smoothstep(2450.,2650.,abs(w.z)));
    c=mix(c,mix(vec3(.58,.55,.48),vec3(.27,.27,.29),road),e*.9);}
   float e1=texture2D(nz,w.xz*.0062+vec2(.004,0.)).r-texture2D(nz,w.xz*.0062-vec2(.004,0.)).r;
   float e2=texture2D(nz,w.xz*.0062+vec2(0.,.004)).r-texture2D(nz,w.xz*.0062-vec2(0.,.004)).r;
   float rough=smoothstep(40.,300.,w.y);
   N=normalize(N+vec3(-e1,0.,-e2)*(.4+rough*2.6));
   c*=(.9+.2*n3.r);
   float dif=max(dot(N,s),0.);
   c*=vec3(.46,.53,.66)*(.75+.25*N.y)+vec3(1.12,.98,.78)*dif*.95;
   vec3 v=w-cameraPosition;float d=length(v);
   c=mix(c,skyCol(normalize(vec3(v.x,0.,v.z))),smoothstep(2200.,11000.,d)*.96);
   gl_FragColor=vec4(c,1.);}`});
 scene.add(new THREE.Mesh(g,m));}
/* ---------- sea ---------- */
{const m=new THREE.ShaderMaterial({uniforms:U,
 vertexShader:`varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
 fragmentShader:`varying vec3 w;${SKYFN}
 void main(){
  float coast=w.x+sin(w.z*.0011)*260.+sin(w.z*.0031)*90.;
  vec2 a=texture2D(nz,mat2(.80,.60,-.60,.80)*w.xz*.0046+vec2(t*.008,t*.005)).rg,b=texture2D(nz,mat2(.36,-.93,.93,.36)*w.xz*.0137+vec2(-t*.017,t*.012)).gb,c2=texture2D(nz,mat2(.91,-.41,.41,.91)*w.xz*.0011-vec2(t*.002,0.)).br;
  vec3 v=w-cameraPosition;float d=length(v);v/=d;
  float fade=1./(1.+d*.00035);
  vec3 N=normalize(vec3((a.x-.5)*.42+(b.x-.5)*.32+(c2.x-.5)*.2,1./(fade+.12),(a.y-.5)*.42+(b.y-.5)*.32+(c2.y-.5)*.2));
  vec3 r=reflect(v,N);r.y=abs(r.y);
  float fr=.03+.97*pow(1.-max(dot(-v,N),0.),5.);
  vec3 deep=mix(vec3(.012,.13,.24),vec3(.02,.20,.31),c2.y);
  deep=mix(deep,vec3(.07,.52,.55),smoothstep(-260.,110.,coast));
  deep=mix(deep,vec3(.52,.68,.58),smoothstep(60.,142.,coast));
  vec3 col=mix(deep,skyCol(r),clamp(fr,0.,.85));
  float sg=max(dot(r,s),0.);col+=vec3(1.,.86,.6)*(pow(sg,260.)*1.6+pow(sg,30.)*.12);
  float surf=sin((coast+b.x*26.)*.17-t*1.6)*.5+.5;
  float foam=smoothstep(95.,138.,coast)*smoothstep(.55,.95,surf*.6+b.y*.7)+smoothstep(130.,140.,coast)*.8;
  col=mix(col,vec3(.95,.97,.98),clamp(foam,0.,1.));
  col+=smoothstep(.80,.93,a.x*.6+b.y*.5)*.10*fade;
  col=mix(col,skyCol(normalize(vec3(v.x,0.,v.z))),smoothstep(2600.,12000.,d));
  gl_FragColor=vec4(col,1.);}`});
 const w=new THREE.Mesh(new THREE.PlaneGeometry(40000,40000),m);w.rotation.x=-Math.PI/2;scene.add(w);}

/* ---------- town, forest, airfield, ships ---------- */
{const facade=(glass)=>canvasTex(128,256,(q,w,h)=>{q.fillStyle=glass?'#5d7f99':'#ddd6c8';q.fillRect(0,0,w,h);
  if(glass){const g=q.createLinearGradient(0,0,w,h);g.addColorStop(0,'rgba(200,230,255,.55)');g.addColorStop(.5,'rgba(20,40,60,.25)');g.addColorStop(1,'rgba(180,215,240,.45)');q.fillStyle=g;q.fillRect(0,0,w,h);
   q.fillStyle='rgba(225,235,240,.8)';for(let y=0;y<h;y+=12)q.fillRect(0,y,w,2);for(let x=0;x<w;x+=16)q.fillRect(x,0,1,h);}
  else{for(let y=10;y<h-8;y+=22){q.fillStyle='rgba(90,80,70,.35)';q.fillRect(0,y+13,w,3);for(let x=8;x<w-8;x+=20){q.fillStyle=rnd()<.12?'#ffe6a0':rnd()<.5?'#33475a':'#46607a';q.fillRect(x,y,11,13);q.fillStyle='rgba(255,255,255,.25)';q.fillRect(x,y,11,3);}}}});
 const g=new THREE.BoxGeometry(1,1,1);g.translate(0,.5,0);
 const roof=canvasTex(64,64,q=>{q.fillStyle='#a49d91';q.fillRect(0,0,64,64);q.strokeStyle='#d8d2c6';q.lineWidth=5;q.strokeRect(2,2,60,60);for(let i=0;i<9;i++){q.fillStyle=rnd()<.5?'#6d6a64':'#e6e4de';q.fillRect(rnd(8,48),rnd(8,48),rnd(4,12),rnd(4,10));}});
 const rm=new THREE.MeshLambertMaterial({map:roof});
 const mats=[0,1].map(t=>{const s=new THREE.MeshLambertMaterial({map:facade(t)});return[s,s,rm,rm,s,s];});
 const red=new THREE.MeshLambertMaterial({color:0xb4553a});
 const ims=[new THREE.InstancedMesh(g,mats[0],1500),new THREE.InstancedMesh(g,mats[1],160)];
 const rg=new THREE.ConeGeometry(.72,1,4);rg.rotateY(Math.PI/4);rg.translate(0,.5,0);const roofs=new THREE.InstancedMesh(rg,red,700);
 const o=new THREE.Object3D(),c=new THREE.Color(),n=[0,0];let nr=0;const used=new Set();
 for(let i=0;i<9000;i++){const z=rnd(-2600,2600),x=-shore(z)+rnd(350,1120);
  const h=height(x,z);if(h<8||h>60)continue;
  const gx=Math.floor(x/55)*55,gz=Math.floor(z/55)*55,cx=gx+(rnd()<.5?14:41),cz=gz+(rnd()<.5?14:41),key=cx+','+cz;if(used.has(key))continue;used.add(key);
  const down=Math.abs(z)<800&&x+shore(z)<720,tall=down&&rnd()<.4?1:0,house=!down&&rnd()<.55;
  if(n[tall]>=(tall?160:1500))continue;
  const sx=rnd(14,21),sz=rnd(14,21),sy=tall?rnd(80,230):house?rnd(7,13):rnd(16,down?60:38);
  o.position.set(cx,h-3,cz);o.scale.set(sx,sy,sz);o.updateMatrix();ims[tall].setMatrixAt(n[tall],o.matrix);
  {const k=Math.floor(cx/55)+','+Math.floor(cz/55);if(!BUILDINGS.has(k))BUILDINGS.set(k,[]);BUILDINGS.get(k).push([cx,cz,sx,sz,h-3+sy]);}
  tall?c.setHSL(rnd()<.7?rnd(.5,.62):rnd(.06,.12),rnd(.08,.3),rnd(.42,.85)):c.setHSL(rnd(.04,.13),rnd(.08,.35),rnd(.62,.92));c.convertSRGBToLinear();ims[tall].setColorAt(n[tall],c);n[tall]++;
  if(house&&nr<700){o.position.y=h-3+sy;o.scale.set(sx,rnd(4,7),sz);o.updateMatrix();roofs.setMatrixAt(nr++,o.matrix);}}
 ims.forEach((m,i)=>{m.count=n[i];scene.add(m);});roofs.count=nr;scene.add(roofs);
 /* trees */
 const tg=new THREE.IcosahedronGeometry(.9,0);{const p=tg.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.75+hash(Math.round(x*9)+Math.round(y*5),Math.round(z*9))*.5;p.setXYZ(i,x*k,(y*k+.85)*.55,z*k);const sh=.45+.75*clamp((y+.9)/1.8,0,1);col.set([sh,sh,sh],i*3);}
  tg.setAttribute('color',new THREE.BufferAttribute(col,3));tg.computeVertexNormals();}const trees=new THREE.InstancedMesh(tg,new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true}),9000);let nt=0;
 for(let i=0;i<1700&&nt<9000;i++){const z=rnd(-4500,4500),x=-shore(z)+rnd(360,2100);if(noise(x*.0016+11,z*.0016)<.5)continue;
  for(let k=0;k<12&&nt<9000;k++){const px=x+rnd(-60,60),pz=z+rnd(-60,60),h=height(px,pz),co=px+shore(pz);
   if(h<9||h>430||(Math.abs(pz)<2700&&co>320&&co<1180)||(Math.abs(px-RUNWAY.x)<200&&Math.abs(pz-RUNWAY.z)<700))continue;
   o.position.set(px,h-1,pz);const r=rnd(4,8);o.scale.set(r,r*rnd(1.5,2.3),r);o.rotation.y=rnd(7);o.updateMatrix();trees.setMatrixAt(nt,o.matrix);
   c.setHSL(rnd(.24,.33),rnd(.3,.5),rnd(.16,.3));c.convertSRGBToLinear();trees.setColorAt(nt++,c);}}
 trees.count=nt;scene.add(trees);
 /* airfield */
 const rt=canvasTex(128,1024,(q,w,h)=>{q.fillStyle='#4a4d52';q.fillRect(0,0,w,h);for(let i=0;i<2500;i++){q.fillStyle=`rgba(0,0,0,${rnd(.2)})`;q.fillRect(rnd(w),rnd(h),3,3);}
  q.fillStyle='#eee';q.fillRect(6,0,4,h);q.fillRect(w-10,0,4,h);for(let y=110;y<h-110;y+=56)q.fillRect(w/2-3,y,6,30);for(let x=20;x<w-20;x+=16){q.fillRect(x,24,8,60);q.fillRect(x,h-84,8,60);}});
 const flat=(map,w,l,x,z,y)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),new THREE.MeshLambertMaterial({map,color:map?0xffffff:0x8a8c8e,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);};
 flat(rt,RUNWAY.w,RUNWAY.l,RUNWAY.x,RUNWAY.z,15);flat(null,90,420,RUNWAY.x+120,RUNWAY.z,14.8);
 const hg=new THREE.CylinderGeometry(22,22,48,14,1,false,0,Math.PI);hg.rotateZ(Math.PI/2);
 const hm=new THREE.MeshLambertMaterial({color:0x9aa3a8,side:THREE.DoubleSide});
 for(let i=0;i<5;i++){const m=new THREE.Mesh(hg,hm);m.position.set(RUNWAY.x+150,14,RUNWAY.z-180+i*90);scene.add(m);}
 const tw=new THREE.Mesh(new THREE.CylinderGeometry(5,7,48,10),new THREE.MeshLambertMaterial({color:0xd8d5cc}));tw.position.set(RUNWAY.x+150,38,RUNWAY.z+320);scene.add(tw);
 const top=new THREE.Mesh(new THREE.CylinderGeometry(11,8,11,10),new THREE.MeshLambertMaterial({color:0x2f4658}));top.position.set(RUNWAY.x+150,66,RUNWAY.z+320);scene.add(top);
 /* ships with wakes */
 const hull=new THREE.MeshLambertMaterial({color:0x6d747a}),wht=new THREE.MeshLambertMaterial({color:0xe8e8e4});
 const wake=canvasTex(64,256,(q,w,h)=>{for(let y=0;y<h;y++){const s=8+y/h*24;q.fillStyle=`rgba(255,255,255,${.75*(1-y/h)})`;for(let k=0;k<14;k++)q.fillRect(w/2+rnd(-s,s),y,rnd(1,4),2);}});
 const wm=new THREE.MeshBasicMaterial({map:wake,transparent:true,depthWrite:false});
 for(const [x,z,a] of[[-900,-900,.3],[-1700,700,-2.6],[-700,2100,1.2],[-2600,-2200,.1]]){const s=new THREE.Group();
  const b=new THREE.Mesh(new THREE.BoxGeometry(16,8,90),hull);b.position.y=3;s.add(b);const bow=new THREE.Mesh(new THREE.CylinderGeometry(8,8,8,3),hull);bow.position.set(0,3,48);bow.scale.z=1.6;s.add(bow);
  const d=new THREE.Mesh(new THREE.BoxGeometry(12,12,22),wht);d.position.set(0,13,-18);s.add(d);
  const wk=new THREE.Mesh(new THREE.PlaneGeometry(70,340),wm);wk.rotation.x=-Math.PI/2;wk.position.set(0,.8,-215);s.add(wk);
  s.position.set(x-shore(z),0,z);s.rotation.y=a;scene.add(s);}
}
/* ---------- cumulus ---------- */
const puffs=[0,1,2].map(()=>canvasTex(256,256,q=>{for(let i=0;i<150;i++){const a=rnd(7),d=Math.sqrt(rnd()),x=128+Math.cos(a)*d*86,y=142+Math.sin(a)*d*46,r=rnd(12,34);
  const l=clamp(1-(y-90)/130,0,1),col=`${190+65*l|0},${200+55*l|0},${215+40*l|0}`;
  const g=q.createRadialGradient(x,y-r*.2,0,x,y,r);g.addColorStop(0,`rgba(${col},.55)`);g.addColorStop(.7,`rgba(${col},.22)`);g.addColorStop(1,`rgba(${col},0)`);q.fillStyle=g;q.fillRect(0,0,256,256);}}));
const puff=puffs[0];
{const ms=puffs.map(map=>new THREE.SpriteMaterial({map,depthWrite:false,opacity:.93}));
 for(let i=0;i<46;i++){const cx=rnd(-7000,7000),cz=rnd(-7000,7000),cy=rnd(950,1650);for(let j=0;j<6;j++){const s=new THREE.Sprite(ms[(i+j)%3]);const k=rnd(220,460);s.scale.set(k,k*.68,1);s.position.set(cx+rnd(-330,330),cy+rnd(-20,50)+(j<2?50:0),cz+rnd(-260,260));scene.add(s);}}}

/* ---------- aircraft ---------- */
const PLANES=[
 {key:'f16',name:'F-16 נץ',grp:'us',desc:'זריז ורב־משימתי',hp:100,turn:1.35,spd:180,msl:6,agm:4,bombs:6,noz:[[0,0,-4.6]],nr:0.5},
 {key:'f15',name:'F-15 בז',grp:'us',desc:'חזק ומהיר',hp:135,turn:1.15,spd:198,msl:8,agm:4,bombs:7,noz:[[0.7,0.07,-7.45],[-0.7,0.07,-7.45]],nr:0.58},
 {key:'f22',name:'F-22 ראפטור',grp:'us',desc:'חמקן · הטוב באוויר',hp:130,turn:1.45,spd:210,msl:8,agm:4,bombs:4,noz:[[0.67,-1.07,-6.6],[-0.67,-1.07,-6.6]],nr:0.55},
 {key:'f35',name:'F-35 אדיר',grp:'us',desc:'חמקן · חזק נגד קרקע',hp:125,turn:1.25,spd:192,msl:6,agm:8,bombs:6,noz:[[0,-0.75,-6.2]],nr:0.68},
 {key:'f14',name:'F-14 טומקט',grp:'us',desc:'כבד · הרבה טילים',hp:150,turn:1.02,spd:188,msl:9,agm:4,bombs:6,noz:[[1.48,-1.25,-7.6],[-1.48,-1.25,-7.6]],nr:0.55},
 {key:'a10',name:'A-10 וורטהוג',grp:'us',desc:'טנק מעופף לתקיפה',hp:230,turn:1.1,spd:148,msl:3,agm:10,bombs:18,noz:[[1.47,0.17,-4.8],[-1.47,0.17,-4.8]],nr:0.45,noab:1},
 {key:'f117',name:'F-117 נייטהוק',grp:'us',desc:'חמקן תקיפה',hp:110,turn:0.95,spd:168,msl:3,agm:6,bombs:12,noz:[[1.2,0,-7.1],[-1.2,0,-7.1]],nr:0.3,noab:1},
 {key:'yf23',name:'YF-23',grp:'us',desc:'אב־טיפוס חמקן ומהיר',hp:115,turn:1.3,spd:212,msl:6,agm:3,bombs:4,noz:[[1.25,-0.1,-6.7],[-1.25,-0.1,-6.7]],nr:0.45},
 {key:'ef2000',name:'יורופייטר טייפון',grp:'eu',desc:'זריז מאוד',hp:115,turn:1.5,spd:200,msl:7,agm:4,bombs:6,noz:[[0.53,-1.25,-6.8],[-0.53,-1.25,-6.8]],nr:0.45},
 {key:'m2000',name:'מיראז׳ 2000',grp:'eu',desc:'כנף דלתא צרפתי',hp:95,turn:1.45,spd:185,msl:6,agm:3,bombs:6,noz:[[0,-1.1,-6.7]],nr:0.55},
 {key:'tornado',name:'טורנדו',grp:'eu',desc:'מפציץ קרב',hp:125,turn:1.05,spd:180,msl:4,agm:6,bombs:14,noz:[[0.53,-1.35,-6.1],[-0.53,-1.35,-6.1]],nr:0.45},
 {key:'jaguar',name:'יגואר',grp:'eu',desc:'תקיפה בגובה נמוך',hp:105,turn:1.15,spd:162,msl:3,agm:5,bombs:12,noz:[[0.5,-1.15,-5.5],[-0.5,-1.15,-5.5]],nr:0.38},
 {key:'viggen',name:'Viggen',grp:'eu',desc:'שוודי · פניות חדות',hp:90,turn:1.55,spd:176,msl:5,agm:4,bombs:6,noz:[[0,0,-5.9]],nr:0.55},
 {key:'su27',name:'סוחוי Su-27',grp:'ru',desc:'קרב אוויר קלאסי',hp:135,turn:1.3,spd:195,msl:8,agm:3,bombs:6,noz:[[1.25,-1.4,-8.7],[-1.25,-1.4,-8.7]],nr:0.62},
 {key:'su33',name:'סוחוי Su-33',grp:'ru',desc:'גרסת נושאת מטוסים',hp:140,turn:1.35,spd:188,msl:8,agm:3,bombs:6,noz:[[1.15,-1.5,-8.7],[-1.15,-1.5,-8.7]],nr:0.6},
 {key:'su35',name:'סוחוי Su-35',grp:'ru',desc:'סוחוי משודרג',hp:145,turn:1.45,spd:202,msl:9,agm:4,bombs:6,noz:[[1.25,-1.45,-8.7],[-1.25,-1.45,-8.7]],nr:0.62},
 {key:'su47',name:'סוחוי Su-47',grp:'ru',desc:'כנפיים הפוכות · תמרון',hp:120,turn:1.65,spd:198,msl:6,agm:3,bombs:4,noz:[[0.75,-0.8,-10.4],[-0.75,-0.8,-10.4]],nr:0.55},
 {key:'su57',name:'סוחוי Su-57',grp:'ru',desc:'חמקן רוסי',hp:135,turn:1.45,spd:208,msl:8,agm:4,bombs:6,noz:[[1.45,-0.75,-7.8],[-1.45,-0.75,-7.8]],nr:0.55},
 {key:'su25',name:'סוחוי Su-25',grp:'ru',desc:'תקיפה משוריין',hp:200,turn:1.1,spd:150,msl:3,agm:8,bombs:16,noz:[[0.85,-1.25,-5],[-0.85,-1.25,-5]],nr:0.38,noab:1},
 {key:'mig29',name:'מיג-29',grp:'ru',desc:'קל וקטלני',hp:110,turn:1.45,spd:188,msl:6,agm:3,bombs:6,noz:[[1,-1.25,-6.3],[-1,-1.25,-6.3]],nr:0.48},
 {key:'mig21',name:'מיג-21',grp:'ru',desc:'ותיק ומהיר',hp:75,turn:1.2,spd:180,msl:4,agm:2,bombs:4,noz:[[0,-0.75,-6.7]],nr:0.45},
 {key:'mig15',name:'מיג-15',grp:'ru',desc:'קלאסי · תותחים בלבד כמעט',hp:70,turn:1.4,spd:150,msl:2,agm:0,bombs:4,noz:[[0,-0.9,-3]],nr:0.35},
];
const PI_=Object.fromEntries(PLANES.map((p,i)=>[p.key,i]));
const radial=(stops,size=128)=>canvasTex(size,size,q=>{const h=size/2,g=q.createRadialGradient(h,h,0,h,h,h);for(const [p,c] of stops)g.addColorStop(p,c);q.fillStyle=g;q.fillRect(0,0,size,size);});
const glowTex=radial([[0,'rgba(255,255,255,1)'],[.25,'rgba(255,220,150,.9)'],[.55,'rgba(255,120,30,.35)'],[1,'rgba(255,60,0,0)']]);
const blueTex=radial([[0,'rgba(255,255,255,1)'],[.3,'rgba(170,200,255,.8)'],[1,'rgba(80,120,255,0)']]);
const flameGeo=(r,len)=>{const g=new THREE.ConeGeometry(r,len,16,4,true);g.rotateX(-Math.PI/2);g.translate(0,0,-len/2);
 const p=g.attributes.position,col=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=Math.pow(clamp(1+p.getZ(i)/len,0,1),1.6);col.set([k,k,k],i*3);}g.setAttribute('color',new THREE.BufferAttribute(col,3));return g;};
const addMat=(color,opacity)=>new THREE.MeshBasicMaterial({color,opacity,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,vertexColors:true,fog:false});
const sprite=(map,s,opacity=1)=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map,blending:THREE.AdditiveBlending,depthWrite:false,opacity}));o.scale.set(s,s,1);return o;};
const white=new THREE.MeshStandardMaterial({color:0xdfe3e6,roughness:.45,metalness:.3,envMap:ENV,envMapIntensity:.4});
function makeJet(type,tint){
 const P=PLANES[type],g=new THREE.Group();g.add(modelBody(P.key,tint));
 const flames=[];
 for(const [x,y,z] of P.noz){
  const outer=new THREE.Mesh(flameGeo(P.nr*.95,6),addMat(0xff7a2a,.75)),inner=new THREE.Mesh(flameGeo(P.nr*.55,3.4),addMat(0x9fc4ff,.95));
  outer.position.set(x,y,z);inner.position.set(x,y,z);
  const s=sprite(glowTex,P.nr*3.6);s.position.set(x,y,z-.1);
  const diamonds=[1.2,2.3,3.3].map((d,i)=>{const q=sprite(blueTex,P.nr*(1.5-i*.3),.8);q.position.set(x,y,z-d);g.add(q);return q;});
  g.add(outer,inner,s);flames.push({outer,inner,s,diamonds,x,y,z});
 }
 g.userData.flames=flames;g.userData.nr=P.nr;{const [a,b,c]=MODELS[P.key].tip;g.userData.tips=[V(-a,b,c),V(a,b,c)];}g.userData.noab=P.noab;
 g.rotation.order='YXZ';return g;}
/* b: afterburner lit */
function flame(j,b){const nr=j.userData.nr;if(j.userData.noab)b=false;for(const f of j.userData.flames){const k=rnd(.88,1.12);
  f.outer.visible=f.inner.visible=f.s.visible=!j.userData.noab;f.outer.scale.set(1,1,(b?1.6:.42)*k);f.outer.material.opacity=b?.8:.28;f.inner.scale.set(1,1,(b?1.25:.5)*k);f.inner.material.opacity=b?.95:.55;
  f.s.scale.setScalar(nr*(b?3.8:1.7)*k);f.s.material.opacity=b?.9:.5;f.diamonds.forEach(d=>d.visible=b);}}

/* ---------- wingtip vapour ribbons ---------- */
class Trail{
 constructor(n=28){this.n=n;this.pts=[];const g=new THREE.BufferGeometry();this.pos=new Float32Array(n*6);this.col=new Float32Array(n*8);
  g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(this.col,4).setUsage(THREE.DynamicDrawUsage));
  const ix=[];for(let i=0;i<n-1;i++){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}g.setIndex(ix);
  this.m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide}));this.m.frustumCulled=false;scene.add(this.m);}
 push(p,a){this.pts.unshift({p,a});if(this.pts.length>this.n)this.pts.pop();
  const side=V(),dir=V(),view=V();
  for(let i=0;i<this.n;i++){const q=this.pts[Math.min(i,this.pts.length-1)],next=this.pts[Math.min(i+1,this.pts.length-1)];
   dir.copy(q.p).sub(next.p);view.copy(cam.position).sub(q.p);side.crossVectors(dir,view).normalize().multiplyScalar(.22+i*.05);
   this.pos.set([q.p.x+side.x,q.p.y+side.y,q.p.z+side.z,q.p.x-side.x,q.p.y-side.y,q.p.z-side.z],i*6);
   const al=i<this.pts.length?q.a*(1-i/this.n):0;this.col.set([1,1,1,al,1,1,1,al],i*8);}
  this.m.geometry.attributes.position.needsUpdate=this.m.geometry.attributes.color.needsUpdate=true;}
 free(){scene.remove(this.m);this.m.geometry.dispose();}
}

/* ---------- effects ---------- */
const blob=(cols)=>canvasTex(128,128,q=>{for(let i=0;i<38;i++){const a=rnd(7),d=Math.sqrt(rnd())*34,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,r=rnd(12,30),c=cols[i%cols.length];
  const g=q.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${c},.75)`);g.addColorStop(1,`rgba(${c},0)`);q.fillStyle=g;q.fillRect(0,0,128,128);}});
const fireTex=blob(['255,250,220','255,180,60','255,110,25','200,50,10']),smokeTex=blob(['255,255,255','200,200,200','150,150,150']);
const ringTex=canvasTex(256,256,q=>{const g=q.createRadialGradient(128,128,70,128,128,126);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.75,'rgba(255,230,190,.8)');g.addColorStop(1,'rgba(255,200,150,0)');q.fillStyle=g;q.fillRect(0,0,256,256);});
const TEX={fire:fireTex,glow:glowTex,ring:ringTex,smoke:smokeTex};
const parts=[],pool=[];
function spark(pos,o){let s=pool.pop();if(!s){if(parts.length>520)return;s=new THREE.Sprite(new THREE.SpriteMaterial({depthWrite:false}));}
 const m=s.material,kind=o.tex||(o.fire?'glow':'smoke');m.map=TEX[kind];m.blending=kind==='smoke'?THREE.NormalBlending:THREE.AdditiveBlending;m.color.setHex(o.c===undefined?0xffffff:o.c);m.opacity=o.a||1;m.rotation=rnd(7);
 s.position.copy(pos);s.scale.setScalar(o.s);s.userData={t:0,life:o.life,s0:o.s,g:o.g||0,a:o.a||1,v:o.v?o.v.clone():V(),fall:o.fall||0,trail:o.trail||0,tt:0};scene.add(s);parts.push(s);}
const rdir=()=>V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize();
function explode(pos,big){
 if(big){spark(pos,{tex:'glow',s:70,life:.2,a:.9});spark(pos,{tex:'ring',s:10,life:.4,g:170,a:.35});
  for(let i=0;i<18;i++)spark(pos,{tex:'fire',s:rnd(9,20),life:rnd(.35,1),g:18,v:rdir().multiplyScalar(rnd(6,34))});
  for(let i=0;i<16;i++)spark(pos,{s:rnd(10,20),life:rnd(1.6,3.2),g:11,a:.8,c:0x2a2826,v:rdir().multiplyScalar(rnd(4,22))});
  for(let i=0;i<9;i++)spark(pos,{tex:'fire',s:rnd(2,4),life:rnd(1,2),fall:45,trail:1,v:rdir().multiplyScalar(rnd(35,85))});}
 else{spark(pos,{tex:'glow',s:22,life:.14});for(let i=0;i<6;i++)spark(pos,{tex:'fire',s:rnd(4,8),life:rnd(.2,.5),g:10,v:rdir().multiplyScalar(rnd(4,18))});
  for(let i=0;i<8;i++)spark(pos,{tex:'glow',s:1.4,life:rnd(.2,.5),fall:30,v:rdir().multiplyScalar(rnd(30,70))});}}
function stepFx(dt){for(let i=parts.length-1;i>=0;i--){const s=parts[i],u=s.userData;u.t+=dt;const k=u.t/u.life;
  if(k>=1){scene.remove(s);parts.splice(i,1);pool.push(s);continue;}
  u.v.y-=u.fall*dt;s.position.addScaledVector(u.v,dt);u.v.multiplyScalar(1-dt*(u.fall?.4:1.2));s.scale.setScalar(u.s0+u.g*u.t);s.material.opacity=u.a*(k<.5?1:2*(1-k));
  if(u.trail){u.tt-=dt;if(u.tt<0){u.tt=.06;spark(s.position,{s:2.5,life:1.1,g:6,a:.55,c:0x3a3632});}}}}
