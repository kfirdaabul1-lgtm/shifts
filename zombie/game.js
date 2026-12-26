'use strict';
const KEY='zombie-shelter-v2', DAY=75, TAU=Math.PI*2;
const $=id=>document.getElementById(id);
const rnd=(a,b)=>a+Math.random()*(b-a), rint=(a,b)=>Math.floor(rnd(a,b+1)), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

const NAMES=['דניאל','נועה','איתי','מאיה','יונתן','שירה','עומר','טליה','רון','ליאור','אביגיל','גיא','הילה','נדב','רותם','אלון','יעל','עידו','שקד','מתן','דנה','אסף','כרמל','ברק','אורי','ענבר','תומר','ליה','שגיא','נטע'];
const UP={
  land:{ic:'🏞️',n:'הרחבת המתחם',max:6,d:l=>`מתחם בגודל ${l}: ${SPACE[l-1]} משבצות בנייה, ${(l-1)*3} מקומות לינה נוספים${unlockedAt(l).length?`. פותח לבנייה: ${unlockedAt(l).join(', ')}`:''}`},
  wall:{ic:'🧱',n:'חומה',max:20,base:30,d:l=>`חוזק ${wallMax(l)}. ${l<3?'עץ':l<6?'אבן':'פלדה'}`},
  tower:{ic:'🗼',n:'מגדלי שמירה',max:4,base:40,d:l=>l?`${l} מגדלים שיורים לבד`:'מגדל שיורה לבד, בלי אנשים'},
  gun:{ic:'🔫',n:'נשקייה',max:20,base:35,d:l=>`נזק של שומרים ושלך: דרגה ${l}`},
  house:{ic:'🛏️',n:'מגורים',max:8,base:25,d:l=>`מקום ל-${capOf(l)} אנשים`},
  farm:{ic:'🌱',n:'חממה',max:6,base:25,d:l=>`+${l*2} אוכל בכל בוקר, ומקום ל-${l} גננים (+3 לכל גנן)`},
  well:{ic:'🚰',n:'באר ומשאבה',max:6,base:25,d:l=>`+${l*3} מים בכל בוקר, ומקום ל-${l} שואבים (+3 לכל שואב)`},
  shop:{ic:'🪚',n:'סדנה',max:5,base:30,d:l=>`+${l*8} חומרים בכל בוקר`},
  kitchen:{ic:'🍲',n:'מטבח',max:4,base:25,d:l=>`${l===1?'מקום לטבח אחד':`מקום ל-${l} טבחים`}. כל טבח חוסך עד 3 מנות אוכל ביום`},
  wire:{ic:'⛓️',n:'תיל ומלכודות',max:5,base:30,d:l=>`זומבים נתקעים ליד החומה: איטיים ב-${l*11}% ונפגעים`},
  fuel:{ic:'⛽',n:'מאגר דלק',max:5,base:30,d:l=>`מחזיק עד ${fuelCap(l)} ⛽ לרכבים${l>1?`, ומוסיף ${l-1} ⛽ בכל בוקר`:''}`},
  clinic:{ic:'⛑️',n:'מרפאה',max:3,base:35,d:l=>l?`פצועים מחלימים מהר (דרגה ${l})`:'מקצרת את זמן ההחלמה'},
  radio:{ic:'📻',n:'מכשיר קשר',max:3,base:40,d:l=>l?`סיכוי ${l*15}% לניצול בשער בכל בוקר`:'מושך ניצולים למחנה'},
};
/* the camp has a limited number of building plots; only a bigger camp has room for more */
const SPACE=[5,8,11,14,17,20], LANDCOST=[200,500,1000,1800,3000];
const SIZE={farm:2,well:1,house:1,kitchen:1,fuel:2,shop:2,gun:1,clinic:1,radio:1};
const GROWS=['farm','well','house'];
function sizeOf(k,l){if(!SIZE[k]||l<1||(k==='gun'&&l<2))return 0;return SIZE[k]+(GROWS.includes(k)?Math.floor((l-1)/2):0)}
const usedSpace=()=>Object.keys(SIZE).reduce((a,k)=>a+sizeOf(k,S.up[k]),0);
const spaceMax=()=>SPACE[S.up.land-1];
const needSpace=k=>k==='land'?0:sizeOf(k,S.up[k]+1)-sizeOf(k,S.up[k]);
let S, zs=[], shots=[], fx=[], spawnLeft=0, spawnT=0, tab='base', paused=false, speed=1, team=1, muted=false, playing=false;

function wallMax(l){return 120+(l-1)*130}
function capOf(l){return 6+(l-1)*2+((S&&S.up.land||1)-1)*3}
const homeMax=300;
/* camp size needed before a building can be put up */
const REQ={farm:1,well:1,house:1,kitchen:1,wire:1,fuel:2,shop:2,gun:2,clinic:3,radio:3};
const unlockedAt=l=>Object.keys(REQ).filter(k=>REQ[k]===l&&l>1).map(k=>UP[k].n);
const locked=k=>(REQ[k]||1)>S.up.land;
/* camp jobs: slots come from the building */
const JOBS={guard:{ic:'💂',n:'שומר',t:'יורה על זומבים בלילה'},gardener:{ic:'🌱',n:'גנן',t:'+3 אוכל בבוקר',b:'farm'},water:{ic:'🚰',n:'שואב מים',t:'+3 מים בבוקר',b:'well'},
  scav:{ic:'🧰',n:'מלקט',t:'+4 חומרי בנייה 🧱 בבוקר'},cook:{ic:'🍲',n:'טבח',t:'חוסך עד 3 מנות אוכל',b:'kitchen'},builder:{ic:'🔨',n:'בנאי',t:'מתקן 10% מהחומה בבוקר',max:3},rest:{ic:'😴',n:'מנוחה',t:'לא עובד'}};
