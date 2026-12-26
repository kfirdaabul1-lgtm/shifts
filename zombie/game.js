'use strict';
const KEY='zombie-shelter-v1', DAY=75, TAU=Math.PI*2;
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a), rint=(a,b)=>Math.floor(rnd(a,b+1)), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const NAMES=['דניאל','נועה','איתי','מאיה','יונתן','שירה','עומר','טליה','רון','ליאור','אביגיל','גיא','הילה','נדב','רותם','אלון','יעל','עידו','שקד','מתן','דנה','אסף','כרמל','ברק','אורי','ענבר','תומר','ליה','שגיא','נטע'];
const UP={
  land:{ic:'🏞️',n:'הרחבת המתחם',max:4,base:45,d:l=>`מתחם בגודל ${l}. +${(l-1)*4} מקומות${unlockedAt(l).length?`. פותח לבנייה: ${unlockedAt(l).join(', ')}`:''}`},
  wall:{ic:'🧱',n:'חומה',max:6,base:30,d:l=>`חוזק ${wallMax(l)}. ${l<3?'עץ':l<5?'אבן':'פלדה'}`},
  tower:{ic:'🗼',n:'מגדלי שמירה',max:4,base:40,d:l=>l?`${l} מגדלים שיורים לבד`:'מגדל שיורה לבד, בלי אנשים'},
  gun:{ic:'🔫',n:'נשקייה',max:5,base:35,d:l=>`נזק של שומרים ושלך: דרגה ${l}`},
  house:{ic:'🛏️',n:'מגורים',max:6,base:25,d:l=>`מקום ל-${capOf(l)} אנשים`},
  farm:{ic:'🌱',n:'חממה',max:5,base:25,d:l=>`+${l*2} אוכל בכל בוקר, ומקום ל-${l} גננים (+3 לכל גנן)`},
  well:{ic:'🚰',n:'באר ומשאבה',max:5,base:25,d:l=>`+${l*2} מים בכל בוקר, ומקום ל-${l} שואבים (+3 לכל שואב)`},
  shop:{ic:'🪚',n:'סדנה',max:5,base:30,d:l=>`+${l*6} חומרים בכל בוקר`},
  kitchen:{ic:'🍲',n:'מטבח',max:3,base:25,d:l=>`${l===1?'מקום לטבח אחד':`מקום ל-${l} טבחים`}. כל טבח חוסך עד 3 מנות אוכל ביום`},
  wire:{ic:'⛓️',n:'תיל ומלכודות',max:3,base:30,d:l=>`זומבים נתקעים ליד החומה: איטיים ב-${l*18}% ונפגעים`},
  fuel:{ic:'⛽',n:'מאגר דלק',max:5,base:30,d:l=>`מחזיק עד ${fuelCap(l)} ⛽ לרכבים${l>1?`, ומוסיף ${l-1} ⛽ בכל בוקר`:''}`},
  clinic:{ic:'⛑️',n:'מרפאה',max:3,base:35,d:l=>l?`פצועים מחלימים מהר (דרגה ${l})`:'מקצרת את זמן ההחלמה'},
  radio:{ic:'📻',n:'מכשיר קשר',max:3,base:40,d:l=>l?`סיכוי ${l*25}% לניצול בשער בכל בוקר`:'מושך ניצולים למחנה'},
};
/* x,y in 0..1 on the map; t = travel seconds; r = risk 1..8 */
const LOC=[
 {id:'home',n:'המחנה',ic:'⛪',x:.5,y:.93,to:['mart','gas','houses']},
 {id:'mart',n:'מכולת נטושה',ic:'🏪',x:.2,y:.82,t:18,r:1,food:14,water:10,mat:4,sur:1,to:['school','park']},
 {id:'houses',n:'שכונת מגורים',ic:'🏘️',x:.52,y:.77,t:20,r:1,food:8,water:8,mat:14,sur:2,to:['school','police']},
 {id:'gas',n:'תחנת דלק',ic:'⛽',x:.82,y:.83,t:22,r:2,food:6,water:14,mat:16,sur:1,to:['police','factory']},
 {id:'park',n:'מאגר המים',ic:'💧',x:.14,y:.62,t:28,r:2,food:2,water:32,mat:4,sur:1,to:['farm']},
 {id:'school',n:'בית ספר',ic:'🏫',x:.4,y:.6,t:30,r:3,food:14,water:12,mat:18,sur:3,to:['farm','hospital']},
 {id:'police',n:'תחנת משטרה',ic:'🚓',x:.7,y:.63,t:32,r:4,food:6,water:6,mat:22,sur:2,gear:2,to:['hospital','mall']},
 {id:'factory',n:'מפעל',ic:'🏭',x:.88,y:.52,t:36,r:3,food:2,water:6,mat:55,sur:1,to:['mall']},
 {id:'farm',n:'חווה חקלאית',ic:'🚜',x:.18,y:.4,t:40,r:3,food:40,water:18,mat:12,sur:2,to:['camp']},
 {id:'hospital',n:'בית חולים',ic:'🏥',x:.48,y:.42,t:44,r:5,food:14,water:26,mat:20,sur:4,to:['camp','army']},
 {id:'mall',n:'קניון',ic:'🏬',x:.79,y:.35,t:46,r:5,food:36,water:30,mat:36,sur:3,to:['army']},
 {id:'camp',n:'מחנה פליטים',ic:'⛺',x:.25,y:.21,t:52,r:5,food:22,water:22,mat:14,sur:6,to:['tower']},
 {id:'army',n:'בסיס צבאי',ic:'🪖',x:.68,y:.19,t:58,r:7,food:30,water:30,mat:60,sur:3,gear:4,to:['tower']},
 {id:'tower',n:'תחנת השידור',ic:'📡',x:.47,y:.07,t:70,r:8,food:20,water:20,mat:30,sur:2,goal:1,to:[]},
];
const L=Object.fromEntries(LOC.map(l=>[l.id,l]));

let S, zs=[], shots=[], fx=[], spawnLeft=0, spawnT=0, tab='base', paused=false, speed=1, sel=null, team=1, muted=false, playing=false;

