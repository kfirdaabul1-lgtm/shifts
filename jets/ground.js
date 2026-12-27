'use strict';
/* ground targets, air defences, bombs */
const gm={olive:new THREE.MeshLambertMaterial({color:0x4f5a36}),sand:new THREE.MeshLambertMaterial({color:0x8c7a52}),dark:new THREE.MeshLambertMaterial({color:0x26282a}),
 grey:new THREE.MeshLambertMaterial({color:0x7b8288}),light:new THREE.MeshLambertMaterial({color:0xc9c9c2}),red:new THREE.MeshLambertMaterial({color:0x9c3b2e}),
 conc:new THREE.MeshLambertMaterial({color:0x8d8a7f}),burnt:new THREE.MeshLambertMaterial({color:0x1a1714}),dirt:new THREE.MeshLambertMaterial({color:0x776a50,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})};
const box=(g,m,w,h,l,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),m);o.position.set(x,y+h/2,z);g.add(o);return o;};
const cyl=(g,m,r1,r2,h,x=0,y=0,z=0,n=12)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),m);o.position.set(x,y+h/2,z);g.add(o);return o;};
function vehicle(g,body,tracks){
 if(tracks){box(g,gm.dark,2,1.6,10,-2.6,0,0);box(g,gm.dark,2,1.6,10,2.6,0,0);}
 else for(const z of[-3.4,0,3.4])for(const x of[-2.5,2.5]){const w=cyl(g,gm.dark,1.1,1.1,.9,x,.1,z,10);w.rotation.z=Math.PI/2;}
 box(g,body,5,1.5,10,0,1.1,0);}