const slots=j=>j==='scav'?2+S.up.land:JOBS[j].b?S.up[JOBS[j].b]:JOBS[j].max||99;
const inJob=j=>S.ppl.filter(p=>p.job===j).length;
const workers=j=>S.ppl.filter(p=>p.job===j&&!p.away&&!p.hurt).length;
function fuelCap(l){return 5+l*5}
function migrate(){S.hero=S.hero||{hurt:0}}
const freeCount=()=>S.ppl.filter(p=>!p.away&&!p.hurt).length;
const heroAway=()=>S.trips.some(t=>t.hero);
function person(){const used=new Set(S.ppl.map(p=>p.name));const free=NAMES.filter(n=>!used.has(n));
  return {id:++S.nid,name:free.length?free[rint(0,free.length-1)]:'ניצול '+S.nid,job:'guard',hurt:0,away:false,cd:0}}
function fresh(){S={day:1,night:false,t:0,food:24,water:24,mat:75,fuel:0,hero:{hurt:0},gren:2,gear:0,nid:0,ppl:[],
  up:{land:1,fuel:0,kitchen:0,wire:0,wall:1,tower:0,gun:1,house:1,farm:0,well:0,shop:0,clinic:0,radio:0},map:{'0,0':1},parts:0,wall:wallMax(1),home:homeMax,
  visits:{},trips:[],kills:0,final:false,won:false};
  for(let i=0;i<4;i++)S.ppl.push(person());zs=[];shots=[];fx=[];spawnLeft=0;MV.x=0;MV.y=0;MV.sel=null}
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
const WR=()=>125+((S.up.land||1)-1)*22;
const guardRange=()=>135+(WR()-92)*.8;
const guards=()=>S.ppl.filter(p=>!p.away&&!p.hurt&&p.job==='guard');
const homePpl=()=>S.ppl.filter(p=>!p.away);
function guardPos(i,n){const a=-Math.PI/2+i*TAU/Math.max(n,1);const k=WR()*.84/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)));return[C0+Math.cos(a)*k,C0+Math.sin(a)*k]}
const towerPos=i=>{const W=WR();return[[C0-W,C0-W],[C0+W,C0+W],[C0+W,C0-W],[C0-W,C0+W]][i]};

const tough=n=>Math.log2(1+n/6)+n/90;
const bloodMoon=n=>n%25===0;
const horde=n=>Math.round((5+8*Math.log2(1+n/4)+n/11)*(bloodMoon(n)?1.6:1));
/* storage is limited: what does not fit is lost */
const matCap=()=>600+S.up.land*500+S.up.shop*200, foodCap=()=>80+S.up.house*40+S.up.kitchen*40;
const fit=()=>{S.mat=Math.min(S.mat,matCap());S.food=Math.min(S.food,foodCap());S.water=Math.min(S.water,foodCap())};
function startNight(){if(S.night||!playing)return;S.snap=null;S.snap=JSON.stringify(S);S.night=true;S.t=0;spawnLeft=S.final?180:horde(S.day);spawnT=.5;
  toast(S.final?'📡 השידור יצא... כל הזומבים בדרך! החזק מעמד!':bloodMoon(S.day)?`🔴 ליל ירח דם! ${spawnLeft} זומבים בדרך`:`🌙 לילה ${S.day}: ${spawnLeft} זומבים מתקרבים`);beep(110,.6,.09,'sawtooth');setTab('base')}
function spawn(){const side=rint(0,3),E=WR()+rnd(110,150),p=C0+rnd(-E,E),lo=C0-E,hi=C0+E;
  const [x,y]=side===0?[p,lo]:side===1?[hi,p]:side===2?[p,hi]:[lo,p];
  const n=S.final?GOAL_NIGHT:S.day, D=tough(n), roll=Math.random();
  const kind=n>=6&&roll<.08+D*.012?'big':n>=3&&roll<.3?'fast':'norm';
  const hp=(24+13*D)*(kind==='big'?3.5:kind==='fast'?.6:1);
  zs.push({x,y,hp,max:hp,kind,v:(kind==='fast'?34:kind==='big'?11:19)*rnd(.85,1.15),dmg:(4+2.3*D)*(kind==='big'?2.6:1),w:rnd(0,TAU),in:false})}
function hit(z,d){z.hp-=d;fx.push({x:z.x+rnd(-3,3),y:z.y+rnd(-3,3),t:.35,c:'#8fbf3a',r:2.5});
  if(z.hp<=0){const i=zs.indexOf(z);if(i>=0){zs.splice(i,1);S.kills++;fx.push({x:z.x,y:z.y,t:6,c:'#3d5a1f',r:z.kind==='big'?11:7,pool:1})}}}
function nearest(x,y,range){let best=null,bd=range*range;for(const z of zs){const d=(z.x-x)**2+(z.y-y)**2;if(d<bd){bd=d;best=z}}return best}
function shoot(x,y,z,d){shots.push({x,y,x2:z.x,y2:z.y,t:.09});hit(z,d)}
const gunDmg=()=>9+S.up.gun*4+Math.min(S.gear,20)*.5;

