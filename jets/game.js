'use strict';
/* ---------- sound ---------- */
const sfx=(()=>{let A=null,eng,engG,flt,noiseBuf,master;
 function init(){if(A){A.resume();return;}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C();
  master=A.createGain();master.gain.value=SAVE.mute?0:.6;master.connect(A.destination);
  noiseBuf=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const n=A.createBufferSource();n.buffer=noiseBuf;n.loop=true;flt=A.createBiquadFilter();flt.type='lowpass';flt.frequency.value=300;engG=A.createGain();engG.gain.value=0;n.connect(flt);flt.connect(engG);engG.connect(master);n.start();}
 function burst(f,dur,vol,type='lowpass'){if(!A)return;const n=A.createBufferSource();n.buffer=noiseBuf;const fl=A.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=A.createGain(),t=A.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);n.connect(fl);fl.connect(g);g.connect(master);n.start(t,Math.random());n.stop(t+dur);}
 function beep(f,dur,vol=.12){if(!A)return;const o=A.createOscillator(),g=A.createGain(),t=A.currentTime;o.type='square';o.frequency.value=f;g.gain.value=vol;o.connect(g);g.connect(master);o.start(t);o.stop(t+dur);}
 return{init,beep,engine(on,sp,boost){if(!A)return;engG.gain.value=on?.14+(boost?.16:0):0;flt.frequency.value=180+sp*2+(boost?500:0);},
  gun(){burst(1500,.07,.28,'bandpass')},msl(){burst(900,.9,.4)},boom(d,big){burst(big?420:700,big?1.4:.4,clamp((big?1:.5)*(1-d/2600),.03,1))},
  mute(){SAVE.mute=!SAVE.mute;save();if(master)master.gain.value=SAVE.mute?0:.6;}};})();

function boom(pos,big){explode(pos,big);sfx.boom(pos.distanceTo(cam.position),big);}

/* ---------- game state ---------- */
let G=null;
const bulletGeo=new THREE.BoxGeometry(.35,.35,11);
const bulletMat=[new THREE.MeshBasicMaterial({color:0xfff2a0}),new THREE.MeshBasicMaterial({color:0xff7a50})];
const mslGeo=(()=>{const g=new THREE.CylinderGeometry(.22,.22,3.2,8);g.rotateX(Math.PI/2);return g;})();

class Jet{
 constructor(type,team,skill,isPlayer){const P=PLANES[type];this.P=P;this.type=type;this.team=team;this.skill=skill;this.player=isPlayer;
  this.m=makeJet(type,team);scene.add(this.m);this.pos=this.m.position;this.vel=V();
  this.h=0;this.p=0;this.bank=0;this.roll=0;this.sp=P.spd;
  this.hp=this.maxhp=isPlayer?P.hp*1.6:P.hp*(team?.55+skill*.35:.9);
  this.trails=[new Trail(),new Trail()];this.msl=isPlayer?P.msl*2:4;this.flr=isPlayer?8:3;this.gunT=0;this.mslT=rnd(3,7);this.flrT=0;this.lock=0;this.tgt=null;this.dead=false;this.think=0;this.evade=0;this.evDir=1;this.smoke=0;}
 dir(out=V()){const c=Math.cos(this.p);return out.set(Math.sin(this.h)*c,Math.sin(this.p),Math.cos(this.h)*c);}
}
const MISSIONS=[
 ['טיסת בכורה',1,0,.15],['זוג חודר',2,0,.2],['בן זוג',3,1,.25],['שמיים מעל החוף',3,1,.35],['האס האדום',1,0,.95,1],
 ['נחיל',5,2,.3],['הגנה על העיר',4,1,.45],['רביעייה מול רביעייה',4,3,.5],['לבד מול שלושה',3,0,.6],['האס והמלווים',3,1,.75,1],
 ['מתקפה כבדה',6,2,.55],['מצוד',5,1,.65],['חמישה נגד חמישה',5,4,.7],['הקו האחרון',7,2,.7],['שליט השמיים',4,2,.95,2]];

function startGame(mode,idx){
 endScene();
 let [name,ne,na,sk,aces]=mode==='camp'?MISSIONS[idx]:['קרב חופשי',idx,idx-1,.55];
 G={mode,idx,name,t:0,jets:[],bul:[],msl:[],flares:[],gates:[],over:0,done:false,paused:false,kills:0,msg:'',msgT:0,off:false,wing:'attack',shake:0,gateT:0,rings:0};
 const me=new Jet(SAVE.plane,0,.8,true);me.pos.set(150,650,-1500);G.me=me;G.jets.push(me);
 for(let i=0;i<na;i++){const j=new Jet((SAVE.plane+i+1)%4,0,.55,false);j.pos.set(150+(i%2?1:-1)*(70+40*i),650+rnd(-30,60),-1560-40*i);G.jets.push(j);}
 for(let i=0;i<ne;i++){const ace=i<(aces||0);const j=new Jet((SAVE.plane+i+1)%4,1,ace?.95:sk,false);j.ace=ace;if(ace){j.hp=j.maxhp=220;j.msl=8;j.flr=8;}
  j.pos.set(150+rnd(-600,600),650+rnd(-120,260),600+rnd(0,700));j.h=Math.PI;G.jets.push(j);}
 camPos.set(me.pos.x,me.pos.y+9,me.pos.z-34);camUp.copy(UP);
 say(name+' · הפל '+ne+(ne>1?' מטוסים':' מטוס'));
 $('menu').style.display='none';$('touch').style.display='block';$('bWing').style.display=na?'':'none';$('bOff').classList.remove('on');
}
function endScene(){if(!G)return;for(const j of G.jets){scene.remove(j.m);j.trails.forEach(t=>t.free());}for(const b of G.bul)scene.remove(b.m);for(const m of G.msl)scene.remove(m.m);for(const g of G.gates)scene.remove(g);G=null;}
function say(t){if(!G)return;G.msg=t;G.msgT=3;}