function wallMax(l){return 120+(l-1)*130}
function capOf(l){return 6+(l-1)*3+((S&&S.up.land||1)-1)*4}
const homeMax=300;
/* camp size needed before a building can be put up */
const REQ={farm:1,well:1,house:1,kitchen:1,wire:1,fuel:2,shop:2,gun:2,clinic:3,radio:3};
const unlockedAt=l=>Object.keys(REQ).filter(k=>REQ[k]===l&&l>1).map(k=>UP[k].n);
const locked=k=>(REQ[k]||1)>S.up.land;
/* camp jobs: slots come from the building */
const JOBS={guard:{ic:'💂',n:'שומר',t:'יורה על זומבים בלילה'},gardener:{ic:'🌱',n:'גנן',t:'+3 אוכל בבוקר',b:'farm'},water:{ic:'🚰',n:'שואב מים',t:'+3 מים בבוקר',b:'well'},
  cook:{ic:'🍲',n:'טבח',t:'חוסך עד 3 מנות אוכל',b:'kitchen'},builder:{ic:'🔨',n:'בנאי',t:'מתקן 10% מהחומה בבוקר',max:3},rest:{ic:'😴',n:'מנוחה',t:'לא עובד'}};
const slots=j=>JOBS[j].b?S.up[JOBS[j].b]:JOBS[j].max||99;
const inJob=j=>S.ppl.filter(p=>p.job===j).length;
const workers=j=>S.ppl.filter(p=>p.job===j&&!p.away&&!p.hurt).length;
function fuelCap(l){return 5+l*5}
function migrate(){S.up.land=S.up.land||1;S.up.fuel=S.up.fuel||0;S.up.kitchen=S.up.kitchen||0;S.up.wire=S.up.wire||0;if(S.fuel==null)S.fuel=6;S.hero=S.hero||{hurt:0}}
const heroAway=()=>S.trips.some(t=>t.hero);
function person(){const used=new Set(S.ppl.map(p=>p.name));const free=NAMES.filter(n=>!used.has(n));
  return {id:++S.nid,name:free.length?free[rint(0,free.length-1)]:'ניצול '+S.nid,job:'guard',hurt:0,away:false,cd:0}}
function fresh(){S={day:1,night:false,t:0,food:24,water:24,mat:75,fuel:0,hero:{hurt:0},gren:2,gear:0,nid:0,ppl:[],
  up:{land:1,fuel:0,kitchen:0,wire:0,wall:1,tower:0,gun:1,house:1,farm:0,well:0,shop:0,clinic:0,radio:0},wall:wallMax(1),home:homeMax,
  visits:{},trips:[],kills:0,final:false,won:false};
  for(let i=0;i<4;i++)S.ppl.push(person());zs=[];shots=[];fx=[];spawnLeft=0;sel=null}
function save(){if(!playing)return;try{localStorage.setItem(KEY,JSON.stringify({S,zs,spawnLeft}))}catch(e){}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.S&&d.S.ppl)return d}catch(e){}return null}

/* sound */
let ac=null;
function beep(f,d=.08,v=.05,type='square'){if(muted||!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
function audio(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}}

function toast(msg){const d=document.createElement('div');d.textContent=msg;const t=$('toast');t.appendChild(d);while(t.children.length>3)t.firstChild.remove();setTimeout(()=>d.remove(),5200)}

/* ---------- world (units: 400x400 square around the shelter) ---------- */
const C0=200;
const WR=()=>125+((S.up.land||1)-1)*32;
const guardRange=()=>135+(WR()-92)*.8;
const guards=()=>S.ppl.filter(p=>!p.away&&!p.hurt&&p.job==='guard');
const homePpl=()=>S.ppl.filter(p=>!p.away);
function guardPos(i,n){const a=-Math.PI/2+i*TAU/Math.max(n,1);const k=WR()*.84/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));return[C0+Math.cos(a)*k,C0+Math.sin(a)*k]}
const towerPos=i=>{const W=WR();return[[C0-W,C0-W],[C0+W,C0+W],[C0+W,C0-W],[C0-W,C0+W]][i]};

function startNight(){if(S.night||!playing)return;S.snap=null;S.snap=JSON.stringify(S);S.night=true;S.t=0;spawnLeft=S.final?65:Math.min(70,4+S.day*3);spawnT=.5;
  toast(S.final?'📡 השידור יצא... כל הזומבים בדרך! החזק מעמד!':`🌙 לילה ${S.day}: ${spawnLeft} זומבים מתקרבים`);beep(110,.6,.09,'sawtooth');setTab('base')}
function spawn(){const side=rint(0,3),E=WR()+rnd(110,150),p=C0+rnd(-E,E),lo=C0-E,hi=C0+E;
  const [x,y]=side===0?[p,lo]:side===1?[hi,p]:side===2?[p,hi]:[lo,p];
  const d=S.final?14:S.day, roll=Math.random();
  const kind=d>=6&&roll<.1?'big':d>=3&&roll<.3?'fast':'norm';
  const hp=(24+d*6.5)*(kind==='big'?3.5:kind==='fast'?.6:1);
  zs.push({x,y,hp,max:hp,kind,v:(kind==='fast'?34:kind==='big'?11:19)*rnd(.85,1.15),dmg:(kind==='big'?12:4)+d*.35,w:rnd(0,TAU),in:false})}
function hit(z,d){z.hp-=d;fx.push({x:z.x+rnd(-3,3),y:z.y+rnd(-3,3),t:.35,c:'#8fbf3a',r:2.5});
  if(z.hp<=0){const i=zs.indexOf(z);if(i>=0){zs.splice(i,1);S.kills++;fx.push({x:z.x,y:z.y,t:6,c:'#3d5a1f',r:z.kind==='big'?11:7,pool:1})}}}
function nearest(x,y,range){let best=null,bd=range*range;for(const z of zs){const d=(z.x-x)**2+(z.y-y)**2;if(d<bd){bd=d;best=z}}return best}
function shoot(x,y,z,d){shots.push({x,y,x2:z.x,y2:z.y,t:.09});hit(z,d)}
const gunDmg=()=>9+S.up.gun*4+Math.min(S.gear,12)*.5;