function step(dt){
  if(!playing||paused)return;
  S.t+=dt;
  /* expeditions */
  for(const tr of S.trips.slice()){tr.left-=dt;if(tr.left<=0)arrive(tr)}
  if(!playing)return;
  /* effects */
  for(const f of fx)f.t-=dt;fx=fx.filter(f=>f.t>0);for(const s of shots)s.t-=dt;shots=shots.filter(s=>s.t>0);
  if(!S.night){if(S.t>=DAY)startNight();return}
  spawnT-=dt;if(spawnLeft>0&&spawnT<=0&&zs.length<32){spawn();spawnLeft--;spawnT=S.final?.35:clamp(40/horde(S.day),.3,1.5)}
  for(const z of zs.slice()){
    const dx=C0-z.x,dy=C0-z.y,cheb=Math.max(Math.abs(dx),Math.abs(dy));
    const W=WR(),stop=z.in?28:(S.wall>0?W+9:28);
    z.w+=dt*7;
    const snag=S.up.wire&&!z.in&&cheb<W+40;if(snag){z.hp-=S.up.wire*2.4*dt;if(z.hp<=0){hit(z,0);continue}}
    if(cheb>stop){const d=Math.hypot(dx,dy),v=z.v*(snag?1-S.up.wire*.11:1);z.x+=dx/d*v*dt;z.y+=dy/d*v*dt}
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
  const scav=Math.min(workers('scav'),slots('scav')),food=u.farm*2+gard*3,water=u.well*3+pump*3,mat=u.shop*8+scav*4;S.food+=food;S.water+=water;S.mat+=mat;S.fuel=Math.min(fuelCap(u.fuel),S.fuel+Math.max(0,u.fuel-1));S.hero.hurt=Math.max(0,S.hero.hurt-1);
  rep.push(`ייצור: 🥫${food} 💧${water} 🧱${mat}`);
  const n=S.ppl.length,eat=n-Math.min(cooks*3,Math.floor(n*.4)),sf=Math.max(0,eat-S.food),sw=Math.max(0,n-S.water);S.food=Math.max(0,S.food-eat);S.water=Math.max(0,S.water-n);
  rep.push(`אכלו ${eat} מנות ושתו ${n}${cooks?` (הטבחים חסכו ${n-eat})`:''}`);
  if(bld){S.wall=Math.min(wallMax(u.wall),S.wall+wallMax(u.wall)*.1*bld);rep.push('🔨 הבנאים תיקנו את החומה')}
  const short=Math.max(sf,sw);
  if(short){const gone=Math.ceil(short/3);for(let i=0;i<gone;i++){const h=homePpl();if(!h.length)break;const p=h[rint(0,h.length-1)];S.ppl.splice(S.ppl.indexOf(p),1);rep.push(`⚠️ ${p.name} עזב/ה: חסר ${sf?'אוכל':'מים'}`)}}
  for(const p of S.ppl)if(p.hurt){p.hurt=Math.max(0,p.hurt-1);if(!p.hurt)rep.push(`${p.name} החלים/ה`)}
  S.wall=Math.min(wallMax(u.wall),S.wall+wallMax(u.wall)*.2);S.home=Math.min(homeMax,S.home+25);
  S.gren=Math.min(5,S.gren+1);
  if(u.radio&&S.ppl.length<capOf(u.house)&&Math.random()<u.radio*.15){const p=person();S.ppl.push(p);rep.push(`📻 ${p.name} הגיע/ה לשער`)}
  if(!S.ppl.length)return lose('לא נשאר אף אחד במחנה.');
  save();beep(660,.15);beep(880,.25);render();
  /* a window only when something happened; otherwise short notes, so hundreds of nights stay quick */
  fit();const opened=openRing(S.day)>openRing(S.day-1);
  if(bloodMoon(S.day))rep.unshift('🔴 הלילה ירח דם: הרבה יותר זומבים. התכוננו');if(opened)rep.unshift('🗺️ נפתח אזור חדש במפה, רחוק יותר ועשיר יותר');
  if(S.day===GOAL_NIGHT)rep.unshift(S.parts>=5?'📡 המסוקים בטווח! צאו לתחנת השידור':'📡 המסוקים בטווח! חסרים חלקים למשדר');
  if(short||opened||S.day%10===0||S.day===2||bloodMoon(S.day))modal(`<div class="big">☀️</div><h1>שרדתם את הלילה! יום ${S.day}</h1><ul>${rep.map(r=>`<li>${esc(r)}</li>`).join('')}</ul>`,[['ליום חדש',()=>{}]]);
  else{toast(`☀️ יום ${S.day}`);toast(rep.slice(0,2).join(' · '))}}
function lose(why){playing=false;const snap=S.snap;try{localStorage.removeItem(KEY)}catch(e){}
  modal(`<h1>☠️ המחנה נפל</h1><p>${why}<br>שרדתם ${S.day} ימים וחיסלתם ${S.kills} זומבים.</p>`,[...(snap?[['🔁 לנסות את הלילה שוב',()=>retry(snap)]]:[]),['משחק חדש',newGame]])}
function retry(snap){S=JSON.parse(snap);migrate();zs=[];shots=[];fx=[];spawnLeft=0;S.t=Math.min(S.t,DAY-25);S.wall=Math.max(S.wall,wallMax(S.up.wall)*.6);S.home=Math.max(S.home,150);playing=true;setTab('base');save();toast('יש לכם עוד כמה רגעים להתכונן')}

/* ---------- expeditions: visit a site, or scout an unknown district ---------- */
const power=n=>n*(1+Math.min(S.gear,20)*.07+(S.up.gun-1)*.11);
const injuryP=(l,n,car,hero)=>clamp((l.r*1.25-power(n))/(l.r*1.25)*.5+.04,.04,.6)*(car?.55:1)*(hero?.7:1);
const fuelCost=l=>Math.ceil(l.t/22);
const target=(kind,ref)=>kind==='scout'?scoutInfo(...ref.split(',').map(Number)):siteById(ref);
/* a place gives less each time, and slowly fills up again */
const used=id=>{const v=S.visits[id];return v?Math.max(0,v.n-Math.floor((S.day-v.d)/6)):0};
function send(ref,n,car,hero,kind='site'){
  const l=target(kind,ref),free=S.ppl.filter(p=>!p.away&&!p.hurt);
  if(!l||n<1||n>free.length||S.trips.some(t=>t.ref===ref))return;
  if(kind==='scout'?!canScout(l.i,l.j):!explored(l.i,l.j))return;
  if(car&&(!S.up.fuel||S.fuel<fuelCost(l)))return;if(hero&&(heroAway()||S.hero.hurt))return;
  if(car)S.fuel-=fuelCost(l);
  const rank=p=>p.job==='rest'?2:p.job==='guard'?1:0;const crew=[...free].sort((a,b)=>rank(a)-rank(b)).slice(-n);crew.forEach(p=>p.away=true);
  const dur=Math.round(l.t*(car?.4:1));S.trips.push({kind,ref,who:crew.map(p=>p.id),left:dur,dur,car:!!car,hero:!!hero});toast(`${car?'🚗':'🚶'} ${n}${hero?' + הגיבור':''} יצאו ${kind==='scout'?'לסיור':'אל '+l.n}`);save();render()}
function arrive(tr){
  S.trips.splice(S.trips.indexOf(tr),1);const l=target(tr.kind,tr.ref);
  const crew=S.ppl.filter(p=>tr.who.includes(p.id));const fight=tr.fight||{risk:1,loot:1},boost=(tr.car?1.25:1)*(tr.hero?1.2:1)*fight.loot;
  const risk=injuryP(l,crew.length,tr.car,tr.hero)*fight.risk,lines=[];let back=[];
  for(const p of crew){p.away=false;
    if(Math.random()<risk){if(Math.random()<.2){S.ppl.splice(S.ppl.indexOf(p),1);lines.push(`💀 ${p.name} לא חזר/ה`);continue}
      p.hurt=Math.max(1,3-Math.ceil(S.up.clinic/1.5));lines.push(`🩸 ${p.name} נפצע/ה (${p.hurt} ימים)`)}
    back.push(p)}
  if(!back.length){toast('☠️ הצוות לא חזר');lines.forEach(toast);if(!S.ppl.length)return lose('הצוות האחרון לא חזר.');save();render();return}
  const newcomers=n=>{let got=0,left=0;for(let i=0;i<n;i++){if(S.ppl.length<capOf(S.up.house)){S.ppl.push(person());got++}else left++}
    if(got)lines.push(`🙋 ${got} ניצולים הצטרפו`);if(left)lines.push(`🛏️ ${left} ניצולים נשארו בחוץ, אין מקום. שדרגו מגורים`)};
  if(tr.kind==='scout'){S.map[tr.ref]=1;const found=sitesIn(l.i,l.j),m=Math.round(rnd(3,9)*(1+ring(l.i,l.j)*.2)*(tr.hero?1.5:1));S.mat+=m;
    fit();if(Math.random()<.18)newcomers(1);
    toast(`🔭 הסיור חזר: ${found.length?found.map(q=>q.ic+' '+q.n).join(', '):'אין שם משהו שימושי'} · 🧱${m}`);lines.forEach(toast);beep(740,.12);save();render();return}
  const u=used(l.id),first=!S.visits[l.id],k=Math.min(1,.35+crew.length*.17)*Math.max(.25,1-u*.25)*(back.length/crew.length*.5+.5)*boost;
  const f=Math.round(l.food*k*rnd(.8,1.2)),w=Math.round(l.water*k*rnd(.8,1.2)),m=Math.round(l.mat*k*rnd(.8,1.2));
  const fu=Math.max(0,Math.min(fuelCap(S.up.fuel)-S.fuel,Math.round(l.fuel*k)));S.food+=f;S.water+=w;S.mat+=m;S.fuel+=fu;S.visits[l.id]={n:u+1,d:S.day};
  fit();newcomers(first?l.sur:(Math.random()<.15?1:0));
  if(l.gear&&(first||!u)){S.gear+=l.gear;S.gren=Math.min(5,S.gren+2);lines.push('🔫 נמצא נשק חדש!')}
  if(l.part&&first){S.parts++;lines.push(`📦 חלק למשדר! יש לכם ${S.parts} מתוך 5`)}
  toast(`✅ חזרו מ${l.n}: 🥫${f} 💧${w} 🧱${m}${fu?` ⛽${fu}`:''}`);lines.forEach(toast);beep(740,.12);
  save();
  if(l.goal&&!S.won){if(S.parts<5)modal(`<div class="big">📡</div><h1>תחנת השידור</h1><p>המשדר מקולקל. חסרים ${5-S.parts} חלקים. הם מסומנים במפה ב-📦.</p>`,[['הבנתי',()=>{}]]);
    else if(S.day<GOAL_NIGHT)modal(`<div class="big">📡</div><h1>המשדר עובד!</h1><p>אבל המסוקים יהיו בטווח רק מלילה ${GOAL_NIGHT}. החזיקו את המחנה וחזרו לכאן אז.</p>`,[['הבנתי',()=>{}]]);
    else{S.final=true;modal('<h1>📡 תחנת השידור</h1><p>שלחתם קריאת חילוץ. המסוקים יגיעו עם שחר, אבל השידור משך את כל הזומבים באזור.</p><p>תקנו את החומה, השאירו שומרים, והחזיקו מעמד בלילה האחרון.</p>',[['להתכונן',()=>{if(S.night){spawnLeft+=180;S.final=true}render()}]])}}
  render()}

/* ---------- actions ---------- */
const costOf=k=>{if(k==='land')return LANDCOST[S.up.land-1]||0;const e=S.up[k]-(['wall','gun','house'].includes(k)?1:0);return Math.round(UP[k].base*Math.pow(1.6,Math.min(e,4))*Math.pow(1.2,Math.max(0,e-4)))};
const EXTRA={house:['food','water'],land:['food','water'],clinic:['water'],radio:['food'],farm:['water'],shop:['food'],fuel:['food'],kitchen:['water']};
function price(k){const c=costOf(k),p={mat:c,food:0,water:0};for(const r of EXTRA[k]||[])p[r]=Math.max(2,Math.round(c/12));return p}
const canPay=k=>{if(S.up[k]>=UP[k].max||(!S.up[k]&&locked(k))||needSpace(k)>spaceMax()-usedSpace())return false;const p=price(k);return S.mat>=p.mat&&S.food>=p.food&&S.water>=p.water};
function upgrade(k){const u=UP[k];if(!canPay(k))return;const p=price(k);S.mat-=p.mat;S.food-=p.food;S.water-=p.water;
  const before=wallMax(S.up.wall);S.up[k]++;if(k==='wall')S.wall+=wallMax(S.up.wall)-before;
  toast(`⬆️ ${u.n}: דרגה ${S.up[k]}`);beep(520,.1);save();render()}
function repair(){const miss=wallMax(S.up.wall)-S.wall;if(miss<1||S.mat<1)return;
  const hp=Math.min(miss,60,S.mat*6);S.wall+=hp;S.mat-=Math.ceil(hp/6);beep(300,.08);save();render()}
function grenade(x,y){if(S.gren<1||!zs.length)return;S.gren--;
  if(x==null){let best=null,bn=-1;for(const z of zs){if(Math.max(Math.abs(z.x-C0),Math.abs(z.y-C0))>WR()+100)continue;const n=zs.filter(o=>(o.x-z.x)**2+(o.y-z.y)**2<3600).length;if(n>bn){bn=n;best=z}}best=best||zs[0];x=best.x;y=best.y}
  for(const z of zs.slice())if((z.x-x)**2+(z.y-y)**2<3600)hit(z,100+60*tough(S.day));
  fx.push({x,y,t:.4,c:'#ffb13b',r:60,boom:1});beep(60,.45,.15,'sawtooth');render()}
let lastTap=0;
function tapAt(px,py){
  if(!playing||modalOpen||fighting)return;
  if(!S.night){const k=hitBuilding(px,py);if(k){if(k==='map'||k==='crew')setTab(k);else building(k)}return}
  tapShoot(pickZombie(px,py))}
function building(k){const u=UP[k],l=S.up[k],full=l>=u.max,p=full?null:price(k),ok=canPay(k);
  if(!l&&locked(k))return modal(`<div class="big">🔒</div><h1>${u.n}</h1><p style="text-align:center">קודם צריך להרחיב את המחנה לדרגה ${REQ[k]}.</p>`,[['🏞️ להרחבת המתחם',()=>building('land')],['סגור',()=>{}]]);
  const chip=(ic,need,have)=>need?`<span class="${have<need?'no':''}">${ic} ${need}</span>`:'';
  const sp=full?0:needSpace(k),room=spaceMax()-usedSpace(),noRoom=sp>room;
  const spTxt=k==='land'?`<p style="text-align:center">📐 בנוי ${usedSpace()} מתוך ${spaceMax()} משבצות</p>`:sp?`<p style="text-align:center">📐 צריך ${sp} משבצות פנויות, יש ${room}${noRoom?'<br><b>אין מקום. צריך להרחיב את המחנה.</b>':''}</p>`:'';
  modal(`<div class="big">${u.ic}</div><h1>${u.n}</h1><p style="text-align:center">${l?`דרגה ${l} מתוך ${u.max}<br>עכשיו: ${u.d(l)}`:'עוד לא נבנה'}${full?'':`<br><b>${l?'אחרי השיפור':'אחרי הבנייה'}: ${u.d(l+1)}</b>`}</p>`+
   (full?'<p style="text-align:center">✅ בדרגה הגבוהה ביותר</p>':spTxt+`<div class="cost">${chip('🧱',p.mat,S.mat)}${chip('🥫',p.food,S.food)}${chip('💧',p.water,S.water)}</div>`+(ok||noRoom?'':'<p style="text-align:center">חסרים מצרכים. 🧱 מגיעים ממלקטים, מהסדנה וממסעות.</p>')),
   ok?[[l?'⬆️ לשפר':'🔨 לבנות',()=>upgrade(k)],['סגור',()=>{}]]:full?[['סגור',()=>{}]]:noRoom?[['🏞️ להרחבת המתחם',()=>building('land')],['סגור',()=>{}]]:[['🗺️ למפה',()=>setTab('map')],['🧱 מאיפה משיגים?',()=>sources('mat')],['סגור',()=>{}]])}
const SRC={food:['🥫','אוכל','מהחממה (ומהגננים), ממסעות למכולות, חוות, קניונים ובתי ספר. טבחים חוסכים אוכל.'],water:['💧','מים','מהבאר (ומשואבי המים), וממסעות למאגרי מים, קניונים ובתי חולים.'],
  mat:['🧱','חומרי בנייה','1. תפקיד 🧰 <b>מלקט</b>: כל מלקט מביא 4 בכל בוקר (לוחצים על הכנסייה).<br>2. 🪚 סדנה: 8 לכל דרגה בכל בוקר.<br>3. מסעות: 🪵 מחסן עצים, 🏭 מפעל, 🏘️ שכונת מגורים, 🏬 קניון.<br>4. כל סיור מביא קצת.'],fuel:['⛽','דלק','ממסעות לתחנות דלק, מפעלים ובסיסים. מאגר דלק מגדיל את הקיבולת ומוסיף כל בוקר.'],space:['📐','מקום במחנה','כל מבנה תופס משבצות. כשאין מקום מרחיבים את המתחם (השלט בפינה, או כאן למטה).']};
function sources(k){const[ic,n,t0]=SRC[k],cap=k==='mat'?matCap():k==='food'||k==='water'?foodCap():k==='fuel'?fuelCap(S.up.fuel):0,t=t0+(cap?`<br><br>📦 המחסן מחזיק עד <b>${cap}</b>.`:'');modal(`<div class="big">${ic}</div><h1>${n}</h1><p>${t}</p>`,[...(k==='space'?[['🏞️ להרחבת המתחם',()=>building('land')]]:k==='mat'?[['👥 לתפקידים',()=>setTab('crew')]]:[]),['סגור',()=>{}]])}
function tapShoot(z){if(!z||!S.night||paused||!playing)return;const now=performance.now();if(now-lastTap<180)return;
  if(heroAway()){lastTap=now+2500;toast('🦸 הגיבור במסע. השומרים נלחמים לבד');return}lastTap=now;shoot(C0,C0+32,z,22+S.up.gun*6);beep(200,.06,.06)}

/* ---------- UI ---------- */
function setHTML(el,h){if(el._h!==h){el._h=h;el.innerHTML=h}}
function hud(){
  if(!S)return;
  $('day').textContent=S.night?`🌙 לילה ${S.day} · נשארו ${spawnLeft+zs.length}`:`☀️ יום ${S.day} · לילה בעוד ${Math.max(0,Math.ceil(DAY-S.t))}`;
  $('bar').style.width=(S.night?100:clamp(S.t/DAY*100,0,100))+'%';$('bar').style.background=S.night?'#5b6fd0':'#e0b450';
  const n=S.ppl.length;
  setHTML($('res'),`<span data-res="food" class="${S.food<n?'low':''}">🥫${S.food}</span><span data-res="water" class="${S.water<n?'low':''}">💧${S.water}</span><span data-res="mat" class="${S.mat>=matCap()?'full':''}">🧱${S.mat}</span><span data-res="fuel">⛽${S.fuel}</span><span data-res="space" class="${usedSpace()>=spaceMax()?'low':''}">📐${usedSpace()}/${spaceMax()}</span><button id="bCrew">👥${n}/${capOf(S.up.house)}</button>`);
  $('bNight').disabled=S.night;$('bNight').textContent=S.night?`🔫 נגעו בזומבים`:'🌙 הבא את הלילה';
  const gb=$('bGre');gb.textContent=`💣 רימון (${S.gren})`;gb.disabled=!S.night||S.gren<1||!zs.length;
  $('bFix').style.display=$('bGre').style.display=S.night?'':'none';$('bMap').style.display=$('bNight').style.display=S.night?'none':'';
  $('bFix').disabled=S.mat<1||wallMax(S.up.wall)-S.wall<1}
const has=k=>canPay(k);
function goal(){
  const n=S.ppl.length,free=freeCount(),left=Math.ceil(DAY-S.t),seen=Object.keys(S.visits).length,scouted=Object.keys(S.map).length-1;
  const miss=wallMax(S.up.wall)-S.wall,prog=`המטרה: 📡 לילה ${S.day}/${GOAL_NIGHT} · חלקי משדר 📦 ${S.parts}/5`;
  if(S.night){if(S.wall<wallMax(S.up.wall)*.35&&S.mat>0)return['🧱 החומה נשברת!','לחצו "תיקון חומה" למטה','תקן','fix'];
    return['🌙 זומבים תוקפים!','נגעו בזומבי (חץ אדום) כדי לירות בו'+(S.gren?'. יש גם רימון':''),S.gren&&zs.length>4?'💣 רימון':'','gre']}
  if(S.final)return['📡 הלילה האחרון!',`תקנו את החומה, שדרגו, ואז הביאו את הלילה`,'🌙 לילה','night'];
  if(!seen&&!S.trips.length)return['צעד ראשון: להביא אוכל ומים','פתחו את המפה, בחרו עיגול כתום ושלחו 2 אנשים','🗺️ למפה','map'];
  if(!scouted&&!S.trips.length&&free>=1)return['צאו לסיור','במפה לחצו על ריבוע עם ? ושלחו סיור כדי לגלות את הסביבה','🗺️ למפה','map'];
  if(!S.trips.length&&free>=2&&left>18)return[S.food<n||S.water<n?'⚠️ חסר אוכל או מים!':'שלחו צוות למסע',prog,'🗺️ למפה','map'];
  if(miss>wallMax(S.up.wall)*.35&&S.mat>0)return['🧱 החומה פגועה','תקנו אותה לפני הלילה','תקן','fix'];
  if(S.mat<25&&inJob('scav')<Math.min(2,workers('guard')-2))return['חסרים חומרי בנייה','תנו לשורד תפקיד 🧰 מלקט, או צאו למחסן עצים 🪵','👥 תפקידים','crew'];
  if(usedSpace()>=spaceMax()&&S.up.land<6)return['📐 אין יותר מקום במחנה',`הרחבת המתחם עולה 🧱${costOf('land')}. אספו חומרים`,'','']; 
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
$('res').addEventListener('click',e=>{const q=e.target.closest('[data-res]');if(q&&!modalOpen&&!fighting){audio();sources(q.dataset.res);return}if(e.target.closest('#bCrew')){audio();setTab(tab==='crew'?'base':'crew')}});

/* ---------- story + help ---------- */
const STORY=[['🧟','מה קרה?','לפני שלושה שבועות פרצה מגפה. העיר מלאה זומבים. אתם <b>הגיבור</b>, בראש קבוצה קטנה של ניצולים שהתבצרה בכנסייה ישנה.'],
 ['📡','לאן רוצים להגיע?',`המסוקים יהיו בטווח רק בעוד <b>${GOAL_NIGHT} לילות</b>. עד אז צריך לשרוד, לגדול, ולמצוא <b>5 חלקים למשדר</b> 📦 שמפוזרים רחוק. ואז להגיע לתחנת השידור.`],
 ['🗺️','המפה','בהתחלה מכירים רק את השכונה. <b>סיור</b> לריבוע עם ? מגלה את הסביבה. <b>מסע</b> למקום מביא אוכל, מים, חומרים וניצולים. אזורים רחוקים נפתחים עם הזמן. גוררים את המפה, ובשתי אצבעות מקרבים.'],
 ['🏗️','המחנה','לוחצים על מבנה כדי לבנות או לשפר. <b>המקום מוגבל</b> 📐 ולכן צריך להרחיב את המתחם, וזה יקר.<br>🧱 חומרי בנייה מגיעים ממלקטים, מסדנה וממסעות. לחיצה על כל משאב למעלה מסבירה מאיפה משיגים אותו.'],
 ['🌙','ביום ובלילה','לוחצים על הכנסייה ונותנים תפקידים. בלילה השומרים יורים, ואתם <b>נוגעים בזומבי</b> כדי לירות. בכל בוקר כל אדם אוכל ושותה מנה אחת.']];
function story(i,done){const[ic,h,t]=STORY[i],last=i===STORY.length-1;
  modal(`<div class="big">${ic}</div><h1>${h}</h1><p>${t}</p>`,[[last?'יאללה, מתחילים':`הבא (${i+1}/${STORY.length})`,()=>last?done():story(i+1,done)],...(last?[]:[['דלג',done]])])}
$('bHelp').onclick=()=>{audio();if(!modalOpen)story(0,()=>{})};

function render(){
  hud();goalBar();const p=$('panel');p.style.display=tab==='base'?'none':'block';$('panelX').style.display=tab==='base'?'none':'block';$('actions').style.display=tab==='base'?'flex':'none';
  if(tab==='crew'){const jobs=Object.entries(JOBS);
    setHTML(p,`<h2>האנשים במחנה (${S.ppl.length}) · תפקידים</h2><div class="card"><span class="tx">${jobs.map(([k,j])=>`${j.ic} <b class="in">${j.n}</b> ${j.t} · ${inJob(k)}${j.b||j.max||k==='scav'?`/${slots(k)}`:''}${j.b&&!S.up[j.b]?` (צריך לבנות ${UP[j.b].n})`:''}`).join('<br>')}</span></div>`+
    S.ppl.map(q=>`<div class="card col"><span class="tx"><b>${q.away?'🎒':q.hurt?'🩹':(JOBS[q.job]||JOBS.rest).ic} ${esc(q.name)}</b>${q.away?'במסע':q.hurt?`פצוע/ה, עוד ${q.hurt} ימים`:''}</span>${q.away||q.hurt?'':`<div class="jobs">${jobs.map(([k,j])=>`<button data-job="${k}:${q.id}" class="${q.job===k?'on':''}" ${q.job!==k&&inJob(k)>=slots(k)?'disabled':''}>${j.ic} ${j.n}</button>`).join('')}</div>`}</div>`).join('')+'<button data-act="new">🔄 משחק חדש</button>')}
  else if(tab==='map'){
    if(!$('map')){p._h=null;p.innerHTML='<div id="mapwrap"><canvas id="map"></canvas><div id="mapbtns"><button data-map="in">+</button><button data-map="out">−</button><button data-map="home">⛪</button></div></div><div id="loc"></div>';bindMap($('map'))}
    drawMap();locCard()}
  if(tab!=='map')return}
function locCard(){
  const box=$('loc');if(!box)return;const free=freeCount(),ref=MV.sel;
  const head=(ic,t,x)=>`<div class="card"><span class="ic">${ic}</span><span class="tx"><b>${t}</b>${x}</span></div>`;
  if(!ref)return setHTML(box,head('👆','בחרו במפה',`עיגול = מקום לאסוף ממנו. ריבוע עם ? = לסיור. 📦 חלקי משדר (${S.parts}/5), 📡 תחנת השידור.`));
  const parts=ref.split(',').map(Number),kind=parts.length===3?'site':'scout',[i,j]=parts;
  if(kind==='scout'){
    if(!i&&!j)return setHTML(box,head('⛪','המחנה','הבית שלכם.'));
    if(explored(i,j))return setHTML(box,head('✅','אזור מוכר',sitesIn(i,j).length?'לחצו על אחד העיגולים כדי לצאת אליו.':'אין כאן משהו שימושי.'));
    if(ring(i,j)>openRing(S.day))return setHTML(box,head('🔒','רחוק מדי בינתיים',`האזור הזה נפתח בלילה ${ringNight(ring(i,j))}.`));
    if(!canScout(i,j))return setHTML(box,head('🌫️','שטח לא מוכר','קודם צריך לגלות ריבוע שצמוד אליו.'))}
  const l=target(kind,ref),tr=S.trips.find(t=>t.ref===ref);team=clamp(team,1,Math.max(1,free));
  const cost=fuelCost(l),heroFree=!heroAway()&&!S.hero.hurt;if(S.fuel<cost||!S.up.fuel)byCar=false;if(!heroFree)heroGo=false;
  const dur=Math.round(l.t*(byCar?.4:1)),risk=injuryP(l,team,byCar,heroGo),rt=risk<.12?'🟢 נמוך':risk<.28?'🟡 בינוני':'🔴 גבוה';
  let info;
  if(kind==='scout')info=`לגלות מה יש שם · מביאים גם קצת 🧱<br>זמן הלוך ושוב: ${dur} שניות`;
  else{const k=Math.max(.25,1-used(ref)*.25),g0=[['🥫',l.food],['💧',l.water],['🧱',l.mat],['⛽',l.fuel]].filter(x=>x[1]).map(x=>`${x[0]}~${Math.round(x[1]*k)}`).join(' ');
    info=`${g0}${l.gear?' 🔫':''}${l.part&&!S.visits[ref]?' 📦 חלק למשדר':''}${!S.visits[ref]&&l.sur?' · 🙋 יש ניצולים':''}${used(ref)?' · נאסף לאחרונה, יתמלא בעוד כמה ימים':''}<br>זמן הלוך ושוב: ${dur} שניות`}
  setHTML(box,head(kind==='scout'?'🔭':l.ic,kind==='scout'?'סיור בשטח לא מוכר':l.n,info)+
   (tr?head('🚶','הצוות בדרך',`חוזר בעוד ${Math.ceil(tr.left)} שניות`):
   `<div class="pick"><button data-mode="foot" class="${byCar?'':'on'}">🚶 רגלי<small>חינם, לאט</small></button><button data-mode="car" class="${byCar?'on':''}" ${S.fuel<cost||!S.up.fuel?'disabled':''}>🚗 רכב · ⛽${cost}<small>${!S.up.fuel?'צריך לבנות מאגר דלק':S.fuel<cost?'אין מספיק דלק':'מהר, בטוח, יותר שלל'}</small></button></div><button class="hero ${heroGo?'on':''}" data-hero="1" ${heroFree?'':'disabled'}>🦸 ${heroGo?'✓ הגיבור מצטרף':'לצרף את הגיבור'}<small>${S.hero.hurt?'הגיבור פצוע, ינוח עד הבוקר':heroAway()?'הגיבור כבר במסע':'תלכו ברחוב ותירו בזומבים. כשהוא בחוץ אין ירי בנגיעה במחנה'}</small></button><div class="step"><button data-team="-1">−</button><span>${free?team:0} אנשים</span><button data-team="1">+</button></div><div style="text-align:center;margin-bottom:8px;font-size:13px">סיכון לפציעה לכל אדם: ${rt} (${Math.round(risk*100)}%)</div><button class="go" style="width:100%" data-send="${ref}" data-kind="${kind}" ${free?'':'disabled'}>${kind==='scout'?'🔭 שלח לסיור':byCar?'🚗 שלח למסע':'🎒 שלח למסע'}</button>`))}
function setTab(t){tab=t;const p=$('panel');p._h=null;p.innerHTML='';p.scrollTop=0;render()}

/* taps: pointerdown keeps buttons responsive while the panel refreshes */
$('panel').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;audio();const d=b.dataset;
  if(d.mode){byCar=d.mode==='car';render()}else if(d.hero){heroGo=!heroGo;render()}else if(d.send){send(d.send,team,byCar,heroGo,d.kind);heroGo=true;render()}else if(d.map){if(d.map==='home'){MV.x=MV.y=0;MV.sel=null}else MV.z*=d.map==='in'?1.35:.74;clampView();render()}else if(d.team){team+=+d.team;render()}
  else if(d.job){const[j,id]=d.job.split(':');const p=S.ppl.find(x=>x.id===+id);if(p){p.job=j;save();render()}}
  else if(d.act==='new')modal('<h1>להתחיל מחדש?</h1><p>ההתקדמות הנוכחית תימחק.</p>',[['כן, משחק חדש',newGame],['ביטול',()=>{}]])});
