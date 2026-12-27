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
  gun(){burst(1500,.07,.28,'bandpass')},drop(){burst(260,.25,.35)},msl(){burst(900,.9,.4)},boom(d,big){burst(big?420:700,big?1.4:.4,clamp((big?1:.5)*(1-d/2600),.03,1))},
  mute(){SAVE.mute=!SAVE.mute;save();if(master)master.gain.value=SAVE.mute?0:.6;}};})();

function boom(pos,big){explode(pos,big);sfx.boom(pos.distanceTo(cam.position),big);}

/* ---------- game state ---------- */
let G=null;
const bulletGeo=new THREE.BoxGeometry(.35,.35,11);
const bulletMat=[new THREE.MeshBasicMaterial({color:0xfff2a0}),new THREE.MeshBasicMaterial({color:0xff7a50})];
const mslGeo=(()=>{const g=new THREE.CylinderGeometry(.22,.22,3.2,8);g.rotateX(Math.PI/2);return g;})();

class Jet{
 constructor(type,team,skill,isPlayer){const P=PLANES[type];this.P=P;this.type=type;this.team=team;this.skill=skill;this.player=isPlayer;
  this.m=makeJet(type,team&&type===SAVE.plane);scene.add(this.m);this.pos=this.m.position;this.vel=V();
  this.h=0;this.p=0;this.ammo=isPlayer?loadout(P,'air'):null;this.agm=P.agm;this.sel='ir';this.stores={rad:[],ir:[],agm:[],bomb:[]};this.ix=0;this.iy=0;this.bombT=0;this.bank=0;this.roll=0;this.sp=P.spd;
  this.hp=this.maxhp=isPlayer?P.hp*1.6:P.hp*(team?.55+skill*.35:.9);
  this.trails=[new Trail(),new Trail()];this.msl=4;this.flr=isPlayer?8:3;this.gunT=0;this.mslT=rnd(3,7);this.flrT=0;this.lock=0;this.tgt=null;this.dead=false;this.think=0;this.evade=0;this.evDir=1;this.smoke=0;}
 dir(out=V()){const c=Math.cos(this.p);return out.set(Math.sin(this.h)*c,Math.sin(this.p),Math.cos(this.h)*c);}
}

/* air: enemy jets · ace: how many of them are aces · na: wingmen · g: ground targets to destroy */
const MISSIONS=[
 {n:'טיסת בכורה',air:['mig15'],sk:.1},
 {n:'זוג חודר',air:['mig21','mig15'],sk:.15},
 {n:'בן זוג',air:['mig21','mig21','mig15'],na:1,sk:.2},
 {n:'תקיפה ראשונה',g:[['truck',5]],zone:'north',sk:.2},
 {n:'שמיים מעל החוף',air:['mig29','mig21','mig29'],na:1,sk:.3},
 {n:'מצוד שיירה',g:[['truck',5],['tank',3],['aaa',1]],zone:'convoy',na:1,sk:.3},
 {n:'האס האדום',air:['su27'],ace:1,sk:.9},
 {n:'שיתוק הנ״מ',g:[['radar',1],['sam',2],['aaa',2]],zone:'plain',na:1,sk:.35},
 {n:'שדה התעופה',g:[['parked',5],['fuel',2],['aaa',3]],zone:'airfield',air:['mig29','mig29'],na:1,sk:.4},
 {n:'הגנה על העיר',air:['su25','su25','su25','mig29','mig29'],na:2,sk:.4},
 {n:'אוגדת שריון',g:[['tank',9],['aaa',2],['sam',1]],zone:'north',na:1,sk:.45},
 {n:'קרב ימי',g:[['ship',3]],zone:'sea',air:['mig29','mig29'],na:2,sk:.45},
 {n:'רביעייה מול רביעייה',air:['mig29','su27','mig29','su27'],na:3,sk:.5},
 {n:'מתחת למכ״ם',g:[['radar',1],['sam',3],['aaa',3]],zone:'base',sk:.5},
 {n:'לבד מול שלושה',air:['su27','su33','su27'],sk:.6},
 {n:'הבונקר',g:[['hq',1],['bunker',3],['sam',2],['aaa',3]],zone:'plain',air:['su27','su27'],na:2,sk:.55},
 {n:'האס והמלווים',air:['su35','mig29','mig29','su33'],ace:1,na:1,sk:.6},
 {n:'צי האויב',g:[['ship',5]],zone:'sea',air:['su33','su33','su33'],na:3,sk:.6},
 {n:'נחיל',air:['mig21','mig29','su25','mig29','su27','mig21','su27'],na:3,sk:.55},
 {n:'מערך משולב',g:[['radar',2],['sam',3],['aaa',4],['hq',1]],zone:'base',air:['su35','su35'],na:2,sk:.65},
 {n:'חמקנים',air:['su57','su57','su35'],ace:2,na:2,sk:.65},
 {n:'כנפיים הפוכות',air:['su47','su35','su35','su33'],ace:1,na:2,sk:.7},
 {n:'המבצע הגדול',g:[['hq',1],['fuel',3],['sam',3],['aaa',4],['tank',5]],zone:'north',air:['su57','su35','su33','su27'],ace:1,na:3,sk:.75},
 {n:'שליט השמיים',air:['su57','su47','su35','su35'],ace:2,na:2,sk:.9},
];
const RU=['mig29','su27','mig21','su33','su25','su35','su57','su47'],WEST=['f16','f15','f35','f22','ef2000','m2000','f14','viggen'];
function freeMission(mode,n){
 const air=[...Array(mode==='free'?n:2)].map(()=>RU[rnd(RU.length)|0]);
 if(mode==='free')return{n:'קרב חופשי',air,na:n-1,sk:.55};
 const sites=[[['radar',1],['sam',2],['aaa',3],['tank',4]],[['parked',6],['fuel',3],['aaa',3],['sam',1]],[['ship',4]],[['hq',1],['bunker',2],['sam',2],['aaa',3],['truck',4]],[['truck',6],['tank',4],['aaa',2]]];
 const zones=['north','airfield','sea','plain','convoy'],i=n;
 return{n:'תקיפה חופשית',g:sites[i],zone:zones[i],air,na:2,sk:.5};}
function keysFor(M){const me=PLANES[SAVE.plane],list=[PI_[me.key]];
 const pool=(me.grp==='ru'?['su27','mig29','su35','su33']:WEST).filter(k=>k!==me.key);
 for(let i=0;i<(M.na||0);i++)list.push(PI_[pool[(SAVE.plane+i)%pool.length]]);
 return{wing:list.slice(1),foes:(M.air||[]).map(k=>PI_[k]),keys:[...new Set([...list,...(M.air||[]).map(k=>PI_[k])].map(i=>PLANES[i].key).concat((M.g||[]).some(x=>x[0]==='parked')?['mig29']:[]))]};}

function loading(keys,then){
 if(keys.every(k=>MODELS[k]))return false;
 show('<div class="sp"></div><h2 id="ld">טוען מטוסים…</h2>');
 loadModels(R,ENV,keys,k=>{const e=$('ld');if(e)e.textContent='טוען מטוסים… '+Math.round(k*100)+'%';}).then(then)
  .catch(()=>{show('<div class="sp"></div><h2>הטעינה נכשלה</h2><button class="go" data-b>לתפריט</button>');click('[data-b]',home);});
 return true;}
