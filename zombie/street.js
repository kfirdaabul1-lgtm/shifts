'use strict';
/* the trip itself: the hero and the crew walk down a ruined street while zombies come at them.
   Uses the camp's renderer, materials and people; 17 units = 1 metre. */
let ST=null;
function buildStreet(seed){
  const s=new T.Scene();s.background=new T.Color('#9fb0b8');s.fog=new T.Fog('#9fb0b8',360,900);
  s.add(new T.HemisphereLight('#dfeaff','#5a4c36',.75));
  const sun=new T.DirectionalLight('#ffe9c4',1.6);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-220,right:220,top:220,bottom:-220,near:40,far:800});sun.shadow.bias=-.0008;sun.shadow.normalBias=.6;s.add(sun,sun.target);
  const W=new T.Group();s.add(W);let n=seed*97+3;const r=()=>srnd(n++);
  const fm=(t,c)=>{const m=mat(t,c);m.userData.flat=1;return m};
  const flat=(m,w,d,x,z,y)=>box(W,m,w,1,d,x,y-1,z);
  flat(fm('dirt','#8a7a5c'),900,2200,0,-750,0);flat(fm('asphalt'),130,2200,0,-750,.3);
  for(const k of[-1,1]){box(W,mat('stone','#a8a396'),38,2,2200,k*84,0,-750);box(W,mat('stone','#77736a'),3,2.6,2200,k*65,0,-750)}
  const paint=fm('noise','#d9cf9c');for(let z=300;z>-1800;z-=62)flat(paint,3,28,0,z,.5);
  const walls=[mat('plaster','#cbbd9f'),mat('stone','#c9b8a0'),mat('plaster','#9fa89c'),mat('stone','#a8705a'),mat('plaster','#b8a58f')],roofs=[mat('roof','#b59a90'),mat('roof','#8f8f98'),mat('metal','#8d8a82')];
  const dark=mat(null,'#171b1f',{roughness:.3,metalness:.4}),wood=mat('wood'),frame=mat('plaster','#e4ddcb');
  for(const k of[-1,1])for(let z=260;z>-1700;){const w=86+r()*60,h=54+Math.floor(r()*3)*26,x=k*(150+r()*14),wm=walls[(r()*walls.length)|0];
    box(W,wm,76,h,w,x,0,z-w/2);
    if(r()<.55)roof(W,wm,roofs[(r()*3)|0],76,w,x,h,z-w/2,22+r()*10,0);else box(W,mat('stone','#8b877c'),80,4,w+4,x,h,z-w/2);
    const fx=x-k*38.6;
    for(let y=10;y+16<h;y+=26)for(let dz=14;dz<w-10;dz+=24){if(y===10&&Math.abs(dz-w/2)<14)continue;box(W,frame,1.2,17,14,fx,y-1,z-dz);box(W,dark,1.8,14,11,fx,y,z-dz);if(r()<.3)box(W,wood,2.6,3,17,fx,y+5+r()*5,z-dz)}
    box(W,dark,1.8,32,17,fx,0,z-w/2);box(W,wood,4,3,24,fx,33,z-w/2);
    z-=w+14+r()*26}
  /* wrecks, lamps, rubble, trees */
  const cols=['#8a3f33','#46627e','#9a8748','#62676d','#d8d8d4'];
  for(let z=-40;z>-1500;z-=190+r()*130){const k=r()<.5?-1:1,v=vehicle(cols[(r()*5)|0]);v.scale.setScalar(1.75);v.position.set(k*(46+r()*8),0,z);v.rotation.y=(r()-.5)*.7;v.rotation.z=(r()-.5)*.08;W.add(v)}
  for(let z=200;z>-1600;z-=170){const k=(Math.round(z/170)%2)?1:-1,iron=mat(null,'#2f3438',{metalness:.6});beam(W,iron,1.6,[k*72,0,z],[k*72,74,z]);beam(W,iron,1.2,[k*72,74,z],[k*56,78,z]);ball(W,mat(null,'#d8d4c0'),3.4,k*56,76,z)}
  const sm=mat('noise','#8f8c82');for(let i=0;i<170;i++){const k=r()<.5?-1:1;add(W,rock,sm,k*(52+r()*55),1.6,220-r()*1700,1.5+r()*4.5,1+r()*2.6,1.5+r()*4.5)}
  const leaf=mat('noise','#4d6b2c'),bark=mat('bark');for(let z=160;z>-1600;z-=130+r()*120){const k=r()<.5?-1:1,x=k*(92+r()*8);cyl(W,bark,3,30,x,0,z,9);add(W,rock,leaf,x,42,z,20,18,20);add(W,rock,leaf,x+7,52,z-4,13,12,13)}
  const gr=mat(null,'#6f8c3a');for(let i=0;i<260;i++){const k=r()<.5?-1:1;add(W,geo('tuft',()=>new T.ConeGeometry(1,1,5,1,true)),gr,k*(63+r()*46),2,240-r()*1700,1.3,3+r()*4,1.3)}
  bake(W);return{scene:s,sun}}