const KINDS={
 truck:{name:'משאית',hp:40,r:9,build(g){vehicle(g,gm.olive);box(g,gm.olive,4.6,2.8,3,0,2.6,3.4);box(g,gm.sand,4.8,3,6,0,2.6,-1.8);}},
 tank:{name:'טנק',hp:90,r:8,build(g){vehicle(g,gm.sand,true);box(g,gm.sand,4,1.5,5,0,2.6,-.6);const b=cyl(g,gm.dark,.3,.3,7,0,0,0,8);b.rotation.x=Math.PI/2;b.position.set(0,3.4,5);}},
 sam:{name:'סוללת טילים',hp:70,r:10,build(g){vehicle(g,gm.olive);const t=new THREE.Group();t.position.set(0,3.2,-1);g.add(t);box(t,gm.olive,4,1,4,0,0,0);
   const rack=new THREE.Group();rack.rotation.x=-.75;rack.position.y=1.6;t.add(rack);for(const x of[-1.5,0,1.5]){const m=cyl(rack,gm.light,.45,.45,7.5,x,0,0,8);m.rotation.x=Math.PI/2;m.position.set(x,0,.5);const n=cyl(rack,gm.red,0,.45,1.4,x,0,0,8);n.rotation.x=Math.PI/2;n.position.set(x,0,5);}
   g.userData.turret=t;}},
 aaa:{name:'תותח נ״מ',hp:60,r:8,build(g){vehicle(g,gm.olive,true);const t=new THREE.Group();t.position.set(0,2.6,0);g.add(t);box(t,gm.olive,4,2,4,0,0,0);
   const guns=new THREE.Group();guns.rotation.x=-.7;guns.position.y=1.6;t.add(guns);for(const x of[-1.3,-.6,.6,1.3]){const b=cyl(guns,gm.dark,.17,.17,5.5,x,0,0,6);b.rotation.x=Math.PI/2;b.position.set(x,0,3.4);}
   const d=cyl(t,gm.grey,1.3,1.3,.3,0,0,0,14);d.rotation.x=Math.PI/2;d.position.set(0,3,-1.8);g.userData.turret=t;}},
 radar:{name:'מכ״ם',hp:60,r:11,build(g){box(g,gm.conc,9,1,9);box(g,gm.olive,5,3,6,0,1,0);cyl(g,gm.grey,.7,1,7,0,4,0);const d=new THREE.Group();d.position.y=11.5;g.add(d);
   const dish=new THREE.Mesh(new THREE.SphereGeometry(6,18,8,0,Math.PI*2,0,.75),new THREE.MeshLambertMaterial({color:0xc9c9c2,side:THREE.DoubleSide}));dish.rotation.x=-Math.PI/2;dish.position.z=5;d.add(dish);g.userData.spin=d;}},
 fuel:{name:'מאגר דלק',hp:55,r:13,big:true,build(g){for(const [x,z] of[[-7,0],[7,0],[0,11]]){cyl(g,gm.light,5.5,5.5,9,x,0,z,18);cyl(g,gm.red,5.6,5.6,.8,x,6,z,18);cyl(g,gm.grey,0,5.5,1.6,x,9,z,18);}}},
 bunker:{name:'בונקר',hp:220,r:14,big:true,build(g){const d=cyl(g,gm.conc,9,14,7,0,0,0,8);box(g,gm.dark,7,3,1,0,0,12);box(g,gm.conc,6,2,6,0,7,0);}},
 hq:{name:'מפקדה',hp:300,r:22,big:true,build(g){box(g,gm.conc,30,10,16);box(g,gm.light,18,7,12,-4,10,0);box(g,gm.dark,30.4,2,16.4,0,4,0);cyl(g,gm.grey,.4,.4,14,10,10,0,6);const d=cyl(g,gm.light,4,4,.6,-4,17,0,16);d.rotation.x=.6;}},
 parked:{name:'מטוס חונה',hp:35,r:11,build(g){box(g,gm.conc,22,.4,24);const b=modelBody('mig29',false);b.position.y=2.6;g.add(b);}},
 ship:{name:'משחתת',hp:380,r:30,big:true,build(g){const h=box(g,gm.grey,15,7,80,0,-1,0);const bow=cyl(g,gm.grey,8.6,8.6,7,0,-1,42,3);bow.scale.z=2;box(g,gm.light,11,7,24,0,6,-6);box(g,gm.light,8,5,10,0,13,-4);cyl(g,gm.dark,2,2.6,7,0,13,-16,10);cyl(g,gm.grey,.4,.6,12,0,18,-2,6);
   const t=new THREE.Group();t.position.set(0,6,22);g.add(t);box(t,gm.grey,5,3,5);const gun=cyl(t,gm.dark,.4,.4,8,0,0,0,8);gun.rotation.x=1.2;gun.position.set(0,3.6,3.4);g.userData.turret=t;
   const m=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.28,depthWrite:false});const w=new THREE.Mesh(new THREE.PlaneGeometry(22,200),m);w.rotation.x=-Math.PI/2;w.position.set(0,.6,-130);g.add(w);}},
};
const padY=40;
const ZONES={
 plain:[1750,-1500],north:[1750,1100],base:[800,3150],airfield:[RUNWAY.x+60,RUNWAY.z],sea:[-1500,300],
};
/* zone -> world position (land zones are given as distance from the shore) */
function zonePos(k){const [a,z]=ZONES[k];return k==='sea'||k==='airfield'?[a,z]:[a-shore(z),z];}

