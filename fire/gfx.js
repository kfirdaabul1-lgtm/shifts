'use strict';
/* sky, terrain shading, forest, mountains, airbase and the C-130 tanker */
const SUN=new T.Vector3(-.5,.52,.4).normalize(),HAZE=new T.Color(0xc9b8a4),TIME={value:0};
rnd.outputEncoding=T.sRGBEncoding;rnd.toneMapping=T.ACESFilmicToneMapping;rnd.toneMappingExposure=1.02;
rnd.shadowMap.enabled=true;rnd.shadowMap.type=T.PCFSoftShadowMap;
const NOISE=(()=>{const S=256,c=document.createElement('canvas');c.width=c.height=S;const q=c.getContext('2d'),im=q.createImageData(S,S);
 const layer=()=>{const o=new Float32Array(S*S);let amp=.5;for(let cell=32;cell>=2;cell/=2){const n=S/cell,g=new Float32Array(n*n).map(Math.random);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const fx=x/cell,fy=y/cell,x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,u=tx*tx*(3-2*tx),v=ty*ty*(3-2*ty),a=x0%n,b=(x0+1)%n,r0=(y0%n)*n,r1=((y0+1)%n)*n,top=g[r0+a]+(g[r0+b]-g[r0+a])*u,bt=g[r1+a]+(g[r1+b]-g[r1+a])*u;o[y*S+x]+=(top+(bt-top)*v)*amp}amp*=.55}
  return o};
 [layer(),layer(),layer()].forEach((l,k)=>{for(let i=0;i<l.length;i++){im.data[i*4+k]=Math.max(0,Math.min(255,(l[i]-.5)*340+128));im.data[i*4+3]=255}});
 q.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t})();
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{s:{value:SUN},nz:{value:NOISE},t:TIME,haze:{value:HAZE}},
 vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 s,haze;uniform sampler2D nz;uniform float t;varying vec3 d;
 void main(){vec3 n=normalize(d);float h=max(n.y,0.),u=max(dot(n,s),0.);
  vec3 c=mix(haze,vec3(.47,.66,.86),smoothstep(0.,.17,h));c=mix(c,vec3(.14,.34,.67),smoothstep(.1,.7,h));
  c+=vec3(1.,.72,.42)*(pow(u,6.)*.2+pow(u,60.)*.25)+vec3(1.,.95,.82)*pow(u,900.)*2.5;
  if(n.y>0.){vec2 p=n.xz/(n.y+.14);float a=texture2D(nz,p*.16+vec2(t*.0015,0.)).r,b=texture2D(nz,p*vec2(.8,.45)+vec2(a*.3,t*.003)).g;
   float cl=smoothstep(.5,.84,a*.65+b*.42)*smoothstep(.02,.2,n.y);c=mix(c,vec3(1.,.97,.93)*(.82+.25*b),cl*.8);}
  gl_FragColor=vec4(c,1.);}`});
function skyInit(scene){
 scene.background=HAZE.clone().convertSRGBToLinear();scene.fog=new T.Fog(HAZE.clone(),170,560);
 const sky=new T.Mesh(new T.SphereGeometry(800,32,16),skyMat);sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky);
 scene.add(new T.HemisphereLight(0xcfe0ff,0x5c5034,.8));
 const sun=new T.DirectionalLight(0xffe3b8,1.45);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);const c=sun.shadow.camera;c.left=c.bottom=-42;c.right=c.top=42;c.near=1;c.far=260;sun.shadow.bias=-.0012;
 scene.add(sun);scene.add(sun.target);return{sky,sun};
}
let ENV=null;
function envMap(){if(!ENV){const p=new T.PMREMGenerator(rnd),s=new T.Scene(),em=skyMat.clone();em.fragmentShader=em.fragmentShader.replace(/\}\s*$/,'\n#include <encodings_fragment>\n}');s.add(new T.Mesh(new T.SphereGeometry(50,24,12),em));ENV=p.fromScene(s).texture;p.dispose()}return ENV}
/* ground: the game canvas, with soft edges, grain and moving water */
function groundMat(tex,warp=1){
 const m=new T.MeshLambertMaterial({map:tex});
 m.onBeforeCompile=sh=>{sh.uniforms.nz={value:NOISE};sh.uniforms.wk={value:warp};sh.uniforms.tt=TIME;sh.uniforms.sd={value:SUN};
  sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;');
  sh.fragmentShader='varying vec3 wp;uniform sampler2D nz;uniform float tt,wk;uniform vec3 sd;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   vec3 n1=texture2D(nz,wp.xz*.019).rgb,n2=texture2D(nz,wp.xz*.093).rgb,n0=texture2D(nz,wp.xz*.0045).rgb;
   vec2 wu=vUv+(vec2(n1.r,n1.g)-.5)*.016*wk+(vec2(n2.r,n2.g)-.5)*.004*wk;
   vec3 gc=texture2D(map,wu).rgb;
   float wat=smoothstep(.06,.14,gc.b-gc.r);
   vec3 land=gc*(.68+.5*n2.b+.22*(n1.b-.5));land=mix(land,land*vec3(1.35,1.14,.7),smoothstep(.5,.8,n0.r)*.6*wk);
   vec2 a=texture2D(nz,wp.xz*.045+vec2(tt*.02,tt*.013)).rg,b=texture2D(nz,wp.xz*.11-vec2(tt*.03,-tt*.02)).gb;
   vec3 wn=normalize(vec3((a.x-.5)*.35+(b.x-.5)*.25,1.4,(a.y-.5)*.35+(b.y-.5)*.25)),v=normalize(wp-cameraPosition),r=reflect(v,wn);
   vec3 water=mix(vec3(.04,.23,.34),vec3(.45,.62,.80),clamp(.06+pow(1.-max(dot(-v,wn),0.),4.),0.,.8))+vec3(1.,.85,.6)*pow(max(dot(r,sd),0.),60.)*1.4;
   float shore=wat*(1.-wat)*4.;water=mix(water,vec3(.75,.72,.6),shore*.7);
   diffuseColor.rgb*=mapTexelToLinear(vec4(mix(land,water,wat),1.)).rgb;`);
 };return m;
}
/* merged, vertex-shaded geometry */
function merge(list){const P=[],N=[],C=[];for(const[g,color,dy,lo]of list){const h=g.index?g.toNonIndexed():g,p=h.attributes.position,n=h.attributes.normal,c=new T.Color(color).convertSRGBToLinear();h.computeBoundingBox();const y0=h.boundingBox.min.y,y1=h.boundingBox.max.y;
  for(let i=0;i<p.count;i++){const k=lo+(1-lo)*(p.getY(i)-y0)/(y1-y0||1);P.push(p.getX(i),p.getY(i)+dy,p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.r*k,c.g*k,c.b*k)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g}
function rough(g,k){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=Math.sin(x*91.7+y*47.3+z*73.1)*43758.5,j=1+(s-Math.floor(s)-.5)*k;p.setXYZ(i,x*j,y,z*j)}g.computeVertexNormals();return g}
const pineGeo=()=>merge([[new T.CylinderGeometry(.13,.18,.8,5),0x6a5238,.4,.7],[rough(new T.ConeGeometry(1.15,1.5,9,1,true),.5),0xffffff,1.35,.35],[rough(new T.ConeGeometry(.9,1.35,8,1,true),.5),0xffffff,2.05,.4],[rough(new T.ConeGeometry(.6,1.2,7,1,true),.45),0xffffff,2.75,.5]]);
const oakGeo=()=>merge([[new T.CylinderGeometry(.14,.2,1,5),0x6a5238,.5,.7],[rough(new T.IcosahedronGeometry(1.15,1),.45),0xffffff,1.8,.3]]);
const treeMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
function mountains(scene){
 const A=260,K=16,P=[],C=[],I_=[],c=new T.Color(),V=new Float32Array(64*64).map(Math.random);
 const vn=(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),tx=x-x0,ty=y-y0,u=tx*tx*(3-2*tx),v=ty*ty*(3-2*ty),g=(a,b)=>V[((b&63)<<6)|(a&63)],t=g(x0,y0)+(g(x0+1,y0)-g(x0,y0))*u,d=g(x0,y0+1)+(g(x0+1,y0+1)-g(x0,y0+1))*u;return t+(d-t)*v};
 const ridge=(x,z)=>{let s=0,a=.55,w=1;for(let i=0;i<5;i++){let n=1-Math.abs(vn(x,z)*2-1);n*=n*w;w=Math.min(1,n*1.7);s+=n*a;x*=2.1;z*=2.1;a*=.5}return s};
 for(let j=0;j<=K;j++)for(let i=0;i<=A;i++){const a=i/A*Math.PI*2,k=j/K,r=HW*1.22+k*250,x=Math.cos(a)*r,z=Math.sin(a)*r,n=ridge(x*.016+31,z*.016+31),rise=Math.min(1,k*2.4),h=rise*(5+Math.pow(n,1.5)*92)*(1-Math.max(0,k-.8)*3);
  P.push(x,h-.8,z);const v=vn(x*.11,z*.11),rock=Math.max(0,Math.min(1,(h-30+(v-.5)*22)/16));
  c.setRGB(.19+v*.1,.27+v*.08,.14).lerp(new T.Color(.47+v*.1,.42+v*.08,.36+v*.06),rock);if(h>62+v*10)c.setRGB(.86,.87,.9);c.convertSRGBToLinear();C.push(c.r,c.g,c.b)}
 for(let j=0;j<K;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;I_.push(a,a+1,b,a+1,b+1,b)}
 const g=new T.BufferGeometry();g.setIndex(I_);g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeVertexNormals();
 scene.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
}
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=rnd.capabilities.getMaxAnisotropy();return t}
const WALL=()=>canvas(64,32,(q)=>{q.fillStyle='#fff';q.fillRect(0,0,64,32);for(const x of[8,28,48]){q.fillStyle='#34475a';q.fillRect(x,9,9,11);q.fillStyle='#8fb3cc';q.fillRect(x+1,10,3,9)}q.fillStyle='#8d8376';q.fillRect(0,29,64,3)});
function houses(scene,list){
 const wall=WALL(),body=new T.BoxGeometry(2.8,1.6,2.3),roof=new T.CylinderGeometry(1.5,1.5,3.1,3,1).rotateZ(Math.PI/2).rotateX(-Math.PI/2).scale(1,.75,1),hm={};
 for(const h of list){const g=new T.Group(),w=new T.Mesh(body,new T.MeshLambertMaterial({map:wall,color:[0xfff1d8,0xe8c9a4,0xd6e2ea,0xf2f2ee][h.i%4]}));w.position.y=.8;
  const r=new T.Mesh(roof,new T.MeshLambertMaterial({color:[0xb4503a,0x5b6674,0x8e5a3a][h.i%3]}));r.position.y=2.15;const ch=new T.Mesh(new T.BoxGeometry(.3,.7,.3),mat(0x7a4b3c));ch.position.set(.8,2.7,.3);
  g.add(w,r,ch);g.children.forEach(o=>{o.castShadow=o.receiveShadow=true});g.position.set(h.x,0,h.z);g.rotation.y=(h.i*7%5-2)*.12;scene.add(g);hm[h.i]=g}
 return hm;
}
function airbase(scene,x0,z0,len){
 const zc=z0+10,rw=canvas(2048,160,(q,w,h)=>{q.fillStyle='#43454a';q.fillRect(0,0,w,h);for(let i=0;i<9000;i++){q.fillStyle=`rgba(${i%2?255:0},${i%2?255:0},${i%2?255:0},.07)`;q.fillRect(Math.random()*w,Math.random()*h,3,3)}
   for(let i=0;i<60;i++){q.fillStyle='rgba(10,10,10,.25)';q.fillRect(150+Math.random()*420,h/2+(Math.random()<.5?-26:18)+Math.random()*8,90+Math.random()*120,4)}
   q.fillStyle='#e8e8e2';q.fillRect(0,6,w,4);q.fillRect(0,h-10,w,4);for(let x=250;x<w-200;x+=80)q.fillRect(x,h/2-3,44,6);for(let y=20;y<h-20;y+=18){q.fillRect(16,y,62,8);q.fillRect(w-78,y,62,8)}
   q.save();q.translate(150,h/2);q.rotate(Math.PI/2);q.font='bold 56px Arial';q.textAlign='center';q.fillText('09',0,0);q.restore()});
 const flat=(w,d,m,x,z,y)=>{const o=new T.Mesh(new T.PlaneGeometry(w,d),m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.receiveShadow=true;scene.add(o);return o};
 flat(len,13,new T.MeshLambertMaterial({map:rw}),x0+len/2,zc,.08);
 flat(46,9,new T.MeshLambertMaterial({color:0x6e706f}),x0+26,z0+-.5,.05);
 const conc=mat(0xb8bcc0),hang=new T.Mesh(new T.CylinderGeometry(6,6,11,20,1,false,-Math.PI/2,Math.PI),new T.MeshLambertMaterial({color:0x93a2ab,side:T.DoubleSide}));
 for(const dx of[10,24]){const h=hang.clone();h.rotation.x=-Math.PI/2;h.position.set(x0+dx,0,z0-9);h.castShadow=true;scene.add(h);const door=new T.Mesh(new T.PlaneGeometry(8,4),mat(0x2e353b));door.position.set(x0+dx,2,z0-3.4);scene.add(door)}
 const cast=o=>{o.castShadow=true;return o};
 cast(cyl(scene,1,1.3,9,0xd8d5cc,x0+40,4.5,z0-6));cast(cyl(scene,2,1.5,2.2,0x2c4558,x0+40,10,z0-6,10));cyl(scene,2.2,2.2,.3,0xc7492f,x0+40,11.3,z0-6,10);
 for(let k=0;k<3;k++)cast(cyl(scene,1.6,1.6,4,0xe2e6e8,x0+47+k*4,2,z0-6,14));
 const tr=mTruck();tr.position.set(x0+33,0,z0-1);tr.scale.setScalar(1.2);tr.traverse(o=>{o.castShadow=true});scene.add(tr);
 const lamp=new T.InstancedMesh(new T.SphereGeometry(.18,6,4),new T.MeshBasicMaterial({color:0xfff2b0}),2*Math.floor(len/8)),o=new T.Object3D();let n=0;
 for(let x=4;x<len;x+=8)for(const s of[-6.8,6.8]){if(n>=lamp.count)break;o.position.set(x0+x,.25,zc+s);o.updateMatrix();lamp.setMatrixAt(n++,o.matrix)}lamp.count=n;scene.add(lamp);
 cyl(scene,.1,.1,4,0xdddddd,x0+4,2,zc+10);const sock=new T.Mesh(new T.ConeGeometry(.6,2.6,10,1,true),new T.MeshLambertMaterial({color:0xf0682a,side:T.DoubleSide}));sock.rotation.z=Math.PI/2;sock.position.set(x0+5.4,3.8,zc+10);scene.add(sock);
}
/* ---------- C-130 tanker (FlightGear model, see models/CREDITS.txt) ---------- */
let HERC=null;
async function loadHerc(){
 const tex=await new Promise((ok,no)=>new T.TextureLoader().load('models/c130.jpg',ok,undefined,no));
 tex.encoding=T.sRGBEncoding;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=rnd.capabilities.getMaxAnisotropy();
 const one=async key=>{const res=await fetch('models/'+key+'.bin');if(!res.ok)throw new Error(key);const buf=await res.arrayBuffer(),hl=new DataView(buf).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),base=4+hl;
  meta.meshes=meta.parts.map(p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Int16Array(buf,base+p.P,p.n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,base+p.N,p.n*3),3,true));
   if(p.U>=0)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(buf,base+p.U,p.n*2),2));g.setIndex(new T.BufferAttribute(p.big?new Uint32Array(buf,base+p.I,p.i):new Uint16Array(buf,base+p.I,p.i),1));g.computeBoundingSphere();
   const o={envMap:envMap(),envMapIntensity:.45,roughness:.5,metalness:.15,side:T.DoubleSide};if(p.tex)o.map=tex;else if(p.col[0]>.9){o.color=new T.Color(0xbbbbbb)}else o.color=new T.Color(p.col[0],p.col[1],p.col[2]);
   if(p.kind==='glass'||(!p.tex&&p.n<400)){delete o.map;o.color=new T.Color(0x121a22);o.metalness=.9;o.roughness=.12;o.envMapIntensity=1.1}
   return[g,new T.MeshStandardMaterial(o)]});return meta};
 const[a,b]=await Promise.all([one('c130'),one('c130g')]);HERC={a,b};
}
const DISC=()=>canvas(128,128,q=>{const g=q.createRadialGradient(64,64,8,64,64,63);g.addColorStop(0,'rgba(60,60,60,.45)');g.addColorStop(.8,'rgba(120,120,120,.18)');g.addColorStop(.9,'rgba(255,200,60,.3)');g.addColorStop(1,'rgba(120,120,120,0)');q.fillStyle=g;q.fillRect(0,0,128,128)});
function mHerc(){
 const g=new T.Group(),body=new T.Group(),K=.29,ctr=HERC.a.ctr;g.userData={props:[],blink:[]};
 const add=meta=>{const h=new T.Group();for(const[geo,m]of meta.meshes){const o=new T.Mesh(geo,m);o.scale.setScalar(meta.scale);o.castShadow=true;h.add(o)}h.position.set(meta.ctr[0]-ctr[0],meta.ctr[1]-ctr[1],meta.ctr[2]-ctr[2]);body.add(h);return h};
 add(HERC.a);g.userData.gear=add(HERC.b);
 const dm_=new T.MeshBasicMaterial({map:DISC(),transparent:true,depthWrite:false,side:T.DoubleSide}),bm=mat(0x1c1c1c);
 for(const x of[-9.821,-4.926,4.926,9.821]){const pr=new T.Group(),sp=new T.Group();pr.position.set(x-ctr[0],-1.429-ctr[1],5.45-ctr[2]);
  const d=new T.Mesh(new T.CircleGeometry(2.1,28),dm_);sp.add(d);for(let k=0;k<4;k++){const bl=new T.Mesh(new T.BoxGeometry(.24,1.9,.05),bm);bl.position.y=1.05;const a=new T.Group();a.rotation.z=k*Math.PI/2;a.add(bl);sp.add(a)}
  const hub=new T.Mesh(new T.ConeGeometry(.38,1,12),mat(0xc8321e));hub.rotation.x=Math.PI/2;hub.position.z=.3;pr.add(sp,hub);body.add(pr);g.userData.props.push(sp)}
 for(const[x,c]of[[20,0xff2a2a],[-20,0x2aff55]]){const l=new T.Mesh(new T.SphereGeometry(.3,8,6),new T.MeshBasicMaterial({color:c}));l.position.set(x-ctr[0],.9-ctr[1],0);body.add(l);g.userData.blink.push(l)}
 body.rotation.y=Math.PI/2;body.scale.setScalar(K);g.add(body);
 /* height of the fuselage centre above the runway with the wheels down */
 g.userData.sit=(ctr[1]-(HERC.b.ctr[1]-HERC.b.ext[1]))*K;return g;
}