function startStreet(o){ /* {crew:[people], total, speed, big, name, car, seed, done(hits,kills)} */
  if(!ren||!scene){o.done(1,0);return}
  const {scene:sc,sun}=buildStreet(o.seed),team=[];
  const mk=(key,x,z,scale)=>{const m=avReady?avatar(key,null,true):person3('#3d5f7a',true);m.scale.setScalar(avReady?scale:1.45);m.rotation.y=Math.PI;m.position.set(x,0,z);sc.add(m);team.push({m,x,z,cd:1+Math.random()});return m};
  mk('hero',0,0,18.5);o.crew.slice(0,3).forEach((p,i)=>mk(modelOf(p),[-24,24,-4][i],[20,24,40][i],17));
  if(o.car){const v=vehicle('#4a6b48');v.scale.setScalar(1.75);v.position.set(22,0,130);v.rotation.y=Math.PI;sc.add(v)}
  const flash=new T.Mesh(fxG,flatMat('#fff2a8'));flash.visible=false;sc.add(flash);
  ST=R3.street={o,scene:sc,sun,team,flash,zs:[],parts:[],z:0,len:620+o.total*14,spawned:0,kills:0,hits:0,last:performance.now(),ft:0,hurt:0,end:0}}

function stZombie(){
  const S0=ST,side=Math.random()<.3,big=S0.o.big&&S0.spawned%5===4,v=(Math.random()*4)|0;
  const m=avReady?avatar(ZSRC[v],'z'+v):zombie3('norm');m.scale.setScalar(avReady?(big?23:17):1.65);
  if(avReady){const u=m.userData;u.chest.rotation.set(.34,0,(Math.random()-.5)*.3);u.head.rotation.set(-.15,0,(Math.random()-.5)*.7);u.fores[0].rotation.x=-.25;u.fores[1].rotation.x=-.45}
  const x=side?(Math.random()<.5?-1:1)*104:(Math.random()-.5)*104,z=S0.z-(side?110+Math.random()*110:270+Math.random()*80);
  m.position.set(x,0,z);S0.scene.add(m);S0.zs.push({m,x,z,w:Math.random()*6,v:S0.o.speed*(.8+Math.random()*.45),hp:big?5:2,max:big?5:2,big});S0.spawned++}