function step(dt){
  if(!playing||paused)return;
  S.t+=dt;
  /* expeditions */
  for(const tr of S.trips.slice()){tr.left-=dt;if(tr.left<=0)arrive(tr)}
  if(!playing)return;
  /* effects */
  for(const f of fx)f.t-=dt;fx=fx.filter(f=>f.t>0);for(const s of shots)s.t-=dt;shots=shots.filter(s=>s.t>0);
  if(!S.night){if(S.t>=DAY)startNight();return}
  spawnT-=dt;if(spawnLeft>0&&spawnT<=0){spawn();spawnLeft--;spawnT=S.final?.45:clamp(1.5-S.day*.08,.5,1.5)}
  for(const z of zs.slice()){
    const dx=C0-z.x,dy=C0-z.y,cheb=Math.max(Math.abs(dx),Math.abs(dy));
    const W=WR(),stop=z.in?28:(S.wall>0?W+9:28);
    z.w+=dt*7;
    const snag=S.up.wire&&!z.in&&cheb<W+40;if(snag){z.hp-=S.up.wire*2.2*dt;if(z.hp<=0){hit(z,0);continue}}
    if(cheb>stop){const d=Math.hypot(dx,dy),v=z.v*(snag?1-S.up.wire*.18:1);z.x+=dx/d*v*dt;z.y+=dy/d*v*dt}
    else if(!z.in&&S.wall>0){S.wall=Math.max(0,S.wall-z.dmg*dt);if(S.wall===0){toast('💥 החומה נפרצה!');beep(70,.5,.12,'sawtooth')}}
    else{S.home-=z.dmg*dt;if(S.home<=0){S.home=0;return lose('הזומבים פרצו למקלט.')}}
    if(cheb<=W-4)z.in=true;
  }
  const g=guards();
  g.forEach((p,i)=>{p.cd-=dt;if(p.cd<=0){const[x,y]=guardPos(i,g.length);const z=nearest(x,y,guardRange());if(z){p.cd=rnd(.95,1.25);shoot(x,y,z,gunDmg());beep(420,.04,.015)}}});
  S.tcd=S.tcd||[0,0,0,0];
  for(let i=0;i<S.up.tower;i++){S.tcd[i]-=dt;if(S.tcd[i]<=0){const[x,y]=towerPos(i);const z=nearest(x,y,170+(WR()-92)*.9);if(z){S.tcd[i]=.8;shoot(x,y,z,gunDmg()*1.3)}}}
  if(spawnLeft===0&&zs.length===0)dawn();
}

function dawn(){
  if(S.final){S.final=false;S.won=true;S.night=false;S.t=0;save();return modal(`<h1>🚁 ניצחתם!</h1><p>החזקתם מעמד והמסוקים הגיעו. ${S.ppl.length} ניצולים פונו, ביום ${S.day}. ${S.kills} זומבים חוסלו.</p>`,[['להמשיך לשרוד',()=>{morning()}],['משחק חדש',newGame]])}
  S.night=false;S.t=0;morning()}
function morning(){
  S.day++;const u=S.up,rep=[];
  const gard=Math.min(workers('gardener'),u.farm),pump=Math.min(workers('water'),u.well),cooks=Math.min(workers('cook'),u.kitchen),bld=Math.min(workers('builder'),3);
  const food=u.farm*2+gard*3,water=u.well*2+pump*3,mat=u.shop*6;S.food+=food;S.water+=water;S.mat+=mat;S.fuel=Math.min(fuelCap(u.fuel),S.fuel+Math.max(0,u.fuel-1));S.hero.hurt=Math.max(0,S.hero.hurt-1);
  rep.push(`ייצור: 🥫${food} 💧${water} 🧱${mat}`);
  const n=S.ppl.length,eat=n-Math.min(cooks*3,Math.floor(n*.4)),sf=Math.max(0,eat-S.food),sw=Math.max(0,n-S.water);S.food=Math.max(0,S.food-eat);S.water=Math.max(0,S.water-n);
  rep.push(`אכלו ${eat} מנות ושתו ${n}${cooks?` (הטבחים חסכו ${n-eat})`:''}`);
  if(bld){S.wall=Math.min(wallMax(u.wall),S.wall+wallMax(u.wall)*.1*bld);rep.push('🔨 הבנאים תיקנו את החומה')}
  const short=Math.max(sf,sw);
  if(short){const gone=Math.ceil(short/3);for(let i=0;i<gone;i++){const h=homePpl();if(!h.length)break;const p=h[rint(0,h.length-1)];S.ppl.splice(S.ppl.indexOf(p),1);rep.push(`⚠️ ${p.name} עזב/ה: חסר ${sf?'אוכל':'מים'}`)}}
  for(const p of S.ppl)if(p.hurt){p.hurt=Math.max(0,p.hurt-1);if(!p.hurt)rep.push(`${p.name} החלים/ה`)}
  S.wall=Math.min(wallMax(u.wall),S.wall+wallMax(u.wall)*.2);S.home=Math.min(homeMax,S.home+25);
  S.gren=Math.min(5,S.gren+1);
  if(u.radio&&S.ppl.length<capOf(u.house)&&Math.random()<u.radio*.25){const p=person();S.ppl.push(p);rep.push(`📻 ${p.name} הגיע/ה לשער`)}
  if(!S.ppl.length)return lose('לא נשאר אף אחד במחנה.');
  save();beep(660,.15);beep(880,.25);render();
  modal(`<div class="big">☀️</div><h1>שרדתם את הלילה! יום ${S.day}</h1><ul>${rep.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`,[['ליום חדש',()=>{}]])}
function lose(why){playing=false;const snap=S.snap;try{localStorage.removeItem(KEY)}catch(e){}
  modal(`<h1>☠️ המחנה נפל</h1><p>${why}<br>שרדתם ${S.day} ימים וחיסלתם ${S.kills} זומבים.</p>`,[...(snap?[['🔁 לנסות את הלילה שוב',()=>retry(snap)]]:[]),['משחק חדש',newGame]])}
function retry(snap){S=JSON.parse(snap);migrate();zs=[];shots=[];fx=[];spawnLeft=0;S.t=Math.min(S.t,DAY-25);S.wall=Math.max(S.wall,wallMax(S.up.wall)*.6);S.home=Math.max(S.home,150);playing=true;setTab('base');save();toast('יש לכם עוד כמה רגעים להתכונן')}