class Unit{
 constructor(kind,x,z,h=rnd(7)){const K=KINDS[kind];this.K=K;this.kind=kind;this.ground=true;this.team=1;this.hp=this.maxhp=K.hp;this.r=K.r;
  this.m=new THREE.Group();K.build(this.m);if(!['ship','parked','radar','hq','fuel','bunker'].includes(kind))this.m.scale.setScalar(1.25);else if(kind!=='ship'&&kind!=='parked')this.m.scale.setScalar(1.3);
  this.y=kind==='ship'?1:kind==='parked'&&Math.abs(x-RUNWAY.x-120)<60?15:Math.max(height(x,z),0);
  this.m.position.set(x,this.y,z);this.m.rotation.y=h;scene.add(this.m);
  if(kind!=='ship'&&this.y!==15){const p=new THREE.Mesh(new THREE.CircleGeometry(this.r*1.7,20),gm.dirt);p.rotation.x=-Math.PI/2;p.position.set(x,this.y+.3,z);scene.add(p);this.pad=p;}
  this.pos=V(x,this.y+(kind==='ship'?8:4),z);this.vel=V();this.dead=false;this.track=0;this.cool=rnd(3,7);this.burst=0;this.wait=rnd(1,3);this.h=h;this.smoke=0;this.move=0;}
 kill(){this.dead=true;this.hp=0;const g=this.m;g.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.material=gm.burnt;});
  if(this.kind!=='ship'){g.scale.y*=.55;g.rotation.z=rnd(-.12,.12);}else g.rotation.z=.22;
  boom(this.pos,true);if(this.K.big){boom(this.pos.clone().add(V(rnd(-12,12),6,rnd(-12,12))),true);}}
 free(){scene.remove(this.m);if(this.pad)scene.remove(this.pad);}
}
function spawnGround(list,zone){
 const [cx,cz]=zonePos(zone),out=[];let i=0;
 const total=list.reduce((a,[,n])=>a+n,0);
 for(const [kind,n] of list)for(let k=0;k<n;k++,i++){
  let x,z,h=rnd(7);
  if(kind==='ship'){x=cx-((i*173)%520);z=cz+(i-total/2)*230;h=rnd(-.3,.3);}
  else if(zone==='airfield'){
   if(kind==='parked'){x=RUNWAY.x+105+(k%2)*40;z=cz-190+Math.floor(k/2)*75;h=-Math.PI/2;}
   else{x=cx+(i%2?-1:1)*rnd(70,180)+60;z=cz+(i/total-.5)*850;}}
  else if(zone==='convoy'){x=0;z=0;}
  else{const a=i*2.399,r=28+Math.sqrt(i+.3)*55;x=cx+Math.sin(a)*r;z=cz+Math.cos(a)*r;}
  out.push(new Unit(kind,x,z,h));}
 return out;}
/* a convoy drives along the coast road */
function spawnConvoy(list){const out=[];let i=0;
 for(const [kind,n] of list)for(let k=0;k<n;k++,i++){const still=kind==='sam'||kind==='aaa';const z=still?-600+k*900:-1700+i*55,x=(still?1650:1330)-shore(z);const u=new Unit(kind,x,z,0);u.move=still?0:11;if(u.pad&&u.move){scene.remove(u.pad);u.pad=null;}out.push(u);}
 return out;}

const enemyBul=()=>G.gnd;
function stepGround(dt){
 const me=G.me;G.tracked=false;G.locked=false;
 const radarUp=G.gnd.some(u=>u.kind==='radar'&&!u.dead);
 for(const u of G.gnd){
  if(u.dead){u.smoke-=dt;if(u.smoke<0){u.smoke=.22;spark(u.pos,{s:rnd(6,10),life:rnd(2,3.5),g:9,a:.6,c:0x222222,v:V(rnd(-2,2),rnd(9,16),rnd(-2,2))});if(rnd()<.5)spark(u.pos,{tex:'fire',s:rnd(5,9),life:.4,v:V(0,5,0)});}continue;}
  if(u.move){const z=u.pos.z+u.move*dt,x=1330-shore(z),y=Math.max(height(x,z),0);u.h=Math.atan2(x-u.pos.x,z-u.pos.z);u.pos.set(x,y+4,z);u.m.position.set(x,y,z);u.m.rotation.y=u.h;u.vel.set(Math.sin(u.h)*u.move,0,Math.cos(u.h)*u.move);}
  if(u.m.userData.spin)u.m.userData.spin.rotation.y+=dt*1.6;
  if(me.dead||G.done)continue;
  const to=me.pos.clone().sub(u.pos),L=to.length(),agl=me.pos.y-Math.max(height(me.pos.x,me.pos.z),0);
  const tur=u.m.userData.turret;if(tur&&L<2800)tur.rotation.y=Math.atan2(to.x,to.z)-u.m.rotation.y;
  if(u.kind==='sam'||u.kind==='ship'){
   u.cool-=dt;const range=u.kind==='ship'?2200:2500;
   if(L<range&&L>300&&agl>130){u.track+=dt*(radarUp?1.35:1);G.tracked=true;
     const need=4.2-G.sk*1.6;if(u.track>need){G.locked=true;if(u.cool<=0&&!G.msl.some(m=>m.own===u)){u.cool=rnd(9,14)-G.sk*3;u.track=0;samFire(u,me);}}}
   else u.track=Math.max(0,u.track-dt*2);}
  if(u.kind==='aaa'||u.kind==='ship'){
   if(L<1150&&to.y>30){u.wait-=dt;if(u.wait<=0){u.burst=1.1;u.wait=rnd(2.6,4.2);}
     if(u.burst>0){u.burst-=dt;u.gunT=(u.gunT||0)-dt;if(u.gunT<=0){u.gunT=.13;
        const aim=me.pos.clone().addScaledVector(me.vel,L/750).sub(u.pos).normalize();const e=.06-G.sk*.03;aim.x+=rnd(-e,e);aim.y+=rnd(-e,e);aim.z+=rnd(-e,e);aim.normalize();
        const m=new THREE.Mesh(bulletGeo,bulletMat[1]);m.position.copy(u.pos).addScaledVector(aim,14);m.lookAt(m.position.clone().add(aim));scene.add(m);G.bul.push({m,v:aim.multiplyScalar(750),t:1.7,own:u});
        if(rnd()<.16){const p=me.pos.clone().add(V(rnd(-55,55),rnd(-40,40),rnd(-55,55)));spark(p,{s:rnd(9,15),life:1.6,g:4,a:.75,c:0x34302c});spark(p,{tex:'fire',s:6,life:.14});if(p.distanceTo(me.pos)<22)damage(me,3,null);}}}}}
 }
}
function samFire(u,tgt){const m=new THREE.Mesh(mslGeo,white);m.scale.set(1.6,1.6,2);const d=tgt.pos.clone().sub(u.pos).normalize();d.y+=1.1;d.normalize();m.position.copy(u.pos).addScaledVector(d,8);scene.add(m);
 G.msl.push({m,d,sp:110,t:10,own:u,tgt,trail:0,sam:true});say('טיל קרקע־אוויר באוויר!');
 for(let i=0;i<10;i++)spark(u.pos,{s:rnd(6,12),life:rnd(1,2),g:12,a:.7,c:0xd8d0c4,v:V(rnd(-20,20),rnd(0,8),rnd(-20,20))});sfx.msl();}