function stScreen(x,y,z){V.set(x,y,z).project(cam);return V.z>1?null:[(V.x+1)/2*R3.w,(1-V.y)/2*R3.h]}
function stShoot(z,dmg,from){
  const S0=ST;z.hp-=dmg;const P=new T.BufferGeometry().setFromPoints([new T.Vector3(from.x,21,from.z-10),new T.Vector3(z.x,20,z.z)]),line=new T.Line(P,new T.LineBasicMaterial({color:'#ffe58a'}));S0.scene.add(line);S0.parts.push({m:line,t:.07});
  S0.flash.position.set(from.x+1,20.5,from.z-12);S0.flash.scale.setScalar(2.4);S0.flash.visible=true;S0.ft=.06;
  const b=new T.Mesh(fxG,flatMat('#7a1410'));b.position.set(z.x,21,z.z);b.scale.setScalar(2.2);S0.scene.add(b);S0.parts.push({m:b,t:.16});
  if(z.hp<=0&&!z.dead){z.dead=.001;S0.kills++;const pool=new T.Mesh(discG,flatMat('#3a1210'));pool.rotation.x=-Math.PI/2;pool.position.set(z.x,1.1,z.z);pool.scale.setScalar(z.big?16:11);S0.scene.add(pool)}}
let stTap=0;
function tapStreet(px,py){
  const S0=ST;if(!S0||S0.end)return;const now=performance.now();if(now-stTap<140)return;stTap=now;
  let best=null,bd=1;for(const z of S0.zs){if(z.dead)continue;const a=stScreen(z.x,14,z.z),h=stScreen(z.x,30,z.z);if(!a||!h)continue;const rad=Math.max(30,Math.abs(a[1]-h[1])*1.2),d=Math.hypot(a[0]-px,a[1]-py)/rad;if(d<bd){bd=d;best=z}}
  beep(190,.07,.08,'square');if(best)stShoot(best,2,S0.team[0])}