function startGame(mode,idx){
 const M=mode==='camp'?MISSIONS[idx]:freeMission(mode,idx),K=keysFor(M);
 if(loading(K.keys,()=>startGame(mode,idx)))return;
 endScene();clearHangar();wSig='';
 G={mode,idx,M,sk:M.sk,name:M.n,t:0,jets:[],gnd:[],bombs:[],bul:[],msl:[],flares:[],gates:[],over:0,done:false,paused:false,kills:0,gkills:0,msg:'',msgT:0,off:false,wing:'attack',shake:0,gateT:0,rings:0,hitT:0};
 const me=new Jet(SAVE.plane,0,.8,true);G.me=me;G.jets.push(me);
 me.ammo=loadout(me.P,missionKind(M));G.load=Object.assign({},me.ammo);dressJet(me);me.sel=WKEYS.find(w=>me.ammo[w]>0)||'ir';
 let sx=150,sz=-1500,ax=150,az=900;
 if(M.g){G.gnd=M.zone==='convoy'?spawnConvoy(M.g):spawnGround(M.g,M.zone);
  const c=V();for(const u of G.gnd)c.add(u.pos);c.multiplyScalar(1/G.gnd.length);ax=c.x;az=c.z;
  sx=clamp(ax-2500,-2600,2600);sz=clamp(az+(az>0?-1500:1500),-3000,3000);if(M.zone==='sea'){sx=ax+2300;}}
 const h0=Math.atan2(ax-sx,az-sz),fx=Math.sin(h0),fz=Math.cos(h0);
 me.pos.set(sx,Math.max(650,height(sx,sz)+450),sz);me.h=h0;me.thr=.6;setThr(.6);
 K.wing.forEach((t,i)=>{const j=new Jet(t,0,.55,false),side=i%2?1:-1;j.pos.set(sx+fz*side*(70+40*i)-fx*(50+30*i),me.pos.y+rnd(-30,60),sz-fx*side*(70+40*i)-fz*(50+30*i));j.h=h0;G.jets.push(j);});
 K.foes.forEach((t,i)=>{const ace=i<(M.ace||0);const j=new Jet(t,1,ace?.95:M.sk,false);j.ace=ace;if(ace){j.hp=j.maxhp=220;j.msl=8;j.flr=8;}
  const d=M.g?3300:2100+rnd(0,700);j.pos.set(sx+fx*d+rnd(-600,600),Math.max(650+rnd(-120,260),height(sx+fx*d,sz+fz*d)+500),sz+fz*d+rnd(-300,300));j.h=h0+Math.PI;G.jets.push(j);});
 camPos.set(me.pos.x-fx*34,me.pos.y+9,me.pos.z-fz*34);camUp.copy(UP);
 say(name0(M));
 $('menu').style.display='none';$('touch').style.display='block';$('bWing').style.display=K.wing.length?'':'none';$('bOff').classList.remove('on');
}
const name0=M=>M.n+' · '+(M.g?'השמד את '+M.g.reduce((a,[,n])=>a+n,0)+' המטרות בקרקע':'הפל '+M.air.length+(M.air.length>1?' מטוסים':' מטוס'));
function endScene(){if(!G)return;clearEffects();for(const j of G.jets){scene.remove(j.m);if(j.sh)scene.remove(j.sh);j.trails.forEach(t=>t.free());}for(const u of G.gnd)u.free();for(const b of G.bombs)scene.remove(b.m);for(const b of G.bul)scene.remove(b.m);for(const m of G.msl)scene.remove(m.m);for(const g of G.gates)scene.remove(g);G=null;}
function say(t){if(!G)return;G.msg=t;G.msgT=3;}
/* ---------- weapons ---------- */
function fireGun(j){if(j.gunT>0)return;j.gunT=j.player?.085:.14;
 const d=j.dir();
 /* gentle aim assist */
 let best=null,ba=j.player?.085:.03;for(const e of G.jets.concat(j.player?G.gnd:[])){if(e.team===j.team||e.dead)continue;const r=e.pos.clone().sub(j.pos),L=r.length();if(L>850)continue;
  r.copy(e.pos).addScaledVector(e.vel,L/1100).sub(j.pos).normalize();const a=r.angleTo(d);if(a<ba){ba=a;best=r;}}
 if(best)d.copy(best);
 d.x+=rnd(-.008,.008);d.y+=rnd(-.008,.008);d.z+=rnd(-.008,.008);d.normalize();
 if(j.player){const q=j.pos.clone().addScaledVector(d,9);q.y-=.4;spark(q,{tex:'glow',s:rnd(2,3.6),life:.045,v:j.vel});}
 const m=new THREE.Mesh(bulletGeo,bulletMat[j.team]);m.position.copy(j.pos).addScaledVector(d,13);m.position.y-=.5;m.lookAt(m.position.clone().add(d));scene.add(m);
 G.bul.push({m,v:d.multiplyScalar(1100),t:.9,own:j});
 if(j.player||(G.t*10|0)%2===0&&j.pos.distanceTo(cam.position)<500)sfx.gun();}
function fireMissile(j,tgt,kind){
 if(!kind)kind=tgt&&tgt.ground?'agm':j.pos.distanceTo(tgt.pos)>1100?'rad':'ir';
 if(j.mslT>0)return false;
 if(j.player){if(j.ammo[kind]<=0)return false;}else if(tgt.ground){if(j.agm<=0)return false;j.agm--;}else{if(j.msl<=0)return false;j.msl--;}
 const m=mkWeapon(kind);m.position.copy(j.player?launchPoint(j,kind):j.pos.clone().add(V(0,-1.6,0)));if(j.player)j.ammo[kind]--;
 j.mslT=j.player?.6:rnd(7,13)*(1.4-j.skill*.6);
 const d=j.dir();scene.add(m);m.lookAt(m.position.clone().add(d));
 G.msl.push({m,d,sp:j.sp,t:kind==='ir'?7:10,own:j,tgt,trail:0,kind,age:0,agm:kind==='agm',smoke:null});
 if(tgt&&tgt.player){say(kind==='rad'?'טיל מכ״ם בדרך! שבור ופזר נורים':'טיל חום בדרך! שחרר נורים');}
 if(j.player)sfx.msl();return true;}
function dropFlares(j){if(j.flr<=0||j.flrT>0)return;j.flr--;j.flrT=1.1;
 const d=j.dir();for(let i=0;i<9;i++){const f={pos:j.pos.clone(),v:d.clone().multiplyScalar(j.sp*.35).add(V(rnd(-38,38),rnd(-48,8),rnd(-38,38))),t:2.4,smoke:new Smoke(0xd8d4cc,.3,1.3,36)};G.flares.push(f);}
 for(const m of G.msl)if(m.tgt===j){const radar=m.kind==='rad'||m.sam;/* flares and chaff: heat seekers are fooled far more easily */
   if(Math.random()<(j.player?(radar?.65:.92):radar?.18+j.skill*.2:.45+j.skill*.3))m.tgt={flare:true,pos:G.flares[G.flares.length-1].pos,dead:false};}}
function damage(j,n,by){if(j.dead||G.done)return;j.hp-=n;
 if(j.ground){if(j.hp<=0){j.kill();if(by&&by.team===0){if(by.player){G.gkills++;say(j.K.name+' הושמד'+(j.kind==='sam'||j.kind==='parked'?'':''));}else say('הצוות השמיד '+j.K.name);}}return;}
 if(j.player){G.shake=Math.min(1,G.shake+n/30);if(navigator.vibrate&&n>10)navigator.vibrate(60);}
 if(j.hp<=0){kill(j,by?'shot':'crash');
  if(by&&by.player){G.kills++;say(j.ace?'הפלת את האס!':j.team?'מטוס אויב הופל!':'אש על כוחותינו');}
  else if(!j.player)say(j.team?'בן הזוג הפיל אויב':'איבדנו מטוס מהצוות');}}