$('bFix').onclick=()=>{audio();repair()};$('bGre').onclick=()=>{audio();grenade()};$('bNight').onclick=()=>{audio();startNight();render()};
$('bPause').onclick=()=>{paused=!paused;$('bPause').textContent=paused?'▶️':'⏸';if(paused)toast('⏸ המשחק מושהה')};
$('bSpd').onclick=()=>{speed=speed===1?2:speed===2?4:1;$('bSpd').textContent='x'+speed};
$('bSnd').onclick=()=>{muted=!muted;audio();$('bSnd').textContent=muted?'🔇':'🔊'};

let modalOpen=false;
function modal(html,btns){modalOpen=true;const b=$('box');b.innerHTML=html;btns.forEach(([t,fn],i)=>{const x=document.createElement('button');x.textContent=t;if(!i)x.className='go';x.onclick=()=>{audio();$('modal').style.display='none';modalOpen=false;fn()};b.appendChild(x)});$('modal').style.display='flex'}
function newGame(){modalOpen=false;$('modal').style.display='none';fresh();playing=true;setTab('base');save();story(0,()=>{})}
function boot(){
  const d=load();fresh();resize();render();
  modal('<div class="big">🧟</div><h1>המקלט האחרון</h1><p style="text-align:center">להחזיק את הכנסייה, למצוא ניצולים, ולהגיע לתחנת השידור.</p>',d?[[`להמשיך מיום ${d.S.day}`,()=>{S=d.S;migrate();zs=d.zs||[];spawnLeft=d.spawnLeft||0;playing=true;render()}],['משחק חדש',newGame]]:[['להתחיל',newGame]])}