function drawStreet(now){
  const S0=ST,dt=clamp((now-S0.last)/1000,0,.05);S0.last=now;const o=S0.o;
  if(!S0.end){
    const near=S0.zs.reduce((a,z)=>z.dead?a:Math.min(a,S0.z-z.z),1e9),moving=near>130&&S0.z>-S0.len;
    if(moving)S0.z-=34*dt;
    /* new zombies as the team gets further, never more than a handful at once */
    const k=Math.min(1,-S0.z/S0.len*1.15+.12),alive=S0.zs.filter(z=>!z.dead).length;
    S0.wait=(S0.wait==null?1.2:S0.wait)-dt;
    if(S0.spawned<o.total&&S0.spawned<o.total*k+1&&alive<6&&S0.wait<=0){stZombie();S0.wait=.5+Math.random()*.7}
    if(S0.spawned<o.total&&S0.z<=-S0.len&&alive<6&&S0.wait<=0){stZombie();S0.wait=.5}
    S0.team.forEach((p,i)=>{p.m.position.set(p.x,0,S0.z+p.z);const sw=moving?Math.sin(now/150+i*1.7)*.45:0;walk(p.m,sw);
      if(i){p.cd-=dt;if(p.cd<=0){let t=null,d=200;for(const z of S0.zs){const dd=Math.hypot(z.x-p.x,z.z-S0.z-p.z);if(!z.dead&&dd<d){d=dd;t=z}}if(t){p.cd=2+Math.random();stShoot(t,1,{x:p.x,z:S0.z+p.z});beep(260,.04,.03,'square')}else p.cd=.3}}});
    for(const z of S0.zs){if(z.dead)continue;let t=S0.team[0],bd=1e9;for(const p of S0.team){const d=(p.x-z.x)**2+(S0.z+p.z-z.z)**2;if(d<bd){bd=d;t=p}}
      const dx=t.x-z.x,dz=S0.z+t.z-z.z,d=Math.hypot(dx,dz)||1;
      if(d<17){z.gone=1;S0.hits++;S0.hurt=.45;beep(70,.3,.14,'sawtooth');if(navigator.vibrate)navigator.vibrate(120);continue}
      z.x+=dx/d*z.v*dt;z.z+=dz/d*z.v*dt;z.w+=dt*z.v/5.5;const sw=Math.sin(z.w)*.55;z.m.position.set(z.x,Math.abs(sw)*.9,z.z);z.m.rotation.set(0,Math.atan2(dx,dz),sw*.09);walk(z.m,sw);
      z.m.userData.arms[0].rotation.x=-1.45+sw*.25;z.m.userData.arms[1].rotation.x=-1.25-sw*.25}
    if(S0.z<=-S0.len&&S0.spawned>=o.total&&!S0.zs.some(z=>!z.dead))S0.end=1}
  for(let i=S0.zs.length-1;i>=0;i--){const z=S0.zs[i];if(z.gone){S0.scene.remove(z.m);S0.zs.splice(i,1)}else if(z.dead){z.dead+=dt;z.m.rotation.x=-Math.min(1.5,z.dead*5);z.m.position.y=1.5;if(z.dead>2.2)z.gone=1}}
  for(let i=S0.parts.length-1;i>=0;i--){const p=S0.parts[i];p.t-=dt;if(p.t<=0){S0.scene.remove(p.m);if(p.m.isLine){p.m.geometry.dispose();p.m.material.dispose()}S0.parts.splice(i,1)}}
  S0.ft-=dt;if(S0.ft<=0)S0.flash.visible=false;S0.hurt-=dt;
  /* camera behind the team, looking up the street */
  const asp=R3.w/R3.h;cam.aspect=asp;cam.position.set(0,112,S0.z+158);cam.lookAt(0,6,S0.z-86);cam.fov=asp<.9?46:34;cam.updateProjectionMatrix();
  S0.sun.position.set(-150,260,S0.z+80);S0.sun.target.position.set(0,0,S0.z-70);
  ren.render(S0.scene,cam);cam.fov=34;
  g.clearRect(0,0,R3.w,R3.h);
  if(S0.hurt>0){g.fillStyle=`rgba(190,30,20,${S0.hurt*.8})`;g.fillRect(0,0,R3.w,R3.h)}
  for(const z of S0.zs){if(z.dead)continue;const p=stScreen(z.x,z.big?44:36,z.z);if(!p)continue;g.fillStyle='#ff3b30';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.moveTo(p[0]-5,p[1]-9);g.lineTo(p[0]+5,p[1]-9);g.lineTo(p[0],p[1]-2);g.closePath();g.fill();g.stroke();if(z.hp<z.max){g.fillStyle='#000a';g.fillRect(p[0]-10,p[1],20,3);g.fillStyle='#e05a47';g.fillRect(p[0]-10,p[1],20*z.hp/z.max,3)}}
  const w=R3.w-24,prog=Math.min(1,-S0.z/S0.len);g.fillStyle='#000b';g.fillRect(8,8,R3.w-16,58);
  g.fillStyle='#fff';g.font='bold 14px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('בדרך אל '+o.name,R3.w/2,22);
  g.fillStyle='#ffffff30';g.fillRect(12,34,w,7);g.fillStyle='#e0b450';g.fillRect(12+w*(1-prog),34,w*prog,7);
  g.font='bold 12px system-ui';g.fillStyle='#fff';g.fillText(`🧟 ${S0.kills}/${o.total}     🩸 פגיעות ${S0.hits}`,R3.w/2,54);
  if(S0.kills<2&&!S0.end){g.fillStyle='#000a';g.fillRect(R3.w/2-110,R3.h-96,220,30);g.fillStyle='#ffd97a';g.font='bold 13px system-ui';g.fillText('👆 נגעו בזומבים כדי לירות',R3.w/2,R3.h-81)}
  if(S0.end===1){S0.end=2;setTimeout(()=>{if(ST===S0)o.done(S0.hits,S0.kills)},700)}}
function endStreet(){if(!ST)return;ST.scene.traverse(q=>{if(q.isMesh&&!q.geometry.userData.shared&&!Object.values(GC).includes(q.geometry)&&q.geometry!==fxG&&q.geometry!==discG)q.geometry.dispose()});ST=R3.street=null;wallKey=''}