/* ---------- weapons ---------- */
function fireGun(j){if(j.gunT>0)return;j.gunT=j.player?.085:.14;
 const d=j.dir();
 /* gentle aim assist */
 let best=null,ba=j.player?.085:.03;for(const e of G.jets){if(e.team===j.team||e.dead)continue;const r=e.pos.clone().sub(j.pos),L=r.length();if(L>850)continue;
  r.copy(e.pos).addScaledVector(e.vel,L/1100).sub(j.pos).normalize();const a=r.angleTo(d);if(a<ba){ba=a;best=r;}}
 if(best)d.copy(best);
 d.x+=rnd(-.008,.008);d.y+=rnd(-.008,.008);d.z+=rnd(-.008,.008);d.normalize();
 const m=new THREE.Mesh(bulletGeo,bulletMat[j.team]);m.position.copy(j.pos).addScaledVector(d,13);m.position.y-=.5;m.lookAt(m.position.clone().add(d));scene.add(m);
 G.bul.push({m,v:d.multiplyScalar(1100),t:.9,own:j});
 if(j.player||(G.t*10|0)%2===0&&j.pos.distanceTo(cam.position)<500)sfx.gun();}
function fireMissile(j,tgt){if(j.msl<=0||j.mslT>0)return false;j.msl--;j.mslT=j.player?.9:rnd(7,13)*(1.4-j.skill*.6);
 const m=new THREE.Mesh(mslGeo,white);const d=j.dir();m.position.copy(j.pos);m.position.y-=1.6;scene.add(m);
 G.msl.push({m,d,sp:j.sp+60,t:7,own:j,tgt,trail:0});
 if(tgt&&tgt.player){say('טיל בדרך! שבור או שחרר נורים');}
 if(j.player)sfx.msl();return true;}
function dropFlares(j){if(j.flr<=0||j.flrT>0)return;j.flr--;j.flrT=1.1;
 const d=j.dir();for(let i=0;i<7;i++){const f={pos:j.pos.clone(),v:d.clone().multiplyScalar(j.sp*.35).add(V(rnd(-35,35),rnd(-45,5),rnd(-35,35))),t:2.2};G.flares.push(f);}
 for(const m of G.msl)if(m.tgt===j&&Math.random()<(j.player?.9:.35+j.skill*.3))m.tgt={flare:true,pos:G.flares[G.flares.length-1].pos,dead:false};}
function damage(j,n,by){if(j.dead||G.done)return;j.hp-=n;
 if(j.player){G.shake=Math.min(1,G.shake+n/30);if(navigator.vibrate&&n>10)navigator.vibrate(60);}
 if(j.hp<=0){j.dead=true;j.hp=0;boom(j.pos,true);j.m.visible=false;j.trails.forEach(t=>t.m.visible=false);
  if(by&&by.player){G.kills++;say(j.ace?'הפלת את האס!':j.team?'מטוס אויב הופל!':'אש על כוחותינו');}
  else if(!j.player)say(j.team?'בן הזוג הפיל אויב':'איבדנו מטוס מהצוות');}}

/* ---------- AI ---------- */
function nearest(j){let b=null,bs=1e9;for(const e of G.jets){if(e.team===j.team||e.dead)continue;
  let s=e.pos.distanceTo(j.pos);s*=1+j.dir().angleTo(e.pos.clone().sub(j.pos))*.35;if(j.team&&e.player)s*=.8;if(s<bs){bs=s;b=e;}}return b;}
function steer(j,pt,rate,dt){const d=pt.clone().sub(j.pos);const th=Math.atan2(d.x,d.z),tp=Math.atan2(d.y,Math.hypot(d.x,d.z));
 const dh=ang(th-j.h),mh=clamp(dh,-rate*dt,rate*dt);j.h+=mh;j.p+=clamp(tp-j.p,-rate*.75*dt,rate*.75*dt);
 j.bank=lerp(j.bank,clamp(-dh*1.6,-1.25,1.25),Math.min(1,dt*4));}