/* ---------- expeditions ---------- */
const visible=id=>id==='home'||LOC.some(l=>(l.id==='home'||S.visits[l.id])&&l.to.includes(id));
const power=n=>n*(1+Math.min(S.gear,12)*.08+(S.up.gun-1)*.12);
const injuryP=(l,n,car,hero)=>clamp((l.r*1.25-power(n))/(l.r*1.25)*.5+.04,.04,.6)*(car?.55:1)*(hero?.7:1);
const FUEL={houses:1,gas:8,factory:4,police:3,army:8,mall:4,farm:2,camp:2,tower:2};
const fuelCost=l=>Math.ceil(l.t/20);
function send(id,n,car,hero){
  if(car&&!S.up.fuel)return;
  const l=L[id];const free=S.ppl.filter(p=>!p.away&&!p.hurt);
  if(!l||!visible(id)||n<1||n>free.length||S.trips.some(t=>t.id===id))return;
  if(car&&S.fuel<fuelCost(l))return;if(hero&&(heroAway()||S.hero.hurt))return;
  if(car)S.fuel-=fuelCost(l);
  const rank=p=>p.job==='rest'?2:p.job==='guard'?1:0;const crew=[...free].sort((a,b)=>rank(a)-rank(b)).slice(-n);crew.forEach(p=>p.away=true);
  const dur=Math.round(l.t*(car?.4:1));S.trips.push({id,who:crew.map(p=>p.id),left:dur,dur,car:!!car,hero:!!hero});toast(`${car?'🚗':'🚶'} ${n}${hero?' + הגיבור':''} יצאו אל ${l.n}`);save();render()}
function arrive(tr){
  S.trips.splice(S.trips.indexOf(tr),1);const l=L[tr.id];
  const crew=S.ppl.filter(p=>tr.who.includes(p.id));const fight=tr.fight||{risk:1,loot:1},boost=(tr.car?1.25:1)*(tr.hero?1.2:1)*fight.loot;
  const risk=injuryP(l,crew.length,tr.car,tr.hero)*fight.risk,lines=[];let back=[];
  for(const p of crew){p.away=false;
    if(Math.random()<risk){if(Math.random()<.25){S.ppl.splice(S.ppl.indexOf(p),1);lines.push(`💀 ${p.name} לא חזר/ה`);continue}
      p.hurt=Math.max(1,3-Math.ceil(S.up.clinic/1.5));lines.push(`🩸 ${p.name} נפצע/ה (${p.hurt} ימים)`)}
    back.push(p)}
  if(!back.length){toast(`☠️ אף אחד לא חזר מ${l.n}`);lines.forEach(toast);if(!S.ppl.length)return lose('הצוות האחרון לא חזר.');save();render();return}
  const v=S.visits[l.id]||0, k=Math.min(1,.35+crew.length*.17)*Math.max(.35,1-v*.2)*(back.length/crew.length*.5+.5)*boost;
  const f=Math.round(l.food*k*rnd(.8,1.2)),w=Math.round(l.water*k*rnd(.8,1.2)),m=Math.round(l.mat*k*rnd(.8,1.2));
  const fu=Math.min(fuelCap(S.up.fuel)-S.fuel,Math.round((FUEL[l.id]||0)*k));S.food+=f;S.water+=w;S.mat+=m;S.fuel+=Math.max(0,fu);S.visits[l.id]=v+1;
  let found=v===0?l.sur:(Math.random()<.25?1:0),got=0,left=0;
  for(let i=0;i<found;i++){if(S.ppl.length<capOf(S.up.house)){const p=person();S.ppl.push(p);got++}else left++}
  if(got)lines.push(`🙋 ${got} ניצולים הצטרפו`);
  if(left)lines.push(`🛏️ ${left} ניצולים נשארו בחוץ, אין מקום. שדרג מגורים`);
  if(l.gear&&v===0){S.gear+=l.gear;S.gren=Math.min(5,S.gren+2);lines.push('🔫 נמצא נשק חדש!')}
  if(v===0&&l.to.length)lines.push('🗺️ התגלו מקומות חדשים');
  toast(`✅ חזרו מ${l.n}: 🥫${f} 💧${w} 🧱${m}${fu>0?` ⛽${fu}`:''}`);lines.forEach(toast);beep(740,.12);
  save();
  if(l.goal&&v===0&&!S.won){S.final=true;modal('<h1>📡 תחנת השידור</h1><p>שלחתם קריאת חילוץ. המסוקים יגיעו עם שחר, אבל השידור משך את כל הזומבים באזור.</p><p>תקנו את החומה, השאירו שומרים, והחזיקו מעמד בלילה האחרון.</p>',[['להתכונן',()=>{if(S.night){spawnLeft+=65;S.final=true}render()}]])}
  render()}

/* ---------- actions ---------- */
const costOf=k=>Math.round(UP[k].base*Math.pow(1.6,S.up[k]-(['land','wall','gun','house'].includes(k)?1:0)));
const EXTRA={house:['food','water'],land:['food','water'],clinic:['water'],radio:['food'],farm:['water'],shop:['food'],fuel:['food'],kitchen:['water']};
function price(k){const c=costOf(k),p={mat:c,food:0,water:0};for(const r of EXTRA[k]||[])p[r]=Math.max(2,Math.round(c/12));return p}
const canPay=k=>{if(S.up[k]>=UP[k].max||(!S.up[k]&&locked(k)))return false;const p=price(k);return S.mat>=p.mat&&S.food>=p.food&&S.water>=p.water};
function upgrade(k){const u=UP[k];if(!canPay(k))return;const p=price(k);S.mat-=p.mat;S.food-=p.food;S.water-=p.water;
  const before=wallMax(S.up.wall);S.up[k]++;if(k==='wall')S.wall+=wallMax(S.up.wall)-before;
  toast(`⬆️ ${u.n}: דרגה ${S.up[k]}`);beep(520,.1);save();render()}
function repair(){const miss=wallMax(S.up.wall)-S.wall;if(miss<1||S.mat<1)return;
  const hp=Math.min(miss,60,S.mat*6);S.wall+=hp;S.mat-=Math.ceil(hp/6);beep(300,.08);save();render()}