/* shot down: the burning jet spins down; a crash explodes on the spot */
function kill(j,how){j.dead=true;j.hp=0;j.how=how;j.trails.forEach(t=>t.m.visible=false);if(j.sh)j.sh.visible=false;
 j.dir(j.vel).multiplyScalar(j.sp);boom(j.pos,true);debris(j.pos,j.vel,16);
 if(how==='shot'&&Math.random()<.75)wreck(j);else{j.m.visible=false;if(j.pos.y<surfaceAt(j.pos.x,j.pos.z)+25)impactFx(j.pos,true);}
 if(j.player){G.shake=1.6;if(navigator.vibrate)navigator.vibrate([200,60,300]);}}
function crash(j,how,text){if(j.dead||G.done)return;kill(j,how);if(j.player)say(text);else if(!j.team)say('איבדנו מטוס מהצוות');else say('מטוס אויב התרסק');}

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
 {const o=G.jets.find(o=>o!==j&&!o.dead&&o.pos.distanceToSquared(j.pos)<150*150&&j.dir().dot(o.pos.clone().sub(j.pos))>0);
  if(o){const away=j.pos.clone().sub(o.pos).setLength(250).add(j.pos).add(j.dir().multiplyScalar(150));away.y+=o.pos.y>j.pos.y?-60:110;steer(j,away,rate*2.2,dt);j.sp=lerp(j.sp,j.P.spd,dt);return;}}
 if(j.team===0&&G.gnd.length){j.gT=(j.gT===undefined?rnd(6,12):j.gT-dt);
  if(j.gT<0){const u=G.gnd.filter(u=>!u.dead&&u.pos.distanceTo(j.pos)<1900);if(u.length&&j.agm>0){j.mslT=0;fireMissile(j,u[rnd(u.length)|0]);j.gT=rnd(14,24);}else j.gT=3;}
  if(!j.tgt||j.tgt.dead){const u=G.gnd.find(u=>!u.dead);if(u&&G.wing==='attack'){const d=u.pos.distanceTo(j.pos);j.lock=0;
    steer(j,V(u.pos.x,u.y+320,u.pos.z),rate,dt);if(d<600){j.evade=2;j.evDir=Math.random()<.5?1:-1;}}}}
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
const foes=()=>G.jets.filter(e=>e.team&&!e.dead).concat(G.gnd.filter(u=>!u.dead));
function threat(me){return G.jets.filter(e=>e.team&&!e.dead).sort((a,b)=>a.pos.distanceTo(me.pos)-b.pos.distanceTo(me.pos))[0];}

/* ---------- player ---------- */
const IN={x:0,y:0,fire:false,boost:false,brake:false,keys:{}};
function player(j,dt){
 let x=IN.x,y=IN.y;const k=IN.keys;
 if(k.ArrowLeft)x=-1;if(k.ArrowRight)x=1;if(k.ArrowUp)y=1;if(k.ArrowDown)y=-1;
 if(SAVE.inv)y=-y;
 const boost=IN.boost||k.Shift;
 if(k.w)setThr(j.thr+dt*.6);if(k.s)setThr(j.thr-dt*.6);
 /* the airframe has weight: stick movements build up and die away */
 j.ix=lerp(j.ix,x,Math.min(1,dt*6));j.iy=lerp(j.iy,y,Math.min(1,dt*6));x=j.ix;const rawY=y;y=j.iy;
 let rate=j.P.turn*clamp(1+(1-j.sp/j.P.spd)*.55,.82,1.32)*(G.off?1.75:1);
 j.h-=x*Math.abs(x)*.35*rate*dt+x*.65*rate*dt;
 j.p+=y*rate*.85*dt;
 if(!rawY&&!G.off)j.p*=1-dt*.5;
 j.p=clamp(j.p,-1.35,1.35);
 j.bank=lerp(j.bank,x*1.45,Math.min(1,dt*5));
 let want=j.P.spd*(boost?1.55:thrMul(j.thr));
 if(G.off){want*=1-Math.min(.35,Math.abs(x)*.2+Math.abs(y)*.2);want-=Math.sin(j.p)*55;}
 j.sp=lerp(j.sp,want,dt*(G.off?.7:1.1));
 /* stay in the arena */
 if(Math.hypot(j.pos.x,j.pos.z)>ARENA+400){const th=Math.atan2(-j.pos.x,-j.pos.z);j.h+=clamp(ang(th-j.h),-1,1)*dt*1.4;G.warn='חוזרים לאזור הקרב';}
 if(j.pos.y>2400)j.p=Math.min(j.p,-.1);
 /* targeting */
 const d=j.dir();
 if(!j.tgt||j.tgt.dead){let b=null,bs=1e9;for(const e of foes()){const r=e.pos.clone().sub(j.pos);const s=d.angleTo(r)*900+r.length()*.4;if(s<bs){bs=s;b=e;}}j.tgt=b;j.lock=0;}
 if(j.tgt!==j.lastTgt){autoSelect(j);j.lastTgt=j.tgt;}
 const w=WPN[j.sel];
 if(j.tgt&&j.sel!=='bomb'&&fits(j.sel,j.tgt)&&j.ammo[j.sel]>0){const r=j.tgt.pos.clone().sub(j.pos),L=r.length(),a=d.angleTo(r);
  const was=j.lock>=1;
  /* a heat seeker sees much further into a hot exhaust */
  const range=w.range*(j.sel==='ir'&&j.tgt.dir&&j.tgt.dir().dot(d)>.6?1.45:1);
  if(a<(G.off?.75:w.cone)&&L<range){j.lock=Math.min(1,j.lock+dt/w.lockT);if(j.lock<1&&(G.t*6|0)!==((G.t-dt)*6|0))sfx.beep(j.sel==='ir'?420+j.lock*500:900,j.sel==='ir'?.12:.04,.06);if(!was&&j.lock>=1)sfx.beep(1500,.25);}
  else j.lock=Math.max(0,j.lock-dt*2);}
 else j.lock=0;
 if(IN.fire||k[' '])fireGun(j);
 if(k.b)dropBomb(j);
 syncStores(j);
 /* an empty rack is reloaded after a short wait */
 for(const w of WKEYS){if(!G.load[w]||j.ammo[w]>0)continue;const key=w+'T';j[key]=(j[key]||18)-dt;if(j[key]<=0){j.ammo[w]=Math.ceil(G.load[w]/2);j[key]=0;say('חימוש מחדש: '+WPN[w].name);sfx.beep(1100,.12);}}
 if(j.flr<=0){j.flrT2=(j.flrT2||18)-dt;if(j.flrT2<=0){j.flr=4;j.flrT2=0;say('חימוש מחדש: נורים');}}
}
const fits=(w,t)=>w==='agm'?!!t.ground:w==='bomb'?!!t.ground:!t.ground;
function autoSelect(j){const t=j.tgt;if(!t)return;if(fits(j.sel,t)&&j.ammo[j.sel]>0)return;
 const far=t.pos.distanceTo(j.pos)>1300;const order=t.ground?['agm','bomb']:far?['rad','ir']:['ir','rad'];const w=order.find(w=>j.ammo[w]>0);if(w){j.sel=w;j.lock=0;}}