function ai(j,dt){
 j.think-=dt;if(j.think<=0||!j.tgt||j.tgt.dead){j.think=rnd(1,2.5);j.tgt=nearest(j);
  if(j.team===0&&G.wing==='cover'){const c=threat(G.me);if(c)j.tgt=c;}}
 const rate=j.P.turn*(.55+j.skill*.45);
 const inc=G.msl.find(m=>m.tgt===j);
 if(inc){if(inc.m.position.distanceTo(j.pos)<350&&Math.random()<dt*(1+j.skill*3))dropFlares(j);if(j.evade<=0){j.evade=rnd(1.2,2.2);j.evDir=Math.random()<.5?1:-1;}}
 const ground=Math.max(height(j.pos.x+Math.sin(j.h)*350,j.pos.z+Math.cos(j.h)*350),0);
 let wantSp=j.P.spd*(.85+j.skill*.15);
 if(j.pos.y<ground+170)steer(j,V(j.pos.x+Math.sin(j.h)*200,j.pos.y+200,j.pos.z+Math.cos(j.h)*200),rate*1.4,dt);
 else if(Math.hypot(j.pos.x,j.pos.z)>ARENA||j.pos.y>2200)steer(j,V(0,700,0),rate,dt);
 else if(j.evade>0){j.evade-=dt;const h=j.h+j.evDir*1.6;steer(j,V(j.pos.x+Math.sin(h)*300,j.pos.y+Math.sin(G.t*2)*120,j.pos.z+Math.cos(h)*300),rate*1.25,dt);wantSp=j.P.spd*1.15;}
 else if(j.team===0&&G.wing==='cover'&&j.tgt&&j.tgt.pos.distanceTo(G.me.pos)>900){const s=G.me.pos.clone().add(V(Math.cos(G.me.h)*60,10,-Math.sin(G.me.h)*60)).addScaledVector(G.me.dir(),80);steer(j,s,rate*1.2,dt);wantSp=G.me.sp*(j.pos.distanceTo(s)>150?1.35:1);}
 else if(j.tgt){const e=j.tgt,L=e.pos.distanceTo(j.pos),aim=e.pos.clone().addScaledVector(e.vel,L/1100);steer(j,aim,rate,dt);
  const off=j.dir().angleTo(aim.sub(j.pos));
  if(L<130){j.evade=1.2;j.evDir=Math.random()<.5?1:-1;}
  if(L<e.sp*3&&e.dir().angleTo(j.pos.clone().sub(e.pos))<.6&&j.dir().angleTo(e.pos.clone().sub(j.pos))>1.8&&Math.random()<dt*j.skill){j.evade=1.4;j.evDir=Math.random()<.5?1:-1;}
  if(off<.09&&L<650){j.burst=(j.burst||0)-dt;if(j.burst<-1.4+j.skill)j.burst=.5;if(j.burst>0)fireGun(j);}
  if(off<.3&&L<1400&&L>220){j.lock+=dt;if(j.lock>2.6-j.skill*1.4){if(fireMissile(j,e))j.lock=0;}}else j.lock=0;
  if(L>900)wantSp*=1.2;}
 j.sp=lerp(j.sp,wantSp,dt*.8);
}
function threat(me){return G.jets.filter(e=>e.team&&!e.dead).sort((a,b)=>a.pos.distanceTo(me.pos)-b.pos.distanceTo(me.pos))[0];}

/* ---------- player ---------- */
const IN={x:0,y:0,fire:false,boost:false,brake:false,keys:{}};
function player(j,dt){
 let x=IN.x,y=IN.y;const k=IN.keys;
 if(k.ArrowLeft)x=-1;if(k.ArrowRight)x=1;if(k.ArrowUp)y=1;if(k.ArrowDown)y=-1;
 if(SAVE.inv)y=-y;
 const boost=IN.boost||k.Shift, brake=IN.brake||k.z;
 let rate=j.P.turn*(brake?1.35:1)*(G.off?1.75:1);
 j.h-=x*Math.abs(x)*.35*rate*dt+x*.65*rate*dt;
 j.p+=y*rate*.85*dt;
 if(!y&&!G.off)j.p*=1-dt*.5;
 j.p=clamp(j.p,-1.35,1.35);
 j.bank=lerp(j.bank,x*1.25,Math.min(1,dt*4));
 let want=j.P.spd*(boost?1.55:brake?.55:1);
 if(G.off){want*=1-Math.min(.35,Math.abs(x)*.2+Math.abs(y)*.2);want-=Math.sin(j.p)*55;}
 j.sp=lerp(j.sp,want,dt*(G.off?.7:1.1));
 /* stay in the arena */
 if(Math.hypot(j.pos.x,j.pos.z)>ARENA+400){const th=Math.atan2(-j.pos.x,-j.pos.z);j.h+=clamp(ang(th-j.h),-1,1)*dt*1.4;G.warn='חוזרים לאזור הקרב';}
 if(j.pos.y>2400)j.p=Math.min(j.p,-.1);
 /* targeting */
 const d=j.dir();
 if(!j.tgt||j.tgt.dead){let b=null,bs=1e9;for(const e of G.jets){if(!e.team||e.dead)continue;const r=e.pos.clone().sub(j.pos);const s=d.angleTo(r)*900+r.length()*.4;if(s<bs){bs=s;b=e;}}j.tgt=b;j.lock=0;}
 if(j.tgt){const r=j.tgt.pos.clone().sub(j.pos),L=r.length(),a=d.angleTo(r);
  const was=j.lock>=1;
  if(a<(G.off?.7:.38)&&L<1700){j.lock=Math.min(1,j.lock+dt/1.1);if(j.lock<1&&(G.t*6|0)!==((G.t-dt)*6|0))sfx.beep(900,.04,.06);if(!was&&j.lock>=1)sfx.beep(1500,.25);}
  else j.lock=Math.max(0,j.lock-dt*2);}
 if(IN.fire||k[' '])fireGun(j);
}
function ers(dt){ /* assistance rings: a path to the target's six o'clock */
 const me=G.me,t=me.tgt;G.gateT-=dt;
 for(let i=G.gates.length-1;i>=0;i--){const g=G.gates[i];g.userData.t-=dt;
  if(g.position.distanceTo(me.pos)<24&&!g.userData.hit){g.userData.hit=true;g.userData.t=.25;me.sp=Math.min(me.sp+12,me.P.spd*1.45);G.rings++;sfx.beep(1200+G.rings%5*120,.06,.07);me.hp=Math.min(me.maxhp,me.hp+2);}
  if(g.userData.t<=0){scene.remove(g);G.gates.splice(i,1);}}
 if(!SAVE.assist||G.off||!t||t.dead||G.gateT>0||G.gates.length)return;
 const L=t.pos.distanceTo(me.pos);if(L<550||me.lock>=1)return;
 G.gateT=2.5;
 const six=t.pos.clone().addScaledVector(t.dir(),-260),p0=me.pos,p1=me.pos.clone().addScaledVector(me.dir(),Math.min(350,L*.4));
 for(let i=1;i<=4;i++){const u=i/5,q=p0.clone().multiplyScalar((1-u)*(1-u)).addScaledVector(p1,2*u*(1-u)).addScaledVector(six,u*u);
  q.y=Math.max(q.y,height(q.x,q.z)+80);
  const g=new THREE.Mesh(new THREE.TorusGeometry(17,.7,6,28),new THREE.MeshBasicMaterial({color:0x58f0b0,transparent:true,opacity:.5,fog:false}));
  g.position.copy(q);g.lookAt(i===1?p0:G.gates[G.gates.length-1].position);g.userData={t:5};scene.add(g);G.gates.push(g);}
}