function grenade(x,y){if(S.gren<1||!zs.length)return;S.gren--;
  if(x==null){let best=null,bn=-1;for(const z of zs){if(Math.max(Math.abs(z.x-C0),Math.abs(z.y-C0))>WR()+100)continue;const n=zs.filter(o=>(o.x-z.x)**2+(o.y-z.y)**2<3600).length;if(n>bn){bn=n;best=z}}best=best||zs[0];x=best.x;y=best.y}
  for(const z of zs.slice())if((z.x-x)**2+(z.y-y)**2<3600)hit(z,110+S.day*5);
  fx.push({x,y,t:.4,c:'#ffb13b',r:60,boom:1});beep(60,.45,.15,'sawtooth');render()}
let lastTap=0;
function tapAt(px,py){
  if(!playing||modalOpen)return;
  if(!S.night){const k=hitBuilding(px,py);if(k){if(k==='map'||k==='crew')setTab(k);else building(k)}return}
  tapShoot(pickZombie(px,py))}
function building(k){const u=UP[k],l=S.up[k],full=l>=u.max,p=full?null:price(k),ok=canPay(k);
  if(!l&&locked(k))return modal(`<div class="big">🔒</div><h1>${u.n}</h1><p style="text-align:center">קודם צריך להרחיב את המחנה לדרגה ${REQ[k]}.</p>`,[['🏞️ להרחבת המתחם',()=>building('land')],['סגור',()=>{}]]);
  const chip=(ic,need,have)=>need?`<span class="${have<need?'no':''}">${ic} ${need}</span>`:'';
  modal(`<div class="big">${u.ic}</div><h1>${u.n}</h1><p style="text-align:center">${l?`דרגה ${l} מתוך ${u.max}<br>עכשיו: ${u.d(l)}`:'עוד לא נבנה'}${full?'':`<br><b>${l?'אחרי השיפור':'אחרי הבנייה'}: ${u.d(l+1)}</b>`}</p>`+
   (full?'<p style="text-align:center">✅ בדרגה הגבוהה ביותר</p>':`<div class="cost">${chip('🧱',p.mat,S.mat)}${chip('🥫',p.food,S.food)}${chip('💧',p.water,S.water)}</div>`+(ok?'':'<p style="text-align:center">חסרים מצרכים. שלחו צוות למסע דרך המפה.</p>')),
   ok?[[l?'⬆️ לשפר':'🔨 לבנות',()=>upgrade(k)],['סגור',()=>{}]]:full?[['סגור',()=>{}]]:[['🗺️ למפה',()=>setTab('map')],['סגור',()=>{}]])}
function tapShoot(z){if(!z||!S.night||paused||!playing)return;const now=performance.now();if(now-lastTap<180)return;
  if(heroAway()){lastTap=now+2500;toast('🦸 הגיבור במסע. השומרים נלחמים לבד');return}lastTap=now;shoot(C0,C0+32,z,22+S.up.gun*6);beep(200,.06,.06)}

/* ---------- UI ---------- */
function setHTML(el,h){if(el._h!==h){el._h=h;el.innerHTML=h}}
function hud(){
  if(!S)return;
  $('day').textContent=S.night?`🌙 לילה ${S.day} · נשארו ${spawnLeft+zs.length}`:`☀️ יום ${S.day} · לילה בעוד ${Math.max(0,Math.ceil(DAY-S.t))}`;
  $('bar').style.width=(S.night?100:clamp(S.t/DAY*100,0,100))+'%';$('bar').style.background=S.night?'#5b6fd0':'#e0b450';
  const n=S.ppl.length;
  setHTML($('res'),`<span class="${S.food<n?'low':''}">🥫 ${S.food}</span><span class="${S.water<n?'low':''}">💧 ${S.water}</span><span>🧱 ${S.mat}</span><span>⛽ ${S.fuel}</span><button id="bCrew">👥 ${n}/${capOf(S.up.house)}</button>`);
  $('bNight').disabled=S.night;$('bNight').textContent=S.night?`🔫 נגעו בזומבים`:'🌙 הבא את הלילה';
  const gb=$('bGre');gb.textContent=`💣 רימון (${S.gren})`;gb.disabled=!S.night||S.gren<1||!zs.length;
  $('bFix').style.display=$('bGre').style.display=S.night?'':'none';$('bMap').style.display=$('bNight').style.display=S.night?'none':'';
  $('bFix').disabled=S.mat<1||wallMax(S.up.wall)-S.wall<1}
const has=k=>canPay(k);
function goal(){
  const n=S.ppl.length,free=S.ppl.filter(p=>!p.away&&!p.hurt).length,left=Math.ceil(DAY-S.t),seen=Object.keys(S.visits).length;
  const miss=wallMax(S.up.wall)-S.wall,prog=`המטרה: 📡 תחנת השידור · ביקרתם ב־${seen} מתוך ${LOC.length-1} מקומות`;
  if(S.night){if(S.wall<wallMax(S.up.wall)*.35&&S.mat>0)return['🧱 החומה נשברת!','לחצו "תיקון חומה" למטה','תקן','fix'];
    return['🌙 זומבים תוקפים!','נגעו בזומבי (חץ אדום) כדי לירות בו'+(S.gren?'. יש גם רימון':''),S.gren&&zs.length>4?'💣 רימון':'','gre']}
  if(S.final)return['📡 הלילה האחרון!',`תקנו את החומה, שדרגו, ואז הביאו את הלילה`,'🌙 לילה','night'];
  if(!seen&&!S.trips.length)return['צעד ראשון: להביא אוכל ומים','פתחו את המפה, בחרו עיגול כתום ושלחו 2 אנשים','🗺️ למפה','map'];
  if(!S.trips.length&&free>=2&&left>18)return[S.food<n||S.water<n?'⚠️ חסר אוכל או מים!':'שלחו צוות למסע',prog,'🗺️ למפה','map'];
  if(miss>wallMax(S.up.wall)*.35&&S.mat>0)return['🧱 החומה פגועה','תקנו אותה לפני הלילה','תקן','fix'];
  if(!S.up.farm&&has('farm'))return['בנו חממה','בלי חממה אין אוכל בבוקר. לחצו על המגרש המסומן במחנה','',''];
  if(!S.up.well&&has('well'))return['בנו באר','בלי באר אין מים בבוקר. לחצו על המגרש המסומן במחנה','',''];
  if(workers('guard')>2&&['gardener','water','cook'].some(k=>inJob(k)<Math.min(slots(k),1)))return['יש עבודה פנויה','תנו לשורד תפקיד: גנן, שואב מים או טבח','👥 תפקידים','crew'];
  if(Object.keys(UP).some(has))return['אפשר לשפר מבנה','לחצו על מבנה עם חץ ירוק ⬆️','',''];
  if(S.trips.length)return['🚶 הצוות בדרך',`חוזר בעוד ${Math.ceil(Math.max(...S.trips.map(t=>t.left)))} שניות. ${prog}`,'',''];
  return['אפשר להביא את הלילה',`או לחכות: הלילה מגיע בעוד ${Math.max(0,left)} שניות`,'🌙 לילה','night']}