function ers(dt){ /* assistance rings: a path to the target's six o'clock */
 const me=G.me,t=me.tgt;G.gateT-=dt;
 for(let i=G.gates.length-1;i>=0;i--){const g=G.gates[i];g.userData.t-=dt;
  if(g.position.distanceTo(me.pos)<24&&!g.userData.hit){g.userData.hit=true;g.userData.t=.25;me.sp=Math.min(me.sp+12,me.P.spd*1.45);G.rings++;sfx.beep(1200+G.rings%5*120,.06,.07);me.hp=Math.min(me.maxhp,me.hp+2);}
  if(g.userData.t<=0){scene.remove(g);G.gates.splice(i,1);}}
 if(!SAVE.assist||G.off||!t||t.dead||t.ground||G.gateT>0||G.gates.length)return;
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
 stepGround(dt);stepBombs(dt);stepEffects(dt);
 for(const j of G.jets){if(j.dead)continue;
  j.gunT-=dt;j.mslT-=dt;j.flrT-=dt;
  j.player?player(j,dt):ai(j,dt);
  j.dir(j.vel).multiplyScalar(j.sp);
  if(j.player&&G.off){j.slide=j.slide||j.vel.clone();j.slide.lerp(j.vel,Math.min(1,dt*2.2));j.pos.addScaledVector(j.slide,dt);}
  else{if(j.player)j.slide=null;j.pos.addScaledVector(j.vel,dt);}
  /* flying into anything solid is the end */
  const gr=surfaceAt(j.pos.x,j.pos.z);
  if(j.pos.y<gr+3){j.pos.y=gr+3;crash(j,'crash',height(j.pos.x,j.pos.z)<=0&&gr<=0?'התרסקת אל הים!':gr>height(j.pos.x,j.pos.z)+4?'התנגשת בבניין!':'התרסקת בקרקע!');continue;}
  if(j.player){const u=G.gnd.find(u=>j.pos.y<u.y+(u.kind==='ship'?24:13)&&Math.hypot(j.pos.x-u.pos.x,j.pos.z-u.pos.z)<u.r*.8);if(u){crash(j,'crash','התנגשת במטרה!');continue;}
   const ah=surfaceAt(j.pos.x+j.vel.x*2.6,j.pos.z+j.vel.z*2.6);if(j.pos.y+j.vel.y*2.6<ah+12||j.pos.y<gr+45)G.warn='⚠ משוך למעלה!';}
  j.roll=Math.max(0,j.roll-dt);
  j.m.rotation.set(-j.p,j.h,j.bank);shadow(j);
  /* condensation over the wings when pulling hard at speed */
  if(j.player&&Math.abs(j.iy)>.75&&j.sp>j.P.spd*.95)for(const s of[-1,1])spark(V(s*rnd(1,3),.9,rnd(-2,1)).applyEuler(j.m.rotation).add(j.pos),{s:rnd(2.5,4.5),life:.09,a:.35,v:j.vel});
  flame(j.m,j.player?(IN.boost||IN.keys.Shift):j.sp>j.P.spd*1.02);
  /* vapour from the wingtips in hard turns */
  const hard=clamp((Math.abs(j.bank)-.55)*.9,0,.55)+(j.player&&G.off?.2:0);
  j.m.userData.tips.forEach((t,i)=>j.trails[i].push(t.clone().applyEuler(j.m.rotation).add(j.pos),hard));
  j.smoke-=dt;if(j.hp<j.maxhp*.45&&j.smoke<0){j.smoke=.05;spark(j.pos.clone().addScaledVector(j.dir(),-8),{s:3,life:1,g:9,a:.6,c:0x333333});}
 }
 /* mid-air collision with the player */
 {const me=G.me;if(!me.dead&&!G.done)for(const o of G.jets){if(o===me||o.dead)continue;const rel=o.pos.clone().sub(me.pos),dv=o.vel.clone().sub(me.vel),u=clamp(rel.dot(dv)/(dv.lengthSq()||1),0,dt);
   if(rel.addScaledVector(dv,-u).length()<(MODELS[me.P.key].ext[0]+MODELS[o.P.key].ext[0])*.6){crash(o,'hit','');crash(me,'hit','התנגשת במטוס!');break;}}}
 /* bullets */
 const seg=V(),rel=V();
 for(let i=G.bul.length-1;i>=0;i--){const b=G.bul[i];b.t-=dt;seg.copy(b.v).multiplyScalar(dt);let hit=false;
  for(const e of G.jets.concat(G.gnd)){if(e.dead||e.team===b.own.team)continue;rel.copy(e.pos).sub(b.m.position);const u=clamp(rel.dot(seg)/seg.lengthSq(),0,1);
   if(rel.addScaledVector(seg,-u).length()<(e.player?6:e.ground?e.r:11)){damage(e,b.own.player?(e.ground?(e.K.big?4:7):8):e.player?(b.own.ground?1.8+G.sk:2.2+b.own.skill*2):5,b.own);spark(e.pos,{tex:'glow',s:5,life:.1});for(let q=0;q<3;q++)spark(e.pos,{tex:'glow',s:.9,life:rnd(.15,.35),fall:40,v:rdir().multiplyScalar(rnd(25,60))});if(b.own.player){G.hitT=.15;}hit=true;break;}}
  b.m.position.add(seg);
  if(hit||b.t<0||b.m.position.y<height(b.m.position.x,b.m.position.z)){scene.remove(b.m);G.bul.splice(i,1);}}
 /* missiles */
 for(let i=G.msl.length-1;i>=0;i--){const m=G.msl[i];m.t-=dt;m.age+=dt;const w=WPN[m.kind],p=m.m.position;let gone=m.t<0;
  /* off the rail: a short free fall, then the motor lights */
  const lit=m.sam||m.age>.22;
  if(!lit){p.y-=9*dt;}
  else{if(!m.smoke){m.smoke=new Smoke(0xeef0f2,m.agm?1.1:.8,3.4);spark(p,{tex:'glow',s:13,life:.14});}
   m.sp=m.sam?Math.min(m.sp+150*dt,330+G.sk*60):Math.min(m.sp+340*dt,m.own.player?w.speed:w.speed*.72);}
  const t=m.tgt;
  if(lit&&t&&!t.dead){const to=t.pos.clone().sub(p),L=to.length();if(t.vel)to.addScaledVector(t.vel,Math.min(L/m.sp,2));to.normalize();
   const rate=(m.sam?.95+G.sk*.5:m.own.player?w.turn:w.turn*(.34+m.own.skill*.2))*dt,a=m.d.angleTo(to);
   if(a>1.9&&!m.agm&&!(m.sam&&m.t>8.5))m.tgt=null;else if(a>1e-3)m.d.lerp(to,Math.min(1,rate/a)).normalize();
   if(L<(t.ground?t.r:13)+m.sp*dt){gone=true;boom(p,!!m.agm);if(m.agm)impactFx(p,true);
    if(!t.flare){if(m.agm)blast(t.pos.clone(),26,w.dmg,m.own);else{if(!t.ground)debris(t.pos,t.vel||V(),5,.7);damage(t,m.own.player?w.dmg:t.player?(m.sam?38:34):60,m.own);}}}}
  p.addScaledVector(m.d,m.sp*dt);m.m.lookAt(p.clone().add(m.d));m.m.rotateZ(m.age*5);
  if(lit){const q=p.clone().addScaledVector(m.d,m.sam?-3.4:-1.9);m.smoke.add(q);spark(q,{tex:'glow',s:m.sam?rnd(6,9):rnd(3,4.6),life:.05,v:m.d.clone().multiplyScalar(m.sp)});}
  if(!gone&&p.y<surfaceAt(p.x,p.z)){gone=true;boom(p,!!m.agm);impactFx(p,!!m.agm);if(m.agm)blast(p.clone(),30,200,m.own);}
  if(gone){scene.remove(m.m);if(m.smoke)m.smoke.head=false;G.msl.splice(i,1);}}
 for(let i=G.flares.length-1;i>=0;i--){const f=G.flares[i];f.t-=dt;f.v.y-=30*dt;f.v.multiplyScalar(1-dt*.8);f.pos.addScaledVector(f.v,dt);
  f.smoke.add(f.pos);spark(f.pos,{tex:'glow',s:rnd(3,5.5),life:.07,c:0xfff0c0});if(f.t<0){f.smoke.head=false;G.flares.splice(i,1);}}
 ers(dt);G.hitT-=dt;
 /* end */
 if(!G.done){const left=G.M.g?G.gnd.filter(u=>!u.dead).length:G.jets.filter(j=>j.team&&!j.dead).length;
  if(G.me.dead||!left){G.over+=dt;if(G.over>(G.me.dead?(wrecks.some(w=>w.j===G.me)?11:3):G.M.g?3.5:2.2)){G.done=true;finish(!G.me.dead);}}}
}
const camPos=V(),camUp=V(0,1,0),camAt=V();
function camera(dt){cam.clearViewOffset();const me=G.me,d=me.dir(),portrait=innerWidth<innerHeight;let want,at,fov=portrait?80:66;
 if(me.dead){/* circle the wreck */G.deadT=(G.deadT||0)+dt;const a=me.h+Math.PI*.85+G.deadT*.5;want=me.pos.clone().add(V(Math.sin(a)*55,18,Math.cos(a)*55));want.y=Math.max(want.y,surfaceAt(want.x,want.z)+10);
  camPos.lerp(want,1-Math.exp(-dt*2.5));camUp.lerp(UP,Math.min(1,dt*3)).normalize();cam.position.copy(camPos);if(G.shake)cam.position.add(rdir().multiplyScalar(G.shake*.7));cam.up.copy(camUp);cam.lookAt(me.pos);cam.fov=lerp(cam.fov,fov-8,dt*2);cam.updateProjectionMatrix();return;}
 if(G.off&&me.tgt&&!me.tgt.dead){const to=me.tgt.pos.clone().sub(me.pos).normalize();want=me.pos.clone().addScaledVector(to,-70);want.y+=26;at=me.pos.clone().addScaledVector(to,90);fov+=4;}
 else{const back=(G.off?55:portrait?27:21)+Math.max(0,me.sp/me.P.spd-1)*9+Math.abs(me.iy)*2.5;want=me.pos.clone().addScaledVector(d,-back);want.y+=G.off?15:7;at=me.pos.clone().addScaledVector(d,60);at.y+=portrait?5:7;fov+=clamp((me.sp/me.P.spd-1)*24,-6,13);if(IN.boost&&Math.random()<.5)G.shake=Math.max(G.shake,.07);}
 const k=1-Math.exp(-dt*(G.off?4:11));
 const off=camPos.clone().sub(me.pos);off.lerp(want.sub(me.pos),k);camPos.copy(me.pos).add(off);
 camPos.y=Math.max(camPos.y,height(camPos.x,camPos.z)+6,6);
 camUp.lerp(V(0,1,0).applyAxisAngle(d,G.off?0:me.bank*.5),Math.min(1,dt*3.5)).normalize();
 cam.position.copy(camPos);if(G.shake)cam.position.add(V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(G.shake));
 cam.up.copy(camUp);cam.lookAt(at);
 cam.fov=lerp(cam.fov,fov,Math.min(1,dt*4));cam.updateProjectionMatrix();}