/* ---------- step ---------- */
function step(dt){
 G.t+=dt;G.msgT-=dt;G.warn='';G.shake=Math.max(0,G.shake-dt*2);
 for(const j of G.jets){if(j.dead)continue;
  j.gunT-=dt;j.mslT-=dt;j.flrT-=dt;
  j.player?player(j,dt):ai(j,dt);
  j.dir(j.vel).multiplyScalar(j.sp);
  if(j.player&&G.off){j.slide=j.slide||j.vel.clone();j.slide.lerp(j.vel,Math.min(1,dt*2.2));j.pos.addScaledVector(j.slide,dt);}
  else{if(j.player)j.slide=null;j.pos.addScaledVector(j.vel,dt);}
  const gr=Math.max(height(j.pos.x,j.pos.z),0);
  if(j.pos.y<gr+12){j.pos.y=gr+16;j.p=.45;damage(j,j.player?35:200,null);boom(j.pos,false);if(j.player)say('פגעת בקרקע!');}
  if(j.player&&j.pos.y<gr+90&&j.p<0)G.warn='משוך למעלה!';
  j.roll=Math.max(0,j.roll-dt);
  j.m.rotation.set(-j.p,j.h,j.bank);
  flame(j.m,j.player?(IN.boost||IN.keys.Shift):j.sp>j.P.spd*1.02);
  /* vapour from the wingtips in hard turns */
  const hard=clamp((Math.abs(j.bank)-.55)*.9,0,.55)+(j.player&&G.off?.2:0);
  j.m.userData.tips.forEach((t,i)=>j.trails[i].push(t.clone().applyEuler(j.m.rotation).add(j.pos),hard));
  j.smoke-=dt;if(j.hp<j.maxhp*.45&&j.smoke<0){j.smoke=.05;spark(j.pos.clone().addScaledVector(j.dir(),-8),{s:3,life:1,g:9,a:.6,c:0x333333});}
 }
 /* bullets */
 const seg=V(),rel=V();
 for(let i=G.bul.length-1;i>=0;i--){const b=G.bul[i];b.t-=dt;seg.copy(b.v).multiplyScalar(dt);let hit=false;
  for(const e of G.jets){if(e.dead||e.team===b.own.team)continue;rel.copy(e.pos).sub(b.m.position);const u=clamp(rel.dot(seg)/seg.lengthSq(),0,1);
   if(rel.addScaledVector(seg,-u).length()<(e.player?6:11)){damage(e,b.own.player?8:e.player?2.2+b.own.skill*2:5,b.own);spark(e.pos,{fire:true,s:7,life:.16});if(b.own.player){G.hitT=.15;}hit=true;break;}}
  b.m.position.add(seg);
  if(hit||b.t<0||b.m.position.y<height(b.m.position.x,b.m.position.z)){scene.remove(b.m);G.bul.splice(i,1);}}
 /* missiles */
 for(let i=G.msl.length-1;i>=0;i--){const m=G.msl[i];m.t-=dt;m.sp=Math.min(m.sp+260*dt,m.own.player?520:370);const p=m.m.position;let gone=m.t<0;
  const t=m.tgt;
  if(t&&!t.dead){const to=t.pos.clone().sub(p),L=to.length();if(t.vel)to.addScaledVector(t.vel,Math.min(L/m.sp,2));to.normalize();
   const rate=(m.own.player?2.5:1.05+m.own.skill*.55)*dt,a=m.d.angleTo(to);
   if(a>1.9)m.tgt=null;else if(a>1e-3)m.d.lerp(to,Math.min(1,rate/a)).normalize();
   if(L<15+m.sp*dt){gone=true;boom(p,false);if(!t.flare)damage(t,m.own.player?75:t.player?30:60,m.own);}}
  p.addScaledVector(m.d,m.sp*dt);m.m.lookAt(p.clone().add(m.d));
  m.trail-=dt;if(m.trail<=0){m.trail=.022;const q=p.clone().addScaledVector(m.d,-3);spark(q,{s:2.4,life:1.3,g:6,a:.55,c:0xdddddd});spark(q,{fire:true,s:4,life:.07});}
  if(p.y<Math.max(height(p.x,p.z),0)){gone=true;boom(p,false);}
  if(gone){scene.remove(m.m);G.msl.splice(i,1);}}
 for(let i=G.flares.length-1;i>=0;i--){const f=G.flares[i];f.t-=dt;f.v.y-=30*dt;f.v.multiplyScalar(1-dt*.8);f.pos.addScaledVector(f.v,dt);
  spark(f.pos,{fire:true,s:4,life:.25,c:0xfff0c0});if(rnd()<.4)spark(f.pos,{s:2,life:1.2,g:4,a:.4,c:0xcccccc});if(f.t<0)G.flares.splice(i,1);}
 ers(dt);G.hitT-=dt;
 /* end */
 if(!G.done){const foes=G.jets.filter(j=>j.team&&!j.dead).length;
  if(G.me.dead||!foes){G.over+=dt;if(G.over>2.2){G.done=true;finish(!G.me.dead);}}}
}
const camPos=V(),camUp=V(0,1,0),camAt=V();
function camera(dt){const me=G.me,d=me.dir(),portrait=innerWidth<innerHeight;let want,at,fov=portrait?80:66;
 if(G.off&&me.tgt&&!me.tgt.dead){const to=me.tgt.pos.clone().sub(me.pos).normalize();want=me.pos.clone().addScaledVector(to,-70);want.y+=26;at=me.pos.clone().addScaledVector(to,90);fov+=4;}
 else{const back=G.off?55:portrait?27:21;want=me.pos.clone().addScaledVector(d,-back);want.y+=G.off?15:7;at=me.pos.clone().addScaledVector(d,60);at.y+=portrait?5:7;if(IN.boost)fov+=10;}
 const k=1-Math.exp(-dt*(G.off?4:11));
 const off=camPos.clone().sub(me.pos);off.lerp(want.sub(me.pos),me.dead?0:k);camPos.copy(me.pos).add(off);
 camPos.y=Math.max(camPos.y,height(camPos.x,camPos.z)+6,6);
 camUp.lerp(V(0,1,0).applyAxisAngle(d,G.off?0:me.bank*.35),Math.min(1,dt*5)).normalize();
 cam.position.copy(camPos);if(G.shake)cam.position.add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(G.shake));
 cam.up.copy(camUp);cam.lookAt(me.dead?me.pos:at);
 cam.fov=lerp(cam.fov,fov,Math.min(1,dt*4));cam.updateProjectionMatrix();}