let goalAct='';
function goalBar(){const[h,t,b,a]=goal();goalAct=a;setHTML($('goalTx'),`<b>${h}</b>${t}`);setHTML($('goalBtn'),b)}
$('goalBtn').onclick=()=>{audio();if(goalAct==='fix')repair();else if(goalAct==='gre')grenade();else if(goalAct==='night'){startNight();render()}else if(goalAct)setTab(goalAct)};
$('bMap').onclick=()=>{audio();setTab('map')};$('panelX').onclick=()=>{audio();setTab('base')};
$('res').addEventListener('click',e=>{if(e.target.closest('#bCrew')){audio();setTab(tab==='crew'?'base':'crew')}});

/* ---------- story + help ---------- */
const STORY=[['🧟','מה קרה?','לפני שלושה שבועות פרצה מגפה. העיר מלאה זומבים. אתם <b>הגיבור</b>, בראש קבוצה קטנה של ניצולים שהתבצרה בכנסייה ישנה.'],
 ['📡','לאן רוצים להגיע?','בצפון יש <b>תחנת שידור</b>. אם תגיעו אליה ותשרדו עוד לילה אחד, יבואו מסוקים לחלץ את כולם. בשביל להגיע צריך לגלות את הדרך, מקום אחרי מקום.'],
 ['☀️','מה עושים ביום?','1. 🗺️ <b>מפה</b>: שולחים אנשים להביא אוכל, מים, חומרים וניצולים.<br>2. 🏗️ <b>מבנים</b>: בהתחלה יש רק כנסייה וחומה. בונים לבד, וכדי לפתוח עוד מבנים מרחיבים את המחנה.  לוחצים על מבנה במחנה (או על החומה) כדי לבנות או לשפר. חץ ירוק ⬆️ = יש מספיק מצרכים. מגרש מסומן בחבל = עוד לא נבנה.<br>3. 👥 <b>תפקידים</b>: לוחצים על הכנסייה ונותנים לשורדים עבודה: שומר, גנן, טבח ועוד.<br>4. 🚗 למסע אפשר לצאת ברגל או ברכב (צריך ⛽), ואפשר לצאת עם הגיבור ולהילחם בדרך.<br>בכל בוקר כל אדם אוכל ושותה מנה אחת.'],
 ['🌙','ומה בלילה?','הזומבים תוקפים. מי שנשאר במחנה שומר ויורה לבד, ואתם עוזרים: <b>נוגעים בזומבי</b> כדי לירות בו.<br>גרירה מסובבת את המצלמה, שתי אצבעות מקרבות.']];
function story(i,done){const[ic,h,t]=STORY[i],last=i===STORY.length-1;
  modal(`<div class="big">${ic}</div><h1>${h}</h1><p>${t}</p>`,[[last?'יאללה, מתחילים':`הבא (${i+1}/${STORY.length})`,()=>last?done():story(i+1,done)],...(last?[]:[['דלג',done]])])}
$('bHelp').onclick=()=>{audio();if(!modalOpen)story(0,()=>{})};

function render(){
  hud();goalBar();const p=$('panel');p.style.display=tab==='base'?'none':'block';$('panelX').style.display=tab==='base'?'none':'block';$('actions').style.display=tab==='base'?'flex':'none';
  if(tab==='crew'){const jobs=Object.entries(JOBS);
    setHTML(p,`<h2>האנשים במחנה (${S.ppl.length}) · תפקידים</h2><div class="card"><span class="tx">${jobs.map(([k,j])=>`${j.ic} <b class="in">${j.n}</b> ${j.t} · ${inJob(k)}${j.b||j.max?`/${slots(k)}`:''}${j.b&&!S.up[j.b]?` (צריך לבנות ${UP[j.b].n})`:''}`).join('<br>')}</span></div>`+
    S.ppl.map(q=>`<div class="card col"><span class="tx"><b>${q.away?'🎒':q.hurt?'🩹':(JOBS[q.job]||JOBS.rest).ic} ${esc(q.name)}</b>${q.away?'במסע':q.hurt?`פצוע/ה, עוד ${q.hurt} ימים`:''}</span>${q.away||q.hurt?'':`<div class="jobs">${jobs.map(([k,j])=>`<button data-job="${k}:${q.id}" class="${q.job===k?'on':''}" ${q.job!==k&&inJob(k)>=slots(k)?'disabled':''}>${j.ic} ${j.n}</button>`).join('')}</div>`}</div>`).join('')+'<button data-act="new">🔄 משחק חדש</button>')}
  else if(tab==='map'){
    if(!$('map')){p._h=null;p.innerHTML='<canvas id="map"></canvas><div id="loc"></div>';$('map').addEventListener('click',mapTap)}
    drawMap();locCard()}
  if(tab!=='map')return}