/* ---------- HUD ---------- */
const hc=$('hud'),H=hc.getContext('2d');let W=0,HH=0,DPR=1;
function resize(){W=innerWidth;HH=innerHeight;DPR=Math.min(devicePixelRatio||1,2);R.setSize(W,HH,false);cam.aspect=W/HH;cam.updateProjectionMatrix();hc.width=W*DPR;hc.height=HH*DPR;}
addEventListener('resize',resize);resize();
function proj(p){const v=p.clone().applyMatrix4(cam.matrixWorldInverse);const behind=v.z>0;v.applyMatrix4(cam.projectionMatrix);return{x:(v.x+1)/2*W,y:(1-v.y)/2*HH,behind,vx:v.x,vy:v.y};}
function txt(s,x,y,size=13,col='#dff4ff',al='center'){H.font=`800 ${size}px system-ui,Arial`;H.textAlign=al;H.direction='rtl';H.lineWidth=3;H.strokeStyle='#0009';H.strokeText(s,x,y);H.fillStyle=col;H.fillText(s,x,y);}
/* weapon selector */
let wSig='';
function updateWeapons(){const me=G.me,sig=me.sel+WKEYS.map(w=>me.ammo[w]).join();if(sig===wSig)return;wSig=sig;
 for(const w of WKEYS){const b=$('w_'+w);b.style.display=G.load[w]?'':'none';b.classList.toggle('on',me.sel===w);b.innerHTML=WPN[w].short+'<b>'+me.ammo[w]+'</b>';}
 $('bMsl').innerHTML=me.sel==='bomb'?'הטל<br>פצצה':'שגר<br>'+WPN[me.sel].short;}
function selectWeapon(w){const me=G.me;if(!G.load[w])return;me.sel=w;me.lock=0;me.lastTgt=me.tgt;
 if(me.tgt&&!fits(w,me.tgt)){const l=foes().filter(t=>fits(w,t)).sort((a,b)=>a.pos.distanceTo(me.pos)-b.pos.distanceTo(me.pos));if(l.length){me.tgt=me.lastTgt=l[0];}else say('אין מטרה מתאימה ל'+WPN[w].name);}}