/* ---------- HUD ---------- */
const hc=$('hud'),H=hc.getContext('2d');let W=0,HH=0,DPR=1;
function resize(){W=innerWidth;HH=innerHeight;DPR=Math.min(devicePixelRatio||1,2);R.setSize(W,HH,false);cam.aspect=W/HH;cam.updateProjectionMatrix();hc.width=W*DPR;hc.height=HH*DPR;}
addEventListener('resize',resize);resize();
function proj(p){const v=p.clone().applyMatrix4(cam.matrixWorldInverse);const behind=v.z>0;v.applyMatrix4(cam.projectionMatrix);return{x:(v.x+1)/2*W,y:(1-v.y)/2*HH,behind,vx:v.x,vy:v.y};}
function txt(s,x,y,size=13,col='#dff4ff',al='center'){H.font=`800 ${size}px system-ui,Arial`;H.textAlign=al;H.direction='rtl';H.lineWidth=3;H.strokeStyle='#0009';H.strokeText(s,x,y);H.fillStyle=col;H.fillText(s,x,y);}
function drawHud(){
 H.setTransform(DPR,0,0,DPR,0,0);H.clearRect(0,0,W,HH); cam.updateMatrixWorld();
 {const q=proj(cam.position.clone().addScaledVector(SUN,1000));
  if(!q.behind&&q.x>-60&&q.x<W+60&&q.y>-60&&q.y<HH+60){H.globalCompositeOperation='lighter';
   const dx=W/2-q.x,dy=HH/2-q.y;for(const [k,r0,c,al] of[[0,90,'255,220,160',.18],[.5,14,'140,200,255',.12],[.8,30,'255,180,120',.08],[1.35,48,'130,255,190',.05],[1.7,20,'255,160,220',.08]]){
    const x=q.x+dx*k,y=q.y+dy*k,g=H.createRadialGradient(x,y,0,x,y,r0);g.addColorStop(0,`rgba(${c},${al})`);g.addColorStop(1,`rgba(${c},0)`);H.fillStyle=g;H.fillRect(x-r0,y-r0,r0*2,r0*2);}
   H.globalCompositeOperation='source-over';}}
 if(!G)return;const me=G.me;
 if(!me.dead&&!G.paused&&(IN.boost||IN.keys.Shift)){H.strokeStyle='rgba(255,255,255,.28)';H.lineWidth=1.5;H.beginPath();
  for(let i=0;i<22;i++){const a=rnd(7),r0=rnd(.34,.6)*Math.max(W,HH),r1=r0+rnd(30,90);H.moveTo(W/2+Math.cos(a)*r0,HH/2+Math.sin(a)*r0);H.lineTo(W/2+Math.cos(a)*r1,HH/2+Math.sin(a)*r1);}H.stroke();}
 cam.updateMatrixWorld();
 for(const e of G.jets){if(e===me||e.dead)continue;const q=proj(e.pos),sel=e===me.tgt,col=e.team?(e.ace?'#ffb340':'#ff5a48'):'#5ab6ff';
  const on=!q.behind&&q.x>0&&q.x<W&&q.y>0&&q.y<HH;
  if(on){const s=sel?19:12;H.strokeStyle=col;H.lineWidth=sel?2.4:1.4;
   if(e.team){H.strokeRect(q.x-s,q.y-s,s*2,s*2);}else{H.beginPath();H.moveTo(q.x,q.y-s-4);H.lineTo(q.x-5,q.y-s-12);H.lineTo(q.x+5,q.y-s-12);H.closePath();H.stroke();}
   if(sel){H.fillStyle='#0008';H.fillRect(q.x-s,q.y+s+4,s*2,4);H.fillStyle=col;H.fillRect(q.x-s,q.y+s+4,s*2*e.hp/e.maxhp,4);
    txt(Math.round(e.pos.distanceTo(me.pos))+' מ׳'+(e.ace?' · אס':''),q.x,q.y+s+21,11,col);
    if(me.lock>0){const r=s+8+(1-me.lock)*34;H.strokeStyle=me.lock>=1?'#ff2e2e':'#ffe27a';H.lineWidth=2.5;H.beginPath();H.moveTo(q.x,q.y-r);H.lineTo(q.x+r,q.y);H.lineTo(q.x,q.y+r);H.lineTo(q.x-r,q.y);H.closePath();H.stroke();if(me.lock>=1)txt('נעול',q.x,q.y-r-6,13,'#ff6a5a');}
    /* lead marker */
    const L=e.pos.distanceTo(me.pos);if(L<900){const l=proj(e.pos.clone().addScaledVector(e.vel,L/1100));if(!l.behind){H.strokeStyle='#fff';H.lineWidth=1.5;H.beginPath();H.arc(l.x,l.y,5,0,7);H.stroke();}}}
  }else if(e.team||sel){let dx=q.vx,dy=-q.vy;if(q.behind){dx=-dx;dy=-dy;}const a=Math.atan2(dy,dx),rx=W/2-26,ry=HH/2-70,k=Math.min(rx/Math.abs(Math.cos(a)||1e-6),ry/Math.abs(Math.sin(a)||1e-6));
   H.save();H.translate(W/2+Math.cos(a)*k,HH/2+Math.sin(a)*k);H.rotate(a);H.fillStyle=col;const s=sel?14:9;H.beginPath();H.moveTo(s,0);H.lineTo(-s*.7,-s*.7);H.lineTo(-s*.7,s*.7);H.fill();H.restore();}
 }
 /* gun sight */
 const sight=proj(me.pos.clone().addScaledVector(me.dir(),420));
 if(!sight.behind&&!me.dead){H.strokeStyle=G.hitT>0?'#ff5040':'#8fffc4';H.lineWidth=1.6;H.beginPath();H.arc(sight.x,sight.y,15,0,7);for(let a=0;a<4;a++){const c=Math.cos(a*1.5708),s=Math.sin(a*1.5708);H.moveTo(sight.x+c*15,sight.y+s*15);H.lineTo(sight.x+c*23,sight.y+s*23);}H.stroke();H.fillStyle=H.strokeStyle;H.fillRect(sight.x-1,sight.y-1,2,2);}
 /* status */
 const top=Math.max(10,parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sat'))||10);
 const bar=(x,y,w,v,c)=>{H.fillStyle='#0008';H.fillRect(x,y,w,8);H.fillStyle=c;H.fillRect(x,y,w*clamp(v,0,1),8);H.strokeStyle='#fff6';H.lineWidth=1;H.strokeRect(x,y,w,8);};
 const bw=Math.min(150,W*.34),hp=me.hp/me.maxhp;
 txt('שריון',W-12,top+40,11,'#dff4ff','right');bar(W-12-bw,top+46,bw,hp,hp>.5?'#5fe08a':hp>.25?'#ffc44a':'#ff4a3a');
 txt('טילים '+me.msl+'  ·  נורים '+me.flr,W-12,top+72,13,'#dff4ff','right');
 txt(Math.round(me.sp*3.6)+' קמ״ש',W-12,top+92,12,'#8fffc4','right');txt('גובה '+Math.max(0,Math.round(me.pos.y))+' מ׳',W-12,top+110,12,'#8fffc4','right');
 /* radar */
 const rr=Math.min(52,W*.13),cx=rr+12,cy=top+36+rr;
 H.fillStyle='#061420bb';H.strokeStyle='#7fd4ff66';H.lineWidth=1.5;H.beginPath();H.arc(cx,cy,rr,0,7);H.fill();H.stroke();H.beginPath();H.arc(cx,cy,rr/2,0,7);H.stroke();
 const dot=(p,c,r)=>{const dx=p.x-me.pos.x,dz=p.z-me.pos.z,s=Math.sin(me.h),co=Math.cos(me.h);let fx=dx*s+dz*co,lx=dx*co-dz*s;let x=-lx/2200*rr,y=-fx/2200*rr;const L=Math.hypot(x,y);if(L>rr-3){x*=(rr-3)/L;y*=(rr-3)/L;}H.fillStyle=c;H.beginPath();H.arc(cx+x,cy+y,r,0,7);H.fill();};
 for(const e of G.jets)if(e!==me&&!e.dead)dot(e.pos,e.team?(e.ace?'#ffb340':'#ff5a48'):'#5ab6ff',e===me.tgt?4:3);
 for(const m of G.msl)if(m.tgt===me)dot(m.m.position,'#fff',2.5);
 H.fillStyle='#fff';H.beginPath();H.moveTo(cx,cy-6);H.lineTo(cx-4,cy+4);H.lineTo(cx+4,cy+4);H.fill();
 txt('אויבים '+G.jets.filter(j=>j.team&&!j.dead).length,cx,cy+rr+17,12);
 /* missile warning + assist arrow */
 const inc=G.msl.find(m=>m.tgt===me);
 if(inc&&!me.dead){const L=inc.m.position.distanceTo(me.pos);if((G.t*8|0)%2)txt('⚠ טיל '+Math.round(L)+' מ׳',W/2,HH*.27,19,'#ff4a3a');
  if((G.t*(L<400?10:4)|0)!==G.bp){G.bp=G.t*(L<400?10:4)|0;sfx.beep(620,.05,.09);}
  if(SAVE.assist){const to=inc.m.position.clone().sub(me.pos),side=to.x*Math.cos(me.h)-to.z*Math.sin(me.h); /* >0 = missile on the left */
   txt(side>0?'שבור שמאלה ◀':'▶ שבור ימינה',W/2,HH*.27+28,17,'#8fffc4');}}
 if(G.warn)txt(G.warn,W/2,HH*.34,17,'#ffc44a');
 if(G.msgT>0)txt(G.msg,W/2,top+(W<HH?190:70),16,'#fff');
 if(G.off)txt('מצב תמרון · העזרה כבויה',W/2,HH*.78,13,'#ffc44a');
 if(G.t<9&&!stick.on&&!IN.used){txt('גרור בצד שמאל כדי לטוס',W*(W<HH?.5:.25),HH*(W<HH?.72:.66),14);}
 if(stick.on){H.strokeStyle='#ffffff66';H.lineWidth=2;H.beginPath();H.arc(stick.x0,stick.y0,56,0,7);H.stroke();H.fillStyle='#9fe0ff99';H.beginPath();H.arc(stick.x0+IN.x*56,stick.y0-IN.y*56,24,0,7);H.fill();}
}

/* ---------- input ---------- */
const stick={on:false,id:null,x0:0,y0:0};
$('touch').addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON'||e.clientX>innerWidth*.6||stick.on)return;IN.used=true;stick.on=true;stick.id=e.pointerId;stick.x0=e.clientX;stick.y0=e.clientY;try{$('touch').setPointerCapture(e.pointerId)}catch(_){}});
$('touch').addEventListener('pointermove',e=>{if(e.pointerId!==stick.id)return;let x=(e.clientX-stick.x0)/56,y=(stick.y0-e.clientY)/56;const L=Math.hypot(x,y);if(L>1){x/=L;y/=L;}IN.x=x;IN.y=y;});
const drop=e=>{if(e.pointerId===stick.id){stick.on=false;stick.id=null;IN.x=IN.y=0;}};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
function hold(id,key){const b=$(id);const set=v=>e=>{e.preventDefault();IN[key]=v;b.classList.toggle('on',v);if(v)try{b.setPointerCapture(e.pointerId)}catch(_){}};
 b.addEventListener('pointerdown',set(true));b.addEventListener('pointerup',set(false));b.addEventListener('pointercancel',set(false));b.addEventListener('lostpointercapture',set(false));}
hold('bFire','fire');hold('bBoost','boost');hold('bBrake','brake');
const tap=(id,fn)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(G&&!G.done&&!G.me.dead)fn();});
function missileBtn(){const me=G.me;if(!me.msl)return say('אין טילים');if(me.lock<1)return say('אין נעילה · כוון אל המטרה');fireMissile(me,me.tgt);}
function offBtn(){G.off=!G.off;$('bOff').classList.toggle('on',G.off);say(G.off?'תמרון: פניות חדות, המטוס מחליק':'חזרה לטיסה רגילה');}
function tgtBtn(){const me=G.me,l=G.jets.filter(e=>e.team&&!e.dead).sort((a,b)=>a.pos.distanceTo(me.pos)-b.pos.distanceTo(me.pos));if(!l.length)return;me.tgt=l[(l.indexOf(me.tgt)+1)%l.length];me.lock=0;G.gateT=0;}
function wingBtn(){G.wing=G.wing==='attack'?'cover':'attack';for(const j of G.jets)j.think=0;say(G.wing==='attack'?'צוות: תקפו את האויב':'צוות: תחפו עליי');}
tap('bMsl',missileBtn);tap('bFlr',()=>dropFlares(G.me));tap('bOff',offBtn);tap('bTgt',tgtBtn);tap('bWing',wingBtn);
$('bPause').addEventListener('pointerdown',e=>{e.preventDefault();if(G&&!G.done){G.paused=true;pauseMenu();}});
addEventListener('keydown',e=>{IN.keys[e.key]=true;if(!G||G.done||e.repeat)return;if(e.key==='x')missileBtn();if(e.key==='c')dropFlares(G.me);if(e.key==='v')offBtn();if(e.key==='t')tgtBtn();});
addEventListener('keyup',e=>{IN.keys[e.key]=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.done&&!G.paused){G.paused=true;pauseMenu();}});
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- menus ---------- */
function show(html){$('menu').innerHTML='<div class="box">'+html+'</div>';$('menu').style.display='block';$('menu').scrollTop=0;$('touch').style.display='none';IN.fire=IN.boost=IN.brake=false;IN.x=IN.y=0;stick.on=false;stick.id=null;sfx.engine(false,0);}
function click(sel,fn){$('menu').querySelectorAll(sel).forEach(b=>b.onclick=()=>{sfx.init();fn(b);});}
function home(){
 endScene();hangar();
 show(`<h1>שליטי השמיים</h1><p>קרבות מטוסים מעל החוף</p><div class="sp"></div>
 <div class="row">${PLANES.map((p,i)=>`<button class="plane ${i===SAVE.plane?'on':''}" data-p="${i}">${p.name}<small>${p.desc}<br>טילים ${p.msl*2} · שריון ${p.hp}</small></button>`).join('')}</div>
 <div class="card"><h2>קמפיין</h2><p>15 משימות. כל ניצחון פותח את הבאה.</p><div class="grid">${MISSIONS.map((m,i)=>`<button data-m="${i}" ${i>=SAVE.open?'disabled':''} class="${i===SAVE.open-1?'on':''}">${i+1}</button>`).join('')}</div></div>
 <div class="card"><h2>קרב חופשי</h2><div class="row">${[1,2,4,6].map(n=>`<button data-f="${n}">${n} על ${n}</button>`).join('')}</div></div>
 <div class="row"><button data-a>עזרת טיסה: ${SAVE.assist?'פועלת':'כבויה'}</button><button data-i>גובה: ${SAVE.inv?'גרירה למטה = עלייה':'גרירה למעלה = עלייה'}</button><button data-s>צליל: ${SAVE.mute?'כבוי':'פועל'}</button></div>
 <div class="card" style="text-align:right"><p><b>איך משחקים</b><br>גוררים בצד שמאל כדי לטוס. מחזיקים את המטרה מול המטוס עד שכתוב "נעול" ואז יורים טיל. כשטיל רודף אחריך לוחצים "נורים". "תמרון" מכבה את העזרה ונותן פניות חדות. טיסה דרך הטבעות הירוקות מביאה אותך מאחורי האויב ומתקנת קצת שריון.</p></div>
 <p style="opacity:.6;font-size:11px">דגמי המטוסים מפרויקט FlightGear, ברישיון GPL · <a style="color:#9fd8ff" href="models/CREDITS.txt">קרדיטים</a></p>`);
 click('[data-p]',b=>{SAVE.plane=+b.dataset.p;save();const s=$('menu').scrollTop;home();$('menu').scrollTop=s;});
 click('[data-m]',b=>brief(+b.dataset.m));click('[data-f]',b=>{clearHangar();startGame('free',+b.dataset.f);});
 click('[data-a]',()=>{SAVE.assist=!SAVE.assist;save();home();});click('[data-i]',()=>{SAVE.inv=!SAVE.inv;save();home();});click('[data-s]',()=>{sfx.mute();home();});
}
function brief(i){const [n,e,a,s,ac]=MISSIONS[i];
 show(`<div class="sp"></div><div class="card"><h2>משימה ${i+1}: ${n}</h2><p>אויבים: ${e}${ac?` (מהם ${ac===1?'אס אחד':ac+' אסים'})`:''}<br>בצוות שלך: ${a?a+' מטוסים':'אתה לבד'}<br>רמה: ${s<.3?'קלה':s<.6?'בינונית':s<.8?'קשה':'קשה מאוד'}</p></div><button class="go" data-go>המראה</button><button data-b>חזרה</button>`);
 click('[data-go]',()=>{clearHangar();startGame('camp',i);});click('[data-b]',home);}