function drawMap(){
  const c=$('map'),w=c.clientWidth||340,h=Math.round(w*1.08),d=Math.min(devicePixelRatio||1,2);
  if(c.width!==Math.round(w*d)){c.width=w*d;c.height=h*d;c.style.height=h+'px'}
  const m=c.getContext('2d');m.setTransform(d,0,0,d,0,0);m.fillStyle='#2a3328';m.fillRect(0,0,w,h);
  const P=l=>[l.x*(w-60)+30,l.y*(h-50)+22];
  for(const l of LOC)for(const t of l.to){if(!visible(l.id)||!(l.id==='home'||S.visits[l.id]))continue;const[a,b]=P(l),[x,y]=P(L[t]);m.strokeStyle='#8d8a6e';m.lineWidth=3;m.setLineDash([6,5]);m.beginPath();m.moveTo(a,b);m.lineTo(x,y);m.stroke()}
  m.setLineDash([]);m.textAlign='center';m.textBaseline='middle';
  for(const l of LOC){const[x,y]=P(l),v=visible(l.id);
    m.fillStyle=l.id===sel?'#e0b450':v?(S.visits[l.id]||l.id==='home'?'#5f7a4a':'#b4552d'):'#444b42';m.beginPath();m.arc(x,y,19,0,TAU);m.fill();
    m.fillStyle='#fff';m.font=(v?20:16)+'px system-ui';m.fillText(v?l.ic:(l.goal?'📡':'❓'),x,y+1);
    if(v){m.font='bold 10px system-ui';m.strokeStyle='#000b';m.lineWidth=3;m.strokeText(l.n,x,y+27);m.fillStyle='#fff';m.fillText(l.n,x,y+27)}}
  for(const tr of S.trips){const[a,b]=P(L.home),[x,y]=P(L[tr.id]),k=1-tr.left/tr.dur,q=k<.5?k*2:2-k*2;m.font='18px system-ui';m.fillStyle='#fff';m.fillText('🚶',a+(x-a)*q,b+(y-b)*q)}}
function mapTap(e){const c=$('map'),r=c.getBoundingClientRect(),w=r.width,h=r.height,x=e.clientX-r.left,y=e.clientY-r.top;
  const hitL=LOC.find(l=>l.id!=='home'&&visible(l.id)&&Math.hypot(l.x*(w-60)+30-x,l.y*(h-50)+22-y)<30);
  if(hitL){sel=hitL.id;team=Math.max(1,Math.ceil(S.ppl.filter(p=>!p.away&&!p.hurt).length/2));render();$('loc').scrollIntoView({block:'end',behavior:'smooth'})}}
function locCard(){
  const box=$('loc');if(!box)return;const free=S.ppl.filter(p=>!p.away&&!p.hurt).length;
  if(!sel){setHTML(box,'<div class="card"><span class="ic">👆</span><span class="tx"><b>בחרו מקום במפה</b>כתום = עוד לא ביקרתם (יש ניצולים). כל ביקור ראשון חושף מקומות חדשים.</span></div>');return}
  const l=L[sel],tr=S.trips.find(t=>t.id===sel),v=S.visits[sel]||0;team=clamp(team,1,Math.max(1,free));
  const cost=fuelCost(l),heroFree=!heroAway()&&!S.hero.hurt;if(S.fuel<cost||!S.up.fuel)byCar=false;if(!heroFree)heroGo=false;
  const dur=Math.round(l.t*(byCar?.4:1)),risk=injuryP(l,team,byCar,heroGo),rt=risk<.12?'🟢 נמוך':risk<.28?'🟡 בינוני':'🔴 גבוה';
  const loot=[l.food>=20?'הרבה אוכל':l.food>=8?'אוכל':'',l.water>=20?'הרבה מים':l.water>=8?'מים':'',l.mat>=30?'הרבה חומרים':l.mat>=10?'חומרים':'',l.gear?'נשק':''].filter(Boolean).join(', ');
  setHTML(box,`<div class="card"><span class="ic">${l.ic}</span><span class="tx"><b>${l.n}</b>${loot} · ${v?'כבר ביקרתם (פחות שלל)':'🙋 יש שם ניצולים'}${FUEL[l.id]?', דלק':''}<br>זמן הלוך ושוב: ${dur} שניות</span></div>`+
   (tr?`<div class="card"><span class="ic">🚶</span><span class="tx"><b>הצוות בדרך</b>חוזר בעוד ${Math.ceil(tr.left)} שניות</span></div>`:
   `<div class="pick"><button data-mode="foot" class="${byCar?'':'on'}">🚶 רגלי<small>חינם, לאט</small></button><button data-mode="car" class="${byCar?'on':''}" ${S.fuel<cost||!S.up.fuel?'disabled':''}>🚗 רכב · ⛽${cost}<small>${!S.up.fuel?'צריך לבנות מאגר דלק':S.fuel<cost?'אין מספיק דלק':'מהר, בטוח, יותר שלל'}</small></button></div><button class="hero ${heroGo?'on':''}" data-hero="1" ${heroFree?'':'disabled'}>🦸 ${heroGo?'✓ הגיבור מצטרף':'לצרף את הגיבור'}<small>${S.hero.hurt?'הגיבור פצוע, ינוח עד הבוקר':heroAway()?'הגיבור כבר במסע':'בדרך תילחמו בזומבים. כשהוא בחוץ אין ירי בנגיעה במחנה'}</small></button><div class="step"><button data-team="-1">−</button><span>${free?team:0} אנשים</span><button data-team="1">+</button></div><div style="text-align:center;margin-bottom:8px;font-size:13px">סיכון לפציעה לכל אדם: ${rt} (${Math.round(risk*100)}%) · יותר אנשים = בטוח יותר ויותר שלל</div><button class="go" style="width:100%" data-send="${l.id}" ${free?'':'disabled'}>${byCar?'🚗':'🎒'} שלח למסע</button>`))}
function setTab(t){tab=t;const p=$('panel');p._h=null;p.innerHTML='';p.scrollTop=0;render()}

/* taps: pointerdown keeps buttons responsive while the panel refreshes */
$('panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;audio();const d=b.dataset;
  if(d.mode){byCar=d.mode==='car';render()}else if(d.hero){heroGo=!heroGo;render()}else if(d.send){send(d.send,team,byCar,heroGo);heroGo=false;render()}else if(d.team){team+=+d.team;render()}
  else if(d.job){const[j,id]=d.job.split(':');const p=S.ppl.find(x=>x.id===+id);if(p){p.job=j;save();render()}}
  else if(d.act==='new')modal('<h1>להתחיל מחדש?</h1><p>ההתקדמות הנוכחית תימחק.</p>',[['כן, משחק חדש',newGame],['ביטול',()=>{}]])});
$('bFix').onclick=()=>{audio();repair()};$('bGre').onclick=()=>{audio();grenade()};$('bNight').onclick=()=>{audio();startNight();render()};
$('bPause').onclick=()=>{paused=!paused;$('bPause').textContent=paused?'▶️':'⏸';if(paused)toast('⏸ המשחק מושהה')};
$('bSpd').onclick=()=>{speed=speed===1?2:1;$('bSpd').textContent='x'+speed};
$('bSnd').onclick=()=>{muted=!muted;audio();$('bSnd').textContent=muted?'🔇':'🔊'};