function drawHud(){
 H.setTransform(DPR,0,0,DPR,0,0);H.clearRect(0,0,W,HH); cam.updateMatrixWorld();
 {const q=proj(cam.position.clone().addScaledVector(SUN,1000));
  if(!q.behind&&q.x>-60&&q.x<W+60&&q.y>-60&&q.y<HH+60){H.globalCompositeOperation='lighter';
   const dx=W/2-q.x,dy=HH/2-q.y;for(const [k,r0,c,al] of[[0,90,'255,220,160',.18],[.5,14,'140,200,255',.12],[.8,30,'255,180,120',.08],[1.35,48,'130,255,190',.05],[1.7,20,'255,160,220',.08]]){
    const x=q.x+dx*k,y=q.y+dy*k,g=H.createRadialGradient(x,y,0,x,y,r0);g.addColorStop(0,`rgba(${c},${al})`);g.addColorStop(1,`rgba(${c},0)`);H.fillStyle=g;H.fillRect(x-r0,y-r0,r0*2,r0*2);}
   H.globalCompositeOperation='source-over';}}
 if(!G||G.done)return;const me=G.me;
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
 /* ground targets */
 for(const u of G.gnd){if(u.dead)continue;const q=proj(u.pos),sel=u===me.tgt,d=u.pos.distanceTo(me.pos);
  const on=!q.behind&&q.x>0&&q.x<W&&q.y>0&&q.y<HH,col=u.kind==='sam'||u.kind==='aaa'||u.kind==='ship'?'#ff5a48':'#ffc44a';
  if(on){const s=sel?15:7;H.strokeStyle=col;H.lineWidth=sel?2.4:1.3;H.beginPath();H.moveTo(q.x,q.y-s);H.lineTo(q.x+s,q.y);H.lineTo(q.x,q.y+s);H.lineTo(q.x-s,q.y);H.closePath();H.stroke();
   if(sel){H.fillStyle='#0008';H.fillRect(q.x-18,q.y+s+4,36,4);H.fillStyle=col;H.fillRect(q.x-18,q.y+s+4,36*u.hp/u.maxhp,4);txt(u.K.name+' · '+Math.round(d)+' מ׳',q.x,q.y+s+21,11,col);
    if(me.lock>0){const r=s+8+(1-me.lock)*34;H.strokeStyle=me.lock>=1?'#ff2e2e':'#ffe27a';H.lineWidth=2.5;H.strokeRect(q.x-r,q.y-r,r*2,r*2);if(me.lock>=1)txt('נעול',q.x,q.y-r-6,13,'#ff6a5a');}}}
  else if(sel){let dx=q.vx,dy=-q.vy;if(q.behind){dx=-dx;dy=-dy;}const a=Math.atan2(dy,dx),rx=W/2-26,ry=HH/2-70,k=Math.min(rx/Math.abs(Math.cos(a)||1e-6),ry/Math.abs(Math.sin(a)||1e-6));
   H.save();H.translate(W/2+Math.cos(a)*k,HH/2+Math.sin(a)*k);H.rotate(a);H.fillStyle=col;H.beginPath();H.moveTo(14,0);H.lineTo(0,-10);H.lineTo(-14,0);H.lineTo(0,10);H.fill();H.restore();}}
 /* bomb impact point */
 if(!me.dead&&me.sel==='bomb'&&me.ammo.bomb>0){const ip=impactPoint(me.pos,me.vel);if(ip){const q=proj(ip);if(!q.behind&&q.y<HH){const near=G.gnd.some(u=>!u.dead&&u.pos.distanceTo(ip)<u.r+28);
   H.strokeStyle=near?'#ff3a2a':'#ffe27acc';H.lineWidth=near?2.8:1.6;H.beginPath();H.arc(q.x,q.y,near?15:11,0,7);H.moveTo(q.x-4,q.y);H.lineTo(q.x+4,q.y);H.moveTo(q.x,q.y-4);H.lineTo(q.x,q.y+4);H.stroke();
   if(near)txt('הטל!',q.x,q.y-22,13,'#ff6a5a');}}}
 /* gun sight */
 const sight=proj(me.pos.clone().addScaledVector(me.dir(),420));
 if(!sight.behind&&!me.dead){H.strokeStyle=G.hitT>0?'#ff5040':'#8fffc4';H.lineWidth=1.6;H.beginPath();H.arc(sight.x,sight.y,15,0,7);for(let a=0;a<4;a++){const c=Math.cos(a*1.5708),s=Math.sin(a*1.5708);H.moveTo(sight.x+c*15,sight.y+s*15);H.lineTo(sight.x+c*23,sight.y+s*23);}H.stroke();H.fillStyle=H.strokeStyle;H.fillRect(sight.x-1,sight.y-1,2,2);}
 /* status */
 const top=Math.max(10,parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sat'))||10);
 const bar=(x,y,w,v,c)=>{H.fillStyle='#0008';H.fillRect(x,y,w,8);H.fillStyle=c;H.fillRect(x,y,w*clamp(v,0,1),8);H.strokeStyle='#fff6';H.lineWidth=1;H.strokeRect(x,y,w,8);};
 const bw=Math.min(150,W*.34),hp=me.hp/me.maxhp;
 txt('שריון',W-12,top+40,11,'#dff4ff','right');bar(W-12-bw,top+46,bw,hp,hp>.5?'#5fe08a':hp>.25?'#ffc44a':'#ff4a3a');
 txt('נורים '+me.flr,W-12,top+72,13,'#dff4ff','right');
 updateWeapons();
 txt(Math.round(me.sp*3.6)+' קמ״ש',W-12,top+92,12,'#8fffc4','right');txt('גובה '+Math.max(0,Math.round(me.pos.y))+' מ׳',W-12,top+110,12,'#8fffc4','right');
 /* radar */
 const rr=Math.min(52,W*.13),cx=rr+12,cy=top+36+rr;
 H.fillStyle='#061420bb';H.strokeStyle='#7fd4ff66';H.lineWidth=1.5;H.beginPath();H.arc(cx,cy,rr,0,7);H.fill();H.stroke();H.beginPath();H.arc(cx,cy,rr/2,0,7);H.stroke();
 const dot=(p,c,r)=>{const dx=p.x-me.pos.x,dz=p.z-me.pos.z,s=Math.sin(me.h),co=Math.cos(me.h);let fx=dx*s+dz*co,lx=dx*co-dz*s;let x=-lx/2200*rr,y=-fx/2200*rr;const L=Math.hypot(x,y);if(L>rr-3){x*=(rr-3)/L;y*=(rr-3)/L;}H.fillStyle=c;H.beginPath();H.arc(cx+x,cy+y,r,0,7);H.fill();};
 for(const e of G.jets)if(e!==me&&!e.dead)dot(e.pos,e.team?(e.ace?'#ffb340':'#ff5a48'):'#5ab6ff',e===me.tgt?4:3);
 for(const m of G.msl)if(m.tgt===me)dot(m.m.position,'#fff',2.5);
 H.fillStyle='#fff';H.beginPath();H.moveTo(cx,cy-6);H.lineTo(cx-4,cy+4);H.lineTo(cx+4,cy+4);H.fill();
 for(const u of G.gnd)if(!u.dead)dot(u.pos,u.kind==='sam'||u.kind==='aaa'||u.kind==='ship'?'#ff5a48':'#ffc44a',u===me.tgt?3.5:2);
 txt(G.M.g?'מטרות '+G.gnd.filter(u=>!u.dead).length:'אויבים '+G.jets.filter(j=>j.team&&!j.dead).length,cx,cy+rr+17,12);
 /* missile warning + assist arrow */
 const inc=G.msl.find(m=>m.tgt===me);
 if(inc&&!me.dead){const L=inc.m.position.distanceTo(me.pos);if((G.t*8|0)%2)txt('⚠ '+(inc.sam?'טיל קרקע־אוויר':inc.kind==='rad'?'טיל מכ״ם':'טיל חום')+' '+Math.round(L)+' מ׳',W/2,HH*.27,19,'#ff4a3a');
  if((G.t*(L<400?10:4)|0)!==G.bp){G.bp=G.t*(L<400?10:4)|0;sfx.beep(620,.05,.09);}
  if(SAVE.assist){const to=inc.m.position.clone().sub(me.pos),side=to.x*Math.cos(me.h)-to.z*Math.sin(me.h); /* >0 = missile on the left */
   txt(side>0?'שבור שמאלה ◀':'▶ שבור ימינה',W/2,HH*.27+28,17,'#8fffc4');}}
 if(G.warn)txt(G.warn,W/2,HH*.34,G.warn[0]==='⚠'?21:17,G.warn[0]==='⚠'?'#ff4a3a':'#ffc44a');
 else if(G.tracked&&!inc&&!me.dead){txt(G.locked?'מכ״ם נ״מ ננעל עליך':'מכ״ם נ״מ עוקב · רד נמוך',W/2,HH*.34,15,G.locked?'#ff4a3a':'#ffc44a');}
 if(G.msgT>0)txt(G.msg,W/2,top+(W<HH?190:70),16,'#fff');
 if(G.off)txt('מצב תמרון · העזרה כבויה',W/2,HH*.78,13,'#ffc44a');
 if(G.t<9&&!stick.on&&!IN.used){txt('גרור בצד שמאל כדי לטוס',W*(W<HH?.5:.25),HH*(W<HH?.72:.66),14);}
 if(stick.on){H.strokeStyle='#ffffff66';H.lineWidth=2;H.beginPath();H.arc(stick.x0,stick.y0,56,0,7);H.stroke();H.fillStyle='#9fe0ff99';H.beginPath();H.arc(stick.x0+IN.x*56,stick.y0-IN.y*56,24,0,7);H.fill();}
}

/* ---------- input ---------- */
const stick={on:false,id:null,x0:0,y0:0};
$('touch').addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON'||e.target.closest('#thr')||e.clientX>innerWidth*.6||stick.on)return;IN.used=true;stick.on=true;stick.id=e.pointerId;stick.x0=e.clientX;stick.y0=e.clientY;try{$('touch').setPointerCapture(e.pointerId)}catch(_){}});
$('touch').addEventListener('pointermove',e=>{if(e.pointerId!==stick.id)return;let x=(e.clientX-stick.x0)/56,y=(stick.y0-e.clientY)/56;const L=Math.hypot(x,y);if(L>1){x/=L;y/=L;}IN.x=x;IN.y=y;});
const drop=e=>{if(e.pointerId===stick.id){stick.on=false;stick.id=null;IN.x=IN.y=0;}};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
function hold(id,key){const b=$(id);const set=v=>e=>{e.preventDefault();IN[key]=v;b.classList.toggle('on',v);if(v)try{b.setPointerCapture(e.pointerId)}catch(_){}};
 b.addEventListener('pointerdown',set(true));b.addEventListener('pointerup',set(false));b.addEventListener('pointercancel',set(false));b.addEventListener('lostpointercapture',set(false));}
hold('bFire','fire');hold('bBoost','boost');
const thrMul=t=>t<.6?.4+t:1+(t-.6);
function setThr(t){t=clamp(t,0,1);if(G&&G.me)G.me.thr=t;$('thrF').style.height=t*100+'%';$('thrK').style.bottom=t*100+'%';$('thrV').textContent=G&&G.me?Math.round(G.me.P.spd*thrMul(t)*3.6):'';}
{const el=$('thr'),tr=$('thrT');let id=null;const at=e=>{const b=tr.getBoundingClientRect();setThr((b.bottom-e.clientY)/b.height);};
 el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();id=e.pointerId;try{el.setPointerCapture(id)}catch(_){}at(e);});
 el.addEventListener('pointermove',e=>{if(e.pointerId===id)at(e);});
 const up=e=>{if(e.pointerId===id)id=null;};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);}