function pauseMenu(){show(`<div class="sp"></div><h2>הפסקה</h2><button class="go" data-c>המשך</button><button data-r>מההתחלה</button><button data-a>עזרת טיסה: ${SAVE.assist?'פועלת':'כבויה'}</button><button data-s>צליל: ${SAVE.mute?'כבוי':'פועל'}</button><button data-b>לתפריט</button>`);
 click('[data-c]',()=>{G.paused=false;$('menu').style.display='none';$('touch').style.display='block';});
 click('[data-r]',()=>startGame(G.mode,G.idx));click('[data-b]',home);click('[data-a]',()=>{SAVE.assist=!SAVE.assist;save();pauseMenu();});click('[data-s]',()=>{sfx.mute();pauseMenu();});}
function finish(won){
 if(won&&G.mode==='camp'&&G.idx+2>SAVE.open){SAVE.open=Math.min(MISSIONS.length,G.idx+2);save();}
 const next=G.mode==='camp'&&won&&G.idx+1<MISSIONS.length,m=Math.floor(G.t/60),s=String(Math.floor(G.t%60)).padStart(2,'0');
 show(`<div class="sp"></div><div class="card"><h2>${won?'ניצחון!':'המטוס שלך הופל'}</h2><p>הפלות שלך: ${G.kills}<br>זמן: ${m}:${s}<br>טבעות: ${G.rings}${won&&G.mode==='camp'&&!next?'<br>סיימת את כל הקמפיין. אתה שליט השמיים.':''}</p></div>
 ${next?'<button class="go" data-n>המשימה הבאה</button>':''}<button class="${next?'':'go'}" data-r>שוב</button><button data-b>לתפריט</button>`);
 click('[data-n]',()=>brief(G.idx+1));click('[data-r]',()=>startGame(G.mode,G.idx));click('[data-b]',home);
}
/* menu backdrop: the chosen jet turning over the coast */
let H3=null;
function clearHangar(){if(H3){scene.remove(H3);H3=null;}}
function hangar(){clearHangar();H3=makeJet(SAVE.plane,0);flame(H3,false);H3.position.set(250,520,0);scene.add(H3);}

