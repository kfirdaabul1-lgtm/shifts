'use strict';
/* weapons, smoke ribbons, debris, falling wrecks, shadows, collisions */
const WPN={
 rad:{name:'טיל מכ״ם',short:'מכ״ם',range:3600,cone:.6,lockT:1.5,speed:640,turn:1.9,dmg:90},
 ir:{name:'טיל חום',short:'חום',range:1500,cone:.45,lockT:.7,speed:520,turn:3.1,dmg:78},
 agm:{name:'טיל קרקע',short:'קרקע',range:2600,cone:.55,lockT:1.1,speed:420,turn:2.3,dmg:260},
 bomb:{name:'פצצה',short:'פצצות'},
};
const WKEYS=['rad','ir','agm','bomb'];
const NO_RADAR={f117:1,mig15:1,a10:1,su25:1,jaguar:1};
const STEALTH={f22:1,f35:1,f117:1,yf23:1,su57:1};
const stations=P=>P.msl+P.agm+Math.round(P.bombs/2)+2;
const canCarry=(P,w)=>!(w==='rad'&&NO_RADAR[P.key]);
const used=L=>L.rad+L.ir+L.agm+Math.ceil(L.bomb/2);
function preset(P,kind){const n=stations(P),L={rad:0,ir:0,agm:0,bomb:0};
 if(kind==='air'){L.rad=NO_RADAR[P.key]?0:Math.round(n*.55);L.ir=n-L.rad;}
 else if(kind==='gnd'){L.ir=2;L.agm=Math.floor((n-2)*.45);L.bomb=(n-2-L.agm)*2;}
 else{L.rad=NO_RADAR[P.key]?0:Math.round(n*.25);L.ir=Math.max(2,Math.round(n*.25));L.agm=Math.round((n-L.rad-L.ir)*.5);L.bomb=Math.max(0,n-L.rad-L.ir-L.agm)*2;}
 return L;}
const missionKind=M=>M.g?(M.air?'mix':'gnd'):'air';
function loadout(P,kind){SAVE.load=SAVE.load||{};const L=SAVE.load[P.key+kind];
 return L&&used(L)<=stations(P)?Object.assign({},L):preset(P,kind);}

/* ---------- missile and bomb bodies ---------- */
const wm={w:new THREE.MeshLambertMaterial({color:0xe4e6e2}),g:new THREE.MeshLambertMaterial({color:0x9aa0a4}),o:new THREE.MeshLambertMaterial({color:0x4b5638}),d:new THREE.MeshLambertMaterial({color:0x2b2d30}),y:new THREE.MeshLambertMaterial({color:0xd8b23a})};
const WPROTO={};
function mkWeapon(kind){
 if(!WPROTO[kind]){const [len,r,body,nose,fin]={rad:[3.7,.11,wm.w,wm.g,.34],ir:[2.9,.09,wm.g,wm.d,.3],agm:[2.5,.17,wm.o,wm.d,.38],bomb:[2.4,.22,wm.o,wm.o,.36],sam:[6,.3,wm.w,wm.d,.9]}[kind];
  const g=new THREE.Group(),cyl=(m,r1,r2,h,z)=>{const q=new THREE.CylinderGeometry(r1,r2,h,10);q.rotateX(Math.PI/2);const o=new THREE.Mesh(q,m);o.position.z=z;g.add(o);};
  cyl(body,r,r,len*.8,-len*.05);cyl(nose,.01,r,len*.2,len*.45);cyl(wm.y,r*1.03,r*1.03,len*.04,len*.24);if(kind==='bomb')cyl(body,r,r*.45,len*.2,-len*.5);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;for(const [z,s,l] of[[-len*.4,1,len*.17],[len*.18,.6,len*.08]]){if(kind==='bomb'&&z>0)continue;
     const f=new THREE.Mesh(new THREE.BoxGeometry(fin*s,.025,l),body);f.position.set(Math.cos(a)*(r+fin*s/2-.02),Math.sin(a)*(r+fin*s/2-.02),z);f.rotation.z=a;g.add(f);}}
  WPROTO[kind]=g;}
 return WPROTO[kind].clone();}