/* ---------- bombs ---------- */
const GRAV=55,bombGeo=(()=>{const g=new THREE.CylinderGeometry(.35,.2,2.6,8);g.rotateX(Math.PI/2);return g;})(),bombMat=new THREE.MeshLambertMaterial({color:0x3c4234});
function impactPoint(p,v){const q=p.clone(),w=v.clone();for(let i=0;i<200;i++){w.y-=GRAV*.05;q.addScaledVector(w,.05);if(q.y<=Math.max(height(q.x,q.z),0))return q;}return null;}
function dropBomb(j){if(j.bombs<=0)return say('אין פצצות');if(j.bombT>0)return;j.bombs--;j.bombT=.35;const m=new THREE.Mesh(bombGeo,bombMat);m.position.copy(j.pos);m.position.y-=2;scene.add(m);G.bombs.push({m,v:j.vel.clone(),t:0});sfx.drop();}
function blast(p,radius,dmg,by){for(const u of G.gnd){if(u.dead)continue;const d=Math.max(0,u.pos.distanceTo(p)-u.r);if(d<radius)damage(u,dmg*(1-.6*d/radius),by);}}
function stepBombs(dt){G.me.bombT-=dt;
 for(let i=G.bombs.length-1;i>=0;i--){const b=G.bombs[i],p=b.m.position;b.v.y-=GRAV*dt;p.addScaledVector(b.v,dt);b.m.lookAt(p.clone().add(b.v));b.t+=dt;
  const gr=Math.max(height(p.x,p.z),0),hit=G.gnd.some(u=>!u.dead&&u.pos.distanceTo(p)<u.r);
  if(p.y<=gr+1||hit||b.t>14){scene.remove(b.m);G.bombs.splice(i,1);const q=p.clone();q.y=Math.max(q.y,gr+3);boom(q,true);
   if(gr<=0){for(let k=0;k<14;k++)spark(q,{s:rnd(6,14),life:rnd(.8,1.6),fall:30,a:.85,c:0xeef6fa,v:V(rnd(-20,20),rnd(20,55),rnd(-20,20))});}
   blast(q,55,230,G.me);}}}