let modalOpen=false;
function modal(html,btns){modalOpen=true;const b=$('box');b.innerHTML=html;btns.forEach(([t,fn],i)=>{const x=document.createElement('button');x.textContent=t;if(!i)x.className='go';x.onclick=()=>{audio();$('modal').style.display='none';modalOpen=false;fn()};b.appendChild(x)});$('modal').style.display='flex'}
function newGame(){modalOpen=false;$('modal').style.display='none';fresh();playing=true;setTab('base');save();story(0,()=>{})}
function boot(){
  const d=load();fresh();resize();render();
  modal('<div class="big">🧟</div><h1>המקלט האחרון</h1><p style="text-align:center">להחזיק את הכנסייה, למצוא ניצולים, ולהגיע לתחנת השידור.</p>',d?[[`להמשיך מיום ${d.S.day}`,()=>{S=d.S;migrate();zs=d.zs||[];spawnLeft=d.spawnLeft||0;playing=true;render()}],['משחק חדש',newGame]]:[['להתחיל',newGame]])}

let byCar=false,heroGo=false,fighting=false;
/* the hero fights on the way: tap the zombies before they reach the team */
function encounter(tr){
  const l=L[tr.id],total=4+l.r*2;fighting=true;
  modal(`<h1>⚔️ זומבים בדרך אל ${l.n}!</h1><p id="ftx" style="text-align:center">נגעו בכל זומבי לפני שיגיע לצוות</p><canvas id="fight"></canvas>`,[]);
  const c=$('fight'),w=c.clientWidth||300,h=320,d=Math.min(devicePixelRatio||1,2);c.width=w*d;c.height=h*d;const m=c.getContext('2d');m.setTransform(d,0,0,d,0,0);
  const zz=[],pop=[];let made=0,wait=.6,kills=0,hits=0,last=performance.now(),over=false;
  c.addEventListener('pointerdown',e=>{if(over)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)*w/r.width,y=(e.clientY-r.top)*h/r.height;
    for(let i=zz.length-1;i>=0;i--){const z=zz[i];if(Math.hypot(z.x-x,z.y-y)<34){beep(200,.06,.06);if(--z.hp<=0){zz.splice(i,1);kills++;pop.push({x:z.x,y:z.y,t:.35})}return}}});
  function loop(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;wait-=dt;
    if(made<total&&wait<=0){const big=l.r>=5&&made%4===3;zz.push({x:30+Math.random()*(w-60),y:-20,v:42+l.r*5+Math.random()*25,hp:big?2:1,big});made++;wait=Math.max(.45,1-l.r*.06)}
    m.fillStyle='#3d4a31';m.fillRect(0,0,w,h);m.fillStyle='#55534b';m.fillRect(w*.28,0,w*.44,h);m.fillStyle='#e0b450';m.fillRect(0,h-52,w,3);
    m.textAlign='center';m.textBaseline='middle';m.font='30px system-ui';m.fillText(tr.car?'🚗  🦸  💂':'🎒  🦸  💂',w/2,h-25);
    for(let i=zz.length-1;i>=0;i--){const z=zz[i];z.y+=z.v*dt;if(z.y>h-58){zz.splice(i,1);hits++;beep(80,.25,.1,'sawtooth');continue}
      m.fillStyle='#c0392b66';m.beginPath();m.arc(z.x,z.y,z.big?30:23,0,TAU);m.fill();m.font=(z.big?44:34)+'px system-ui';m.fillStyle='#fff';m.fillText('🧟',z.x,z.y)}
    for(let i=pop.length-1;i>=0;i--){const p=pop[i];p.t-=dt;if(p.t<=0){pop.splice(i,1);continue}m.font='30px system-ui';m.fillText('💥',p.x,p.y)}
    m.font='bold 14px system-ui';m.fillStyle='#fff';m.fillText(`חוסלו ${kills}/${total} · עברו ${hits}`,w/2,14);
    if(made>=total&&!zz.length)return finish();
    requestAnimationFrame(loop)}
  function finish(){over=true;fighting=false;tr.met=true;S.kills+=kills;
    let txt;if(!hits){tr.fight={risk:.3,loot:1.4};txt='מושלם! אף אחד לא נגע בצוות. יותר שלל וכמעט בלי סיכון'}
    else if(hits<=2){tr.fight={risk:.7,loot:1.2};txt='עברתם את זה. קצת יותר שלל'}
    else{tr.fight={risk:1.5,loot:1};txt='כמה זומבים הגיעו לצוות. הסיכון לפציעה עלה'+(hits>=4?', והגיבור נפצע':'');if(hits>=4)S.hero.hurt=1}
    $('ftx').textContent=txt;save();
    const b=document.createElement('button');b.textContent='להמשיך';b.className='go';b.onclick=()=>{$('modal').style.display='none';modalOpen=false;render()};$('box').appendChild(b)}
  requestAnimationFrame(loop)}

let last=0,ui=0,sv=0;
function frame(now){
  const dt=Math.min(.05,(now-last)/1000||0);last=now;
  if(playing&&!modalOpen)for(let i=0;i<speed;i++)step(dt);
  if(playing&&!modalOpen&&!fighting&&!paused){const t=S.trips.find(t=>t.hero&&!t.met&&t.left<=t.dur*.5);if(t)encounter(t)}
  if(S){draw(now);ui+=dt;sv+=dt;
    if(ui>.25){ui=0;hud();goalBar();if(tab==='map')render();else if(tab!=='base')render()}
    if(sv>4){sv=0;save()}}
  requestAnimationFrame(frame)}
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(playing&&!paused)$('bPause').click()}});
addEventListener('pagehide',save);
boot();requestAnimationFrame(frame);
window.__z={get S(){return S},get zs(){return zs},step,send,upgrade,repair,grenade,startNight,newGame,get playing(){return playing},closeModal(){for(let i=0;i<9&&modalOpen;i++)$('box').querySelector('button').click()},get modalOpen(){return modalOpen},injuryP,visible,LOC,costOf,shoot:tapShoot,setTab,R3,toScreen,hotspots,hitBuilding};
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;let done=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!done){done=true;save();location.reload()}});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