const tap=(id,fn)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();if(G&&!G.done&&!G.me.dead)fn();});
function missileBtn(){const me=G.me;if(me.sel==='bomb')return dropBomb(me);
 if(!me.ammo[me.sel])return say('אין '+WPN[me.sel].name);if(!me.tgt||!fits(me.sel,me.tgt))return say('אין מטרה מתאימה ל'+WPN[me.sel].name);if(me.lock<1)return say('אין נעילה · כוון אל המטרה');fireMissile(me,me.tgt,me.sel);}
function offBtn(){G.off=!G.off;$('bOff').classList.toggle('on',G.off);say(G.off?'תמרון: פניות חדות, המטוס מחליק':'חזרה לטיסה רגילה');}
function tgtBtn(){const me=G.me,l=foes().sort((a,b)=>a.pos.distanceTo(me.pos)-b.pos.distanceTo(me.pos));if(!l.length)return;me.tgt=l[(l.indexOf(me.tgt)+1)%l.length];me.lock=0;G.gateT=0;}
function wingBtn(){G.wing=G.wing==='attack'?'cover':'attack';for(const j of G.jets)j.think=0;say(G.wing==='attack'?'צוות: תקפו את האויב':'צוות: תחפו עליי');}
tap('bMsl',missileBtn);WKEYS.forEach(w=>tap('w_'+w,()=>selectWeapon(w)));tap('bFlr',()=>dropFlares(G.me));tap('bOff',offBtn);tap('bTgt',tgtBtn);tap('bWing',wingBtn);
$('bPause').addEventListener('pointerdown',e=>{e.preventDefault();if(G&&!G.done){G.paused=true;pauseMenu();}});
addEventListener('keydown',e=>{IN.keys[e.key]=true;if(!G||G.done||e.repeat)return;if(e.key==='x')missileBtn();if(e.key>='1'&&e.key<='4')selectWeapon(WKEYS[e.key-1]);if(e.key==='c')dropFlares(G.me);if(e.key==='v')offBtn();if(e.key==='t')tgtBtn();});
addEventListener('keyup',e=>{IN.keys[e.key]=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G&&!G.done&&!G.paused){G.paused=true;pauseMenu();}});
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- menus ---------- */
/* every menu screen must fit the display without scrolling: shrink it if the screen is small */
function fit(){const m=$('menu'),b=m.firstElementChild;if(!b||m.style.display==='none')return;
 b.style.cssText='';const need=b.scrollHeight,have=b.clientHeight;if(need<=have+1)return;
 const w=b.clientWidth,z=have/need;b.style.width=w/z+'px';b.style.height=need+'px';b.style.transform='scale('+z+')';b.style.marginRight=(w-w/z)/2+'px';b.style.transformOrigin='top center';b.style.marginLeft=(w-w/z)/2+'px';}
addEventListener('resize',()=>requestAnimationFrame(fit));
function show(html,cls){$('menu').innerHTML='<div class="box '+(cls||'')+'">'+html+'</div>';$('menu').style.display='block';requestAnimationFrame(fit);$('touch').style.display='none';IN.fire=IN.boost=IN.brake=false;IN.x=IN.y=0;stick.on=false;stick.id=null;sfx.engine(false,0);}
function click(sel,fn){$('menu').querySelectorAll(sel).forEach(b=>b.onclick=()=>{sfx.init();fn(b);});}
const GRPS=[['us','אמריקאיים'],['eu','אירופיים'],['ru','רוסיים']];
let TAB='plane',GRP=null;
function home(){
 endScene();hangar();GRP=GRP||PLANES[SAVE.plane].grp;drawHome();}