let byCar=false,heroGo=true,fighting=false;
/* the hero's trips are played: walk the street, shoot what comes (street.js) */
function inStreet(on){fighting=on;document.getElementById('app').classList.toggle('street',on);resize()}
function encounter(tr){
  const l=target(tr.kind,tr.ref);if(tab!=='base')setTab('base');inStreet(true);
  const done=(hits,kills)=>{tr.met=true;S.kills+=kills;let txt;
    if(!hits){tr.fight={risk:.3,loot:1.4};txt='מושלם! אף אחד לא נגע בצוות. יותר שלל וכמעט בלי סיכון.'}
    else if(hits<=2){tr.fight={risk:.7,loot:1.2};txt='עברתם את זה. קצת יותר שלל.'}
    else{tr.fight={risk:1.5,loot:1};txt='כמה זומבים הגיעו לצוות. הסיכון לפציעה עלה'+(hits>=5?', והגיבור נפצע.':'.');if(hits>=5)S.hero.hurt=1}
    save();modal(`<div class="big">${hits>2?'🩸':'✅'}</div><h1>${tr.kind==='scout'?'הסיור הגיע':'הגעתם אל '+l.n}</h1><p style="text-align:center">חוסלו ${kills} זומבים · ${hits} פגיעות<br>${txt}</p>`,[['להביא את השלל',()=>{endStreet();inStreet(false);render()}]])};
  requestAnimationFrame(()=>startStreet({crew:S.ppl.filter(p=>tr.who.includes(p.id)),total:6+l.r*3,speed:30+l.r*3,big:l.r>=5,name:l.n,car:tr.car,seed:l.i*31+l.j+500,done}))}