/* stores under the wings (planes that carry them outside and whose model has none of its own) */
const HAS_OWN={f15:1,f14:1,viggen:1,su47:1};
function pylons(key){const M=MODELS[key];if(M.pyl)return M.pyl;const half=M.ext[0],s=M.scale,out=[];
 for(const f of[.36,.52,.68,.86]){const px=half*f;let y=1e9,z0=1e9,z1=-1e9;
  for(const p of M.parts){const P=p.g.attributes.position.array;for(let i=0;i<P.length;i+=3){const x=P[i]*s;if(Math.abs(x-px)<.45){const Y=P[i+1]*s,Z=P[i+2]*s;if(Z<M.ext[2]*.3){if(Y<y)y=Y;if(Z<z0)z0=Z;if(Z>z1)z1=Z;}}}}
  if(y<1e8)out.push([px,y-.22,(z0+z1)/2]);}
 return M.pyl=out;}
function dressJet(j){const key=j.P.key;j.stores={rad:[],ir:[],agm:[],bomb:[]};
 if(STEALTH[key]||HAS_OWN[key])return;const py=pylons(key);if(!py.length)return;
 /* inboard: radar, middle: ground weapons, outboard: heat seekers */
 const order=['rad','agm','bomb','ir'].filter(w=>j.ammo[w]>0);let slot=0;
 const slots=py.length;
 for(const w of order){const i=w==='ir'?slots-1:Math.min(slot++,slots-2);const [x,y,z]=py[i];
  for(const side of[-1,1]){const n=w==='bomb'?2:1;for(let k=0;k<n;k++){const m=mkWeapon(w);m.position.set(side*(x+(n>1?(k?.24:-.24):0)),y,z);j.m.add(m);j.stores[w].push(m);}}}}
/* show as many stores as are left */
function syncStores(j){for(const w of WKEYS){const a=j.stores[w];for(let i=0;i<a.length;i++)a[i].visible=i<j.ammo[w];}}
function launchPoint(j,w){const s=j.stores&&j.stores[w]&&j.stores[w][Math.max(0,Math.min(j.ammo[w],j.stores[w].length)-1)];
 const p=s&&j.ammo[w]<=j.stores[w].length?s.position.clone():V((j.shot=(j.shot||1)*-1)*1.3,-1.4,0);
 return p.applyEuler(j.m.rotation).add(j.pos);}

/* ---------- smoke ribbons that hang in the air ---------- */
const ribbons=[];
class Smoke{
 constructor(color=0xe9edf0,width=1,life=3.2,n=110){this.n=n;this.w=width;this.life=life;this.pts=[];this.head=true;
  const g=new THREE.BufferGeometry();this.pos=new Float32Array(n*9);this.col=new Float32Array(n*12);
  g.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(this.col,4).setUsage(THREE.DynamicDrawUsage));
  const ix=[];for(let i=0;i<n-1;i++){const a=i*3;ix.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4);}g.setIndex(ix);
  this.c=new THREE.Color(color);this.m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide}));this.m.frustumCulled=false;scene.add(this.m);ribbons.push(this);}
 add(p){const l=this.pts[0];if(l&&l.p.distanceToSquared(p)<4)return;this.pts.unshift({p:p.clone(),t:0,j:V(rnd(-1,1),rnd(-.4,1),rnd(-1,1))});if(this.pts.length>this.n)this.pts.pop();}
 step(dt){for(const q of this.pts){q.t+=dt;q.p.addScaledVector(q.j,dt*1.3);}
  while(this.pts.length&&this.pts[this.pts.length-1].t>this.life)this.pts.pop();
  const side=V(),d=V(),view=V(),n=this.pts.length,c=this.c;
  for(let i=0;i<this.n;i++){const q=this.pts[Math.min(i,n-1)];if(!q)break;const nx=this.pts[Math.min(i+1,n-1)],pv=this.pts[Math.max(0,Math.min(i-1,n-1))];
   d.copy(pv.p).sub(nx.p);view.copy(cam.position).sub(q.p);side.crossVectors(d,view).normalize().multiplyScalar(this.w*(.35+q.t*2.3));
   const al=i<n?Math.min(1,q.t*14+.25)*.75*(1-q.t/this.life)*(i>n-6?(n-1-i)/6:1):0;
   this.pos.set([q.p.x+side.x,q.p.y+side.y,q.p.z+side.z,q.p.x,q.p.y,q.p.z,q.p.x-side.x,q.p.y-side.y,q.p.z-side.z],i*9);
   this.col.set([c.r,c.g,c.b,0,c.r,c.g,c.b,al,c.r,c.g,c.b,0],i*12);}
  this.m.geometry.setDrawRange(0,Math.max(0,n-1)*12);
  this.m.geometry.attributes.position.needsUpdate=this.m.geometry.attributes.color.needsUpdate=true;}
 free(){scene.remove(this.m);this.m.geometry.dispose();this.m.material.dispose();ribbons.splice(ribbons.indexOf(this),1);}
}
function stepRibbons(dt){for(let i=ribbons.length-1;i>=0;i--){const r=ribbons[i];r.step(dt);if(!r.head&&!r.pts.length)r.free();}}