/* ---------- loop ---------- */
let last=performance.now(),mt=0;
function frame(dt){
 if(G){if(!G.paused&&!G.done){step(dt);camera(dt);sfx.engine(true,G.me.sp,IN.boost);}else if(G.done){stepFx(0);}
  if(!G.paused)stepFx(dt);}
 else if(H3){mt+=dt;const a=mt*.25+2.4,portrait=innerWidth<innerHeight,D=portrait?31:23;cam.fov=portrait?62:50;cam.updateProjectionMatrix();
  cam.position.set(250+Math.sin(a)*D,527,Math.cos(a)*D);cam.up.copy(UP);cam.lookAt(250,portrait?512:515,0);H3.rotation.z=Math.sin(mt*.7)*.12;stepFx(dt);flame(H3,false);}
 TIME.value+=dt;
 sky.position.copy(cam.position);R.render(scene,cam);drawHud();}
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!window.STOP)frame(dt);requestAnimationFrame(loop);}
$('menu').innerHTML='<div class="box"><div class="sp"></div><h2 id="ld">טוען מטוסים…</h2></div>';
loadModels(R,ENV,k=>{const e=$('ld');if(e)e.textContent='טוען מטוסים… '+Math.round(k*100)+'%';})
 .then(()=>{home();requestAnimationFrame(loop);})
 .catch(()=>{$('menu').innerHTML='<div class="box"><div class="sp"></div><h2>הטעינה נכשלה</h2><button class="go" onclick="location.reload()">לנסות שוב</button></div>';});