$('skip').onclick=()=>{audio();const t=S.trips.find(t=>t.hero&&!t.met);if(t)t.met=true;endStreet();if(modalOpen){$('modal').style.display='none';modalOpen=false}inStreet(false);save();render()};

let last=0,ui=0,sv=0;
function frame(now){
  const dt=Math.min(.05,(now-last)/1000||0);last=now;
  if(playing&&!modalOpen&&!fighting)for(let i=0;i<speed;i++)step(dt);
  if(playing&&!modalOpen&&!fighting&&!paused){const t=S.trips.find(t=>t.hero&&!t.met&&t.left<=t.dur-.3);if(t)encounter(t)}
  if(S){if(ST)drawStreet(now);else draw(now);ui+=dt;sv+=dt;
    if(ui>.25){ui=0;hud();goalBar();if(tab==='map')render();else if(tab!=='base')render()}
    if(sv>4){sv=0;save()}}
  requestAnimationFrame(frame)}
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(playing&&!paused)$('bPause').click()}});
addEventListener('pagehide',save);
boot();requestAnimationFrame(frame);
window.__z={get S(){return S},get zs(){return zs},step,send,upgrade,repair,grenade,startNight,newGame,get playing(){return playing},closeModal(){for(let i=0;i<9&&modalOpen;i++)$('box').querySelector('button').click()},get modalOpen(){return modalOpen},injuryP,costOf,sitesIn,canScout,explored,used,MV,target,usedSpace,spaceMax,sources,shoot:tapShoot,setTab,R3,toScreen,get street(){return ST},encounter,hotspots,hitBuilding};
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;let done=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!done){done=true;save();location.reload()}});
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}