/* ---------- debris ---------- */
const shards=[],shardGeo=(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,.2,0,0,0,1.6,-1,0,0,0,0,1.6,.3,.5,.3]),3));g.computeVertexNormals();return g;})(),
 shardMat=new THREE.MeshLambertMaterial({color:0x34363a,side:THREE.DoubleSide});
function debris(pos,vel,n=14,size=1){for(let i=0;i<n&&shards.length<90;i++){const m=new THREE.Mesh(shardGeo,shardMat);m.position.copy(pos);m.scale.setScalar(rnd(.35,1.5)*size);scene.add(m);
  shards.push({m,v:vel.clone().multiplyScalar(rnd(.3,.8)).add(rdir().multiplyScalar(rnd(12,55))),s:V(rnd(-9,9),rnd(-9,9),rnd(-9,9)),t:rnd(2,4),burn:i%4===0?new Smoke(0x2a2725,.45,1.6,40):null});}}
function killShard(i){const d=shards[i];scene.remove(d.m);if(d.burn)d.burn.head=false;shards.splice(i,1);}
function stepDebris(dt){for(let i=shards.length-1;i>=0;i--){const d=shards[i],p=d.m.position;d.t-=dt;d.v.y-=40*dt;d.v.multiplyScalar(1-dt*.35);p.addScaledVector(d.v,dt);
  d.m.rotation.x+=d.s.x*dt;d.m.rotation.y+=d.s.y*dt;d.m.rotation.z+=d.s.z*dt;if(d.burn){d.burn.add(p);if(rnd()<dt*14)spark(p,{tex:'fire',s:rnd(1.5,3),life:.25});}
  if(d.t<0||p.y<Math.max(height(p.x,p.z),0))killShard(i);}}

/* ---------- impacts ---------- */
const scorch=[],scorchMat=new THREE.MeshBasicMaterial({map:radial([[0,'rgba(10,8,6,.92)'],[.55,'rgba(25,18,12,.7)'],[1,'rgba(30,22,14,0)']]),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8});
function impactFx(p,big){const gr=height(p.x,p.z);
 if(gr<=1){for(let i=0;i<30;i++)spark(p,{s:rnd(5,13),life:rnd(.9,2),fall:34,a:.9,c:0xeef6fa,v:V(rnd(-18,18),rnd(20,big?70:45),rnd(-18,18))});
  spark(p,{tex:'ring',s:12,life:1.1,g:60,a:.6});return;}
 for(let i=0;i<18;i++)spark(p,{s:rnd(7,15),life:rnd(1.2,2.8),g:9,fall:22,a:.85,c:i%3?0x6d5a40:0x2d2a26,v:V(rnd(-16,16),rnd(18,big?62:40),rnd(-16,16))});
 for(let i=0;i<12;i++){const a=i/12*6.283;spark(V(p.x,gr+4,p.z),{s:8,life:rnd(1.2,2),g:18,a:.6,c:0x8a7a5e,v:V(Math.cos(a)*38,2,Math.sin(a)*38)});}
 const q=new THREE.Mesh(new THREE.PlaneGeometry(1,1,6,6),scorchMat),r=big?42:24,P=q.geometry.attributes.position;
 for(let i=0;i<P.count;i++){const x=P.getX(i)*r,z=-P.getY(i)*r;P.setXYZ(i,x,Math.max(height(p.x+x,p.z+z),0)-gr+.5,z);}
 q.position.set(p.x,gr,p.z);scene.add(q);scorch.push(q);if(scorch.length>24)scene.remove(scorch.shift());}