function drawHome(){
 const P=PLANES[SAVE.plane],stat=(n,v)=>`<div class="st"><span>${n}</span><i><b style="width:${Math.round(clamp(v,.08,1)*100)}%"></b></i></div>`;
 const body={
  plane:()=>`<div class="row chips">${GRPS.map(([g,n])=>`<button data-gr="${g}" class="${g===GRP?'on':''}">${n}</button>`).join('')}</div>
   <div class="planes">${PLANES.map((p,i)=>p.grp===GRP?`<button class="plane ${i===SAVE.plane?'on':''}" data-p="${i}">${p.name}</button>`:'').join('')}</div>
   <div class="info"><b>${P.name}</b> · ${P.desc}<small>${stations(P)} תחנות חימוש · ${NO_RADAR[P.key]?"בלי טילי מכ״ם":"טילי מכ״ם, חום, קרקע ופצצות"}</small>
   ${stat('מהירות',(P.spd-135)/80)}${stat('תמרון',(P.turn-.8)/.85)}${stat('שריון',P.hp/230)}</div>`,
  camp:()=>`<p>✈ קרב אוויר · ◆ תקיפת קרקע</p><div class="grid">${MISSIONS.map((m,i)=>`<button data-m="${i}" ${i>=SAVE.open?'disabled':''} class="${i===SAVE.open-1?'on':''}">${i+1}<small>${m.g?'◆':'✈'}</small></button>`).join('')}</div>`,
  free:()=>`<p>קרב אוויר</p><div class="row">${[1,2,4,6].map(n=>`<button data-f="${n}">${n} על ${n}</button>`).join('')}</div>
   <p>תקיפת קרקע</p><div class="row">${['מערך נ״מ','שדה תעופה','צי אויב','מפקדה','שיירה'].map((n,i)=>`<button data-g="${i}">${n}</button>`).join('')}</div>`,
  set:()=>`<div class="row"><button data-a>עזרת טיסה: ${SAVE.assist?'פועלת':'כבויה'}</button><button data-i>${SAVE.inv?'גרירה למטה = עלייה':'גרירה למעלה = עלייה'}</button><button data-s>צליל: ${SAVE.mute?'כבוי':'פועל'}</button></div>
   <p class="how">גוררים בצד שמאל כדי לטוס. המצערת בקצה השמאלי קובעת מהירות. מחזיקים את המטרה מול המטוס עד "נעול" ויורים טיל. "פצצה" נופלת בעיגול הצהוב. טסים נמוך כדי לחמוק ממכ״ם. כשטיל רודף אחריך לוחצים "נורים".</p>
   <p class="credit">דגמי המטוסים מפרויקט FlightGear, ברישיון GPL · <a href="models/CREDITS.txt">קרדיטים</a></p>`};
 show(`<div class="hd"><h1>שליטי השמיים</h1><p>${PLANES.length} מטוסי קרב</p></div><div class="sp"></div>
  <div class="panel card"><div class="tabs">${[['plane','מטוס'],['camp','קמפיין'],['free','קרב חופשי'],['set','הגדרות']].map(([k,n])=>`<button data-t="${k}" class="${k===TAB?'on':''}">${n}</button>`).join('')}</div>
  <div class="tb">${body[TAB]()}</div></div>`,'home');
 click('[data-t]',b=>{TAB=b.dataset.t;drawHome();});click('[data-gr]',b=>{GRP=b.dataset.gr;drawHome();});
 click('[data-p]',b=>{SAVE.plane=+b.dataset.p;save();hangar();drawHome();});
 click('[data-m]',b=>brief('camp',+b.dataset.m));click('[data-f]',b=>brief('free',+b.dataset.f));click('[data-g]',b=>brief('strike',+b.dataset.g));
 click('[data-a]',()=>{SAVE.assist=!SAVE.assist;save();drawHome();});click('[data-i]',()=>{SAVE.inv=!SAVE.inv;save();drawHome();});click('[data-s]',()=>{sfx.mute();drawHome();});
}
function brief(mode,i){
 const M=mode==='camp'?MISSIONS[i]:freeMission(mode,i),s=M.sk,P=PLANES[SAVE.plane],kind=missionKind(M);
 const L=loadout(P,kind),n=stations(P);
 const tg=M.g?'<b>מטרות:</b> '+M.g.map(([k,c])=>KINDS[k].name+(c>1?' ×'+c:'')).join(', ')+'<br>':'';
 const foe=mode==='camp'&&M.air?'<b>אויב באוויר:</b> '+M.air.map(k=>PLANES[PI_[k]].name).join(', ')+(M.ace?` (${M.ace===1?'אס אחד':M.ace+' אסים'})`:'')+'<br>':'';
 const draw=()=>{
  show(`<div class="sp"></div><div class="brief"><div class="card"><h2>${mode==='camp'?'משימה '+(i+1)+': ':''}${M.n}</h2><p>${tg}${foe}<b>צוות:</b> ${M.na?M.na+' מטוסים':'אתה לבד'} · <b>רמה:</b> ${s<.3?'קלה':s<.55?'בינונית':s<.75?'קשה':'קשה מאוד'}</p></div>
  <div class="card arm"><p><b>חימוש · ${P.name}</b> · תחנות ${used(L)}/${n}</p>
   <div class="row presets"><button data-pre="air">אוויר־אוויר</button><button data-pre="gnd">תקיפה</button><button data-pre="mix">מעורב</button></div>
   ${WKEYS.map(w=>canCarry(P,w)?`<div class="wl"><span>${WPN[w].name}</span><button data-dec="${w}">−</button><b>${L[w]}</b><button data-inc="${w}">+</button></div>`:`<div class="wl off"><span>${WPN[w].name}</span><small>המטוס לא נושא</small></div>`).join('')}</div></div>
  <div class="row"><button class="go" data-go>המראה</button><button data-b>חזרה</button></div>`);
  const keep=()=>{SAVE.load=SAVE.load||{};SAVE.load[P.key+kind]=Object.assign({},L);save();draw();};
  click('[data-pre]',b=>{Object.assign(L,preset(P,b.dataset.pre));keep();});
  click('[data-inc]',b=>{const w=b.dataset.inc,step=w==='bomb'?2:1;L[w]+=step;if(used(L)>n){L[w]-=step;return;}keep();});
  click('[data-dec]',b=>{const w=b.dataset.dec,step=w==='bomb'?2:1;L[w]=Math.max(0,L[w]-step);keep();});
  click('[data-go]',()=>{SAVE.load=SAVE.load||{};SAVE.load[P.key+kind]=Object.assign({},L);save();startGame(mode,i);});click('[data-b]',home);};
 draw();}
function pauseMenu(){show(`<div class="sp"></div><h2>הפסקה</h2><div class="row"><button class="go" data-c>המשך</button></div><div class="row"><button data-r>מההתחלה</button><button data-b>לתפריט</button></div><div class="row"><button data-a>עזרת טיסה: ${SAVE.assist?'פועלת':'כבויה'}</button><button data-s>צליל: ${SAVE.mute?'כבוי':'פועל'}</button></div>`);
 click('[data-c]',()=>{G.paused=false;$('menu').style.display='none';$('touch').style.display='block';});
 click('[data-r]',()=>startGame(G.mode,G.idx));click('[data-b]',home);click('[data-a]',()=>{SAVE.assist=!SAVE.assist;save();pauseMenu();});click('[data-s]',()=>{sfx.mute();pauseMenu();});}
function finish(won){
 if(won&&G.mode==='camp'&&G.idx+2>SAVE.open){SAVE.open=Math.min(MISSIONS.length,G.idx+2);save();}
 const next=G.mode==='camp'&&won&&G.idx+1<MISSIONS.length,m=Math.floor(G.t/60),s=String(Math.floor(G.t%60)).padStart(2,'0');
 show(`<div class="sp"></div><div class="card"><h2>${won?'ניצחון!':G.me.how==='shot'?'המטוס שלך הופל':G.me.how==='hit'?'התנגשות באוויר':'התרסקת'}</h2><p>הפלות שלך: ${G.kills}${G.M.g?'<br>מטרות קרקע שהשמדת: '+G.gkills:''}<br>זמן: ${m}:${s}<br>טבעות: ${G.rings}${won&&G.mode==='camp'&&!next?'<br>סיימת את כל הקמפיין. אתה שליט השמיים.':''}</p></div>
 <div class="row">${next?'<button class="go" data-n>המשימה הבאה</button>':''}<button class="${next?'':'go'}" data-r>שוב</button><button data-b>לתפריט</button></div>`);
 click('[data-n]',()=>brief('camp',G.idx+1));click('[data-r]',()=>startGame(G.mode,G.idx));click('[data-b]',home);
}
/* menu backdrop: the chosen jet turning over the coast */
let H3=null;
function clearHangar(){if(H3){scene.remove(H3);H3=null;}}
function hangar(){clearHangar();const want=SAVE.plane,key=PLANES[want].key;
 loadModels(R,ENV,[key]).then(()=>{if(G||SAVE.plane!==want)return;clearHangar();H3=makeJet(want,false);flame(H3,false);H3.position.set(250,520,0);scene.add(H3);}).catch(()=>{});}

/* ---------- loop ---------- */
let last=performance.now(),mt=0;
function frame(dt){
 if(G){if(!G.paused&&!G.done){step(dt);camera(dt);sfx.engine(true,G.me.sp,IN.boost);}else if(G.done){stepFx(0);}
  if(!G.paused)stepFx(dt);}
 else{mt+=dt;const a=mt*.25+2.4,portrait=innerWidth<innerHeight,D=portrait?42:23;cam.fov=portrait?62:50;cam.updateProjectionMatrix();
  const land=W>HH;cam.setViewOffset(W,HH,land?W*.25:0,land?0:HH*.19,W,HH);
  cam.position.set(250+Math.sin(a)*D,527,Math.cos(a)*D);cam.up.copy(UP);cam.lookAt(250,515,0);stepFx(dt);if(H3){H3.rotation.z=Math.sin(mt*.7)*.12;flame(H3,false);}}
 TIME.value+=dt;
 sky.position.copy(cam.position);R.render(scene,cam);drawHud();}
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!window.STOP)frame(dt);requestAnimationFrame(loop);}
home();requestAnimationFrame(loop);