/* ---------- falling wrecks ---------- */
const wrecks=[];
function wreck(j){const smoke=new Smoke(0x1f1c1a,1.8,3,90);
 wrecks.push({j,v:j.vel.clone(),spin:V(rnd(-.7,.7),rnd(-.5,.5),rnd(2.2,4.5)*(rnd()<.5?-1:1)),smoke,t:0});}
function stepWrecks(dt){for(let i=wrecks.length-1;i>=0;i--){const w=wrecks[i],p=w.j.pos;w.t+=dt;w.v.y-=34*dt;w.v.multiplyScalar(1-dt*.18);p.addScaledVector(w.v,dt);
  w.j.m.rotation.x+=w.spin.x*dt;w.j.m.rotation.y+=w.spin.y*dt;w.j.m.rotation.z+=w.spin.z*dt;w.smoke.add(p);
  spark(p,{tex:'fire',s:rnd(5,10),life:.22});if(rnd()<dt*3){spark(p,{tex:'fire',s:14,life:.4});debris(p,w.v,2,.7);}
  if(p.y<surfaceAt(p.x,p.z)+2||w.t>12){p.y=Math.max(p.y,surfaceAt(p.x,p.z)+3);boom(p,true);impactFx(p,true);debris(p,V(),10);w.j.m.visible=false;w.smoke.head=false;w.done=true;wrecks.splice(i,1);}}}

/* ---------- blob shadow ---------- */
const shadowMat=new THREE.MeshBasicMaterial({map:radial([[0,'rgba(0,0,0,.55)'],[.6,'rgba(0,0,0,.3)'],[1,'rgba(0,0,0,0)']]),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-10,polygonOffsetUnits:-10});
function shadow(j){if(!j.sh){j.sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),shadowMat);j.sh.rotation.order='YXZ';j.sh.rotation.x=-Math.PI/2;scene.add(j.sh);}
 const x=j.pos.x-SUN.x/SUN.y*(j.pos.y-Math.max(height(j.pos.x,j.pos.z),0))*.25,z=j.pos.z-SUN.z/SUN.y*(j.pos.y-Math.max(height(j.pos.x,j.pos.z),0))*.25;
 const gr=Math.max(height(x,z),0),a=j.pos.y-gr;j.sh.visible=!j.dead&&a<420;if(!j.sh.visible)return;
 const e=MODELS[j.P.key].ext;j.sh.position.set(x,gr+1.2,z);j.sh.rotation.y=j.h;j.sh.scale.set(e[0]*2.3*(1+a/500),e[2]*2.1*(1+a/500),1);}

/* ---------- collisions ---------- */
/* height of the solid world: ground, sea, or the roof of a building */
function surfaceAt(x,z){let top=Math.max(height(x,z),0);
 const cx=Math.floor(x/55),cz=Math.floor(z/55);
 for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){const a=BUILDINGS.get((cx+i)+','+(cz+k));if(a)for(const b of a)if(Math.abs(x-b[0])<b[2]/2+2&&Math.abs(z-b[1])<b[3]/2+2&&b[4]>top)top=b[4];}
 return top;}
function stepEffects(dt){stepRibbons(dt);stepDebris(dt);stepWrecks(dt);}
function clearEffects(){while(shards.length)killShard(0);wrecks.length=0;while(ribbons.length)ribbons[0].free();while(scorch.length)scene.remove(scorch.shift());}
