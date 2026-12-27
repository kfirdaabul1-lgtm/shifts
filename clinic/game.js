'use strict';
const cv=document.getElementById('c'),g=cv.getContext('2d'),menu=document.getElementById('menu');
const W=400,H=720;let S=1,OX=0,OY=0;
function fit(){const d=Math.min(devicePixelRatio||1,2.5);cv.width=innerWidth*d;cv.height=innerHeight*d;S=Math.min(cv.width/W,cv.height/H);OX=(cv.width-W*S)/2;OY=(cv.height-H*S)/2}
addEventListener('resize',fit);fit();
const TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

/* ---------- sound (all synthesised here) ---------- */
let ac=null,muted=false,musT=0,musN=0;
function tone(f,d=.12,type='sine',v=.12,to,when=0){if(!ac||muted)return;const t=ac.currentTime+when,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d)}
const sfx={ok:()=>{tone(660,.1,'triangle');tone(990,.18,'triangle',.12,0,.09)},bad:()=>tone(180,.25,'sawtooth',.09,80),pop:()=>tone(420,.09,'sine',.18,900),tick:()=>tone(1300,.03,'square',.03),beep:()=>tone(880,.07,'sine',.07),spray:()=>tone(rnd(2500,3800),.04,'triangle',.02),win:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.25,'triangle',.13,0,i*.12))};
/* the patient's cry: a voice-like sawtooth through a moving filter */
function cry(big){if(!ac||muted)return;const t=ac.currentTime,o=ac.createOscillator(),f=ac.createBiquadFilter(),a=ac.createGain(),d=big?.55:.3,b=rnd(190,250);
 o.type='sawtooth';o.frequency.setValueAtTime(b,t);o.frequency.linearRampToValueAtTime(b*1.7,t+d*.3);o.frequency.linearRampToValueAtTime(b*.8,t+d);
 f.type='bandpass';f.Q.value=4;f.frequency.setValueAtTime(600,t);f.frequency.linearRampToValueAtTime(1150,t+d*.35);f.frequency.linearRampToValueAtTime(500,t+d);
 a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(big?.5:.3,t+.05);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(f).connect(a).connect(ac.destination);o.start(t);o.stop(t+d)}
function music(){if(!ac||muted||ac.currentTime<musT)return;const seq=[0,7,3,10,5,12,3,7,-2,5,2,9,3,10,7,2];const f=220*Math.pow(2,seq[musN%16]/12);tone(f,.5,'sine',.035);if(musN%4==0)tone(f/2,1.4,'triangle',.04);musN++;musT=ac.currentTime+.36}
function audioOn(){if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(ac&&ac.state==='suspended')ac.resume()}

/* ---------- tools ---------- */
const TOOLS=[{id:'swab',n:'חיטוי'},{id:'syringe',n:'מזרק הרדמה'},{id:'scalpel',n:'אזמל'},{id:'forceps',n:'מלקחיים'},
 {id:'suction',n:'שואב'},{id:'cautery',n:'צורב'},{id:'needle',n:'מחט וחוט'},{id:'bandage',n:'תחבושת'}];
const HINT={xray:'צילום רנטגן: געה בממצא כדי לאתר אותו',swab:'חיטוי: מרח על כל האזור',syringe:'מזרק: החזק על הנקודה עד שיתרוקן',scalpel:'אזמל: חתוך לאורך הקו, מתחילתו',forceps:'מלקחיים: משוך לאט אל הקערה. מהר מדי זה נשבר',suction:'שואב: החזק על הדם עד שנעלם',cautery:'צורב: החזק על כל כלי דם מדמם',needle:'מחט וחוט: העבר מצד לצד של החתך',bandage:'תחבושת: געה במקום המסומן'};

/* ---------- patients ---------- */
const P=[
 {n:'יוסי, 34',d:'בליעת מטבעות',sk:'#f0c7a1',hair:'#3b2a20',t:'"שמרתי עליהם בפה. ואז התעטשתי."',time:85,steps:[['xray'],['swab'],['syringe'],['scalpel','line'],['forceps',['coin','coin']],['needle'],['bandage']]},
 {n:'מיכל, 27',d:'דלקת תוספתן',sk:'#e8b48c',hair:'#6b3b22',long:1,t:'"כואב לי נורא בצד הימני של הבטן."',time:90,steps:[['xray'],['swab'],['syringe'],['scalpel','arc'],['suction',2],['forceps',['appendix']],['cautery',2],['needle'],['bandage']]},
 {n:'אבי, 52',d:'אבני מרה',sk:'#d9a074',hair:'#8d8d8d',beard:1,t:'"אחרי כל ארוחה זה תוקף אותי."',time:95,steps:[['xray'],['swab'],['syringe'],['scalpel','arc'],['forceps',['stone','stone','stone','stone']],['needle'],['bandage']]},
 {n:'נועה, 31',d:'רסיסי זכוכית',sk:'#f4d0b0',hair:'#c9953f',long:1,t:'"נפלתי דרך שולחן זכוכית."',time:110,arrest:5,steps:[['xray'],['swab'],['syringe'],['scalpel','wave'],['forceps',['glass','glass','glass','glass','glass']],['cautery',3],['needle'],['bandage']]},
 {n:'דוד, 45',d:'דימום פנימי',sk:'#b97f58',hair:'#1f1712',t:'"אני מרגיש חלש... ומסוחרר."',time:100,crisis:1,arrest:4,steps:[['swab'],['syringe'],['scalpel','line'],['suction',4],['cautery',5],['suction',2],['needle'],['bandage']]},
 {n:'רות, 68',d:'גידול שפיר',sk:'#efc4a4',hair:'#d9d9e0',long:1,t:'"הרופא אמר שצריך להוציא את זה."',time:105,arrest:5,steps:[['xray'],['swab'],['syringe'],['scalpel','arc'],['cautery',3],['forceps',['tumor']],['suction',3],['needle'],['bandage']]},
 {n:'עומר, 23',d:'תאונת אופנוע',sk:'#e3ad83',hair:'#2e1d14',t:'"רק שריטה, נשבע."',time:120,crisis:1,arrest:6,steps:[['xray'],['swab'],['syringe'],['scalpel','wave'],['suction',4],['forceps',['metal','metal','glass','screw']],['cautery',4],['needle'],['bandage']]},
 {n:'ראש העיר, 59',d:'ניתוח חירום משולב',sk:'#e9b9a0',hair:'#55463c',beard:1,boss:1,t:'"יש לי נאום בבוקר. תעשו משהו!"',time:160,crisis:1,arrest:7,steps:[['xray'],['swab'],['syringe'],['scalpel','wave'],['suction',4],['forceps',['key','stone','stone']],['cautery',4],['scalpel','line'],['forceps',['tumor','appendix']],['suction',3],['needle'],['bandage']]}];
let save={stars:[],best:0};try{Object.assign(save,JSON.parse(localStorage.surgery||'{}'))}catch(e){}
const store=()=>{try{localStorage.surgery=JSON.stringify(save)}catch(e){}};

/* ---------- menu ---------- */
let G=null;
function showMenu(extra=''){G=null;menu.style.display='flex';
 const open=save.stars.length;
 menu.innerHTML=`<h1>חדר ניתוח</h1><p>אתה המנתח התורן. כל תנועה חייבת להיות מדויקת: חתוך על הקו, משוך לאט, ותהיה מוכן להחייאה.</p>${extra}
 ${P.map((p,i)=>`<button class="lv" data-l="${i}" ${i>open?'disabled':''}><span>${i+1}. ${p.n} · ${p.d}</span><span class="st">${save.stars[i]?'★'.repeat(save.stars[i]):i>open?'🔒':'חדש'}</span></button>`).join('')}
 <button class="go" data-l="night" ${open<3?'disabled':''}>משמרת לילה אינסופית${save.best?' · שיא '+save.best:open<3?' (אחרי 3 מטופלים)':''}</button>
 <button data-l="mute">${muted?'🔇 הקול כבוי':'🔊 הקול דולק'}</button>`}
menu.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;audioOn();const l=b.dataset.l;
 if(l==='mute'){muted=!muted;showMenu()}else if(l==='night')night(1,0);else start(+l)};

function night(n,score){const base=P[Math.random()*(P.length-1)|0],keys=['coin','stone','glass','metal','screw','key','tumor'],pick=c=>Array.from({length:c},()=>keys[Math.random()*keys.length|0]);
 const mids=[['forceps',pick(Math.min(2+(n>>1),6))],['suction',Math.min(2+(n>>1),6)],['cautery',Math.min(2+(n>>1),7)]].sort(()=>Math.random()-.5).slice(0,Math.min(2+(n>>2),3));
 start(-1,{...base,n:'מטופל '+n,d:'מיון לילה',t:'"דוקטור, זה דחוף!"',time:Math.max(70,110-n*4),crisis:n>2,arrest:n%2?3:0,boss:0,steps:[['swab'],['syringe'],['scalpel',['line','arc','wave'][n%3]],...mids,['needle'],['bandage']],night:n,score})}

/* ---------- operation ---------- */
const AREA={x:200,y:365,r:118};
function start(i,custom){const p=custom||P[i];menu.style.display='none';
 G={i,p,step:-1,tool:null,hp:100,time:p.time,adr:2,dev:0,devN:0,marks:[],arr:null,arrDone:0,stepT:0,ouch:0,score:p.score||0,combo:0,mist:0,adrCd:0,open:0,shake:0,hicT:8,t:0,fx:[],msg:'',msgT:0,over:0,intro:1,asleep:0,iodine:[],line:null,stitched:false,patched:false,p0:null,down:false};next()}
function spot(r=80){const a=rnd(0,TAU),d=Math.sqrt(Math.random())*r;return{x:AREA.x+Math.cos(a)*d,y:AREA.y+Math.sin(a)*d*.75}}
function path(kind){const pts=[];for(let k=0;k<=30;k++){const u=k/30,x=110+180*u;let y=365;if(kind==='arc')y=395-Math.sin(u*Math.PI)*60;if(kind==='wave')y=365+Math.sin(u*TAU)*32;pts.push({x,y})}return pts}
function next(){G.step++;if(G.step>=G.p.steps.length)return finish(true);
 const [type,arg]=G.p.steps[G.step];G.type=type;G.data=null;G.stepT=0;G.hold=null;G.down=false;
 if(type==='xray'){const f=G.p.steps.find(s=>s[0]==='forceps');G.data=f[1].map((it,k)=>{const a=k/f[1].length*TAU+.6,m=f[1].length>1;return{it,x:200+(m?Math.cos(a)*62:14),y:365+(m?Math.sin(a)*44:8),done:false}})}
 if(type==='swab'){const c=[];for(let y=-70;y<=70;y+=28)for(let x=-84;x<=84;x+=28)if((x/100)**2+(y/80)**2<1)c.push({x:AREA.x+x,y:AREA.y+y,v:1});G.data=c;G.iodine=c}
 if(type==='syringe')G.data={x:128,y:330,v:1}
 if(type==='scalpel'){G.line=path(arg);G.data={k:0};G.open=0;G.stitched=false}
 if(type==='forceps'){G.open=1;G.data=arg.map((it,k)=>{const a=k/arg.length*TAU+.6,m=arg.length>1,p={x:200+(m?Math.cos(a)*62:14),y:365+(m?Math.sin(a)*40:8)};return{it,x:p.x,y:p.y,hx:p.x,hy:p.y,done:false}})}
 if(type==='suction'||type==='cautery'){G.open=1;G.data=Array.from({length:arg},()=>({...spot(70),v:1,s:type==='suction'?rnd(22,32):11}))}
 if(type==='needle'){G.open=0;G.data=G.line.filter((_,k)=>k%5===2).map(p=>({...p,done:false}))}
 if(type==='bandage'){G.open=0;G.data={x:200,y:G.line[15].y}}
 say(HINT[type],99)}
const need=()=>G.type;
function say(m,t=2.5){G.msg=m;G.msgT=t}
function hurt(v,why,at){G.hp=Math.max(0,G.hp-v);G.combo=0;G.mist++;G.shake=Math.max(G.shake,.3);G.ouch=1;const lost=v*10;G.score=Math.max(0,G.score-lost);
 G.fx=G.fx.filter(f=>!f.neg);G.fx.push({x:at?at.x:200,y:at?at.y-10:330,t:1,s:'\u200E-'+lost,neg:1});sfx.bad();cry(v>=8);if(why){G.warn=why;G.warnT=1.6}navigator.vibrate&&navigator.vibrate(v>=8?[90,40,90]:60)}
const mark=(x,y,k)=>{G.marks.push({x,y,k,a:rnd(-1,1)});if(G.marks.length>14)G.marks.shift()};
const accuracy=()=>Math.round(clamp((G.devN?100-(G.dev/G.devN)*4.5:100)-G.mist*3,0,100));
function good(pts,x,y){G.combo++;const v=pts*Math.min(5,1+(G.combo/4|0));G.score+=v;if(pts>=20){G.fx=G.fx.filter(f=>!f.s);G.fx.push({x,y,t:.8,s:'+'+v})}}
function sparkle(x,y,c){for(let k=0;k<8;k++)G.fx.push({x,y,vx:rnd(-90,90),vy:rnd(-110,40),t:rnd(.4,.8),c})}
function stepDone(){sfx.ok();sparkle(AREA.x,AREA.y,'#ffe27a');next()}
function finish(win){G.over=1;const g0=G;
 if(win){sfx.win();const acc=accuracy(),stars=g0.mist<=1&&acc>=80&&g0.time>g0.p.time*.3?3:g0.mist<=4?2:1,total=g0.score+Math.round(g0.time)*5+Math.round(g0.hp)*3;
  if(g0.p.night){const n=g0.p.night;save.best=Math.max(save.best,total);store();setTimeout(()=>{if(G===g0)night(n+1,total)},1300);say('הניתוח הצליח! המטופל הבא בדרך',9);return}
  save.stars[g0.i]=Math.max(save.stars[g0.i]||0,stars);store();
  setTimeout(()=>{if(G===g0)showMenu(`<h1>${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</h1><p>הניתוח של ${g0.p.n} הצליח · ${total} נקודות</p><p>דיוק ${acc}% · טעויות ${g0.mist}</p>${g0.i<P.length-1?`<button class="go" data-l="${g0.i+1}">למטופל הבא</button>`:'<p>סיימת את כל התורנות. מנהלת המחלקה מינתה אותך למנתח בכיר!</p>'}`)},900)}
 else{sfx.bad();setTimeout(()=>{if(G===g0)showMenu(`<p>${g0.time<=0?'נגמר הזמן':'הדופק ירד מדי'}. ${g0.p.n} יוצב ומחכה לניסיון נוסף.${g0.p.night?' ניקוד: '+g0.score:''}</p><button class="go" data-l="${g0.p.night?'night':g0.i}">נסה שוב</button>`)},900)}}

/* ---------- resuscitation ---------- */
const PADS=[{x:152,y:262},{x:248,y:420}],SHOCK={x:110,y:470,w:180,h:56},CHEST={x:200,y:265};
function arrest(){G.arrDone=1;G.arr={phase:'cpr',t:18,n:0,last:0,pads:[0,0]};G.down=false;G.hold=null;G.hp=Math.min(G.hp,25);G.warn='';tone(880,1.6,'square',.06)}
function arrestTap(p){const a=G.arr,now=performance.now()/1000;
 if(a.phase==='cpr'){if(dist(p,CHEST)>46){hurt(3,'עיסוי באמצע החזה!',p);return}const gap=now-a.last;a.last=now;a.push=.15;
   if(a.n&&gap<.38){say('מהר מדי!',.7);sfx.tick();return}if(a.n&&gap>.85){a.n=1;say('איטי מדי, שמור על קצב',1);tone(150,.1,'sine',.2);return}
   a.n++;tone(120,.12,'sine',.3,60);if(a.n>=10){a.phase='shock';say('הנח את שתי הכריות על הסימונים',9)}return}
 const k=PADS.findIndex((q,i)=>!a.pads[i]&&dist(p,q)<26);if(k>=0){a.pads[k]=1;sfx.tick();if(a.pads.every(Boolean)){tone(300,1,'sawtooth',.05,1400);say('טעון! לחץ על שוק',9)}return}
 if(p.x>SHOCK.x&&p.x<SHOCK.x+SHOCK.w&&p.y>SHOCK.y&&p.y<SHOCK.y+SHOCK.h){if(!a.pads.every(Boolean))return say('קודם מניחים כריות',1.2);
   tone(90,.35,'sawtooth',.25,40);sparkle(200,340,'#aee6ff');G.shake=.5;G.hp=55;G.arr=null;sfx.ok();good(150,200,300);say(HINT[G.type],99);return}
 if(p.y<550)hurt(3,'בדיוק על הסימון!',p)}
function arrestDraw(){const a=G.arr,t=G.t;g.fillStyle='#3a000055';g.fillRect(0,80,W,470);
 box(60,86,230,62,12,'#000d','#ff6a6a',2);txt(G.warnT>0?G.warn:'דום לב!',175,108,G.warnT>0?17:26,'#ff6a6a');box(75,130,200,10,5,'#333');box(75,130,200*clamp(a.t/18,0,1),10,5,'#ff6a6a');
 if(a.phase==='shock')txt(a.pads.every(Boolean)?'טעון! לחץ על שוק':'הנח שתי כריות על הסימונים',200,536,17,'#fff');
 if(a.phase==='cpr'){const beat=(t%.56)/.56;ell(CHEST.x,CHEST.y,46,46,'#ffffff22','#fff',3);ell(CHEST.x,CHEST.y,46+(1-beat)*26,46+(1-beat)*26,null,'#ffe27a99',3);txt('לחץ',CHEST.x,CHEST.y-9,17);txt(a.n+'/10',CHEST.x,CHEST.y+13,15,'#ffe27a');txt('עיסוי לב בקצב הטבעת',200,500,18,'#fff')}
 else{PADS.forEach((q,i)=>{if(a.pads[i]){box(q.x-30,q.y-24,60,48,10,'#d8dde8','#2b303b',3);box(q.x-12,q.y-36,24,14,4,'#2b303b');txt('⚡',q.x,q.y,22,'#e0562a')}else{g.setLineDash([6,5]);box(q.x-30,q.y-24,60,48,10,'#ffe27a33','#ffe27a',3);g.setLineDash([])}});
   box(SHOCK.x,SHOCK.y,SHOCK.w,SHOCK.h,16,a.pads.every(Boolean)?'#e0562a':'#4a5560','#fff',3);txt('שוק ⚡',200,SHOCK.y+29,24)}}

/* ---------- input ---------- */
const pos=e=>{const r=cv.getBoundingClientRect(),d=cv.width/r.width;return{x:((e.clientX-r.left)*d-OX)/S,y:((e.clientY-r.top)*d-OY)/S}};
const toolRect=i=>({x:301-(i%4)*96,y:i<4?560:640,w:90,h:74});
const ADR={x:300,y:82,w:92,h:32};
cv.addEventListener('pointerdown',e=>{audioOn();if(!G||G.over)return;e.preventDefault();const p=pos(e);try{cv.setPointerCapture(e.pointerId)}catch(_){}
 if(G.intro){G.intro=0;return}
 if(p.x<52&&p.y<40){showMenu();return}
 if(p.x>ADR.x&&p.x<ADR.x+ADR.w&&p.y>ADR.y&&p.y<ADR.y+ADR.h){if(G.adrCd<=0&&G.adr>0){G.hp=Math.min(100,G.hp+25);G.adrCd=18;G.adr--;sfx.ok();sparkle(346,98,'#8cf27a')}else say(G.adr?'האדרנלין עוד לא מוכן':'נגמר האדרנלין',1.2);return}
 for(let i=0;i<TOOLS.length;i++){const r=toolRect(i);if(p.x>r.x&&p.x<r.x+r.w&&p.y>r.y&&p.y<r.y+r.h){G.tool=TOOLS[i].id;sfx.tick();return}}
 if(G.arr){arrestTap(p);return}
 G.down=true;G.p0=p;G.pt=p;const d=G.data;G.trail=[{x:p.x,y:p.y,t:performance.now()}];
 if(G.type==='xray'){const f=d.find(o=>!o.done&&dist(o,p)<22);if(f){f.done=true;sfx.pop();good(25,f.x,f.y);if(d.every(o=>o.done))stepDone()}else if(p.y>115&&p.y<545){G.time-=3;G.warn='אין שם כלום, ‎-3 שניות';G.warnT=1.2;sfx.bad()}return}
 if(!G.tool){say('קודם בוחרים כלי מהמגש',2);return}
 if(G.tool!==need()){if(p.y<545&&p.y>90){if(G.tool==='scalpel')mark(p.x,p.y,'cut');if(G.tool==='cautery')mark(p.x,p.y,'burn');hurt(10,'לא הכלי הנכון!',p)}return}
 if(G.type==='scalpel'){if(dist(p,G.line[d.k])<20)d.on=true;else if(p.y<545&&p.y>90){mark(p.x,p.y,'cut');hurt(7,'חתכת במקום הלא נכון!',p)}}
 else if(G.type==='syringe'){if(dist(p,d)>18&&p.y<545&&p.y>90){mark(p.x,p.y,'blood');hurt(5,'דקירה לא במקום!',p)}}
 else if(G.type==='cautery'){if(p.y<545&&p.y>90&&!d.some(o=>o.v>0&&dist(o,p)<o.s+10)){mark(p.x,p.y,'burn');hurt(5,'שרפת רקמה בריאה!',p)}}
 else if(G.type==='forceps'){G.hold=d.find(o=>!o.done&&dist(o,p)<23)||null;if(G.hold)sfx.tick();else if(((p.x-200)/103)**2+((p.y-365)/74)**2<1)hurt(4,'צבטת! תפוס בדיוק',p)}
 else if(G.type==='bandage'){if(Math.hypot(p.x-d.x,p.y-d.y)<60){G.patched=true;good(50,p.x,p.y);stepDone()}}
});
cv.addEventListener('pointermove',e=>{if(!G||G.over||G.arr)return;const p=pos(e),prev=G.pt;G.pt=p;if(!G.down||G.tool!==need())return;const d=G.data;
 if(G.type==='scalpel'&&d.on){const L=G.line;let moved=false;while(d.k<L.length-1&&dist(p,L[d.k+1])<15){d.k++;moved=true}
   const off=Math.min(...L.slice(Math.max(0,d.k-2),d.k+3).map(q=>dist(p,q)));
   if(off>24){d.on=false;mark(p.x,p.y,'cut');hurt(9,'סטית מהקו!',p);return}
   if(moved){G.dev+=off;G.devN++;if(d.k%3===0){sfx.tick();good(3,p.x,p.y)}}
   if(d.k===L.length-1){d.on=false;stepDone()}}
 else if(G.type==='forceps'&&G.hold){const o=G.hold;G.trail.push({x:p.x,y:p.y,t:performance.now()});o.x=p.x;o.y=p.y;if(speed()>LIMIT[o.it])tooFast(o)}
 else if(G.type==='needle'){const s=d.find(o=>!o.done&&Math.abs(p.x-o.x)<24&&(prev.y-o.y)*(p.y-o.y)<=0&&Math.abs(p.y-o.y)<70&&prev.y!==p.y);
   if(s){const off=Math.abs((prev.x+p.x)/2-s.x);if(off>11){hurt(5,'תפר עקום!',p);G.down=false;return}
     G.dev+=off;G.devN++;s.done=true;sfx.pop();good(15,s.x,s.y);if(d.every(o=>o.done)){G.stitched=true;stepDone()}}}
});
const up=()=>{if(!G||!G.down)return;G.down=false;if(G.over)return;const d=G.data;
 if(G.type==='scalpel'&&d)d.on=false;
 if(G.type==='forceps'&&G.hold){const o=G.hold;G.hold=null;
  if(o.x<120&&o.y>455){o.done=true;sfx.ok();good(30,o.x,o.y);if(d.every(q=>q.done))stepDone()}
  else{if(Math.hypot(o.x-o.hx,o.y-o.hy)>30)hurt(5,'נפל! צריך להביא עד הקערה');o.x=o.hx;o.y=o.hy}}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);

/* ---------- update ---------- */
function update(dt){music();if(!G)return;G.fx.forEach(f=>{f.t-=dt;if(f.vx!=null){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=200*dt}else f.y-=30*dt});G.fx=G.fx.filter(f=>f.t>0);
 G.t+=dt;G.shake=Math.max(0,G.shake-dt);G.warnT-=dt;G.msgT-=dt;if(G.over||G.intro)return;
 G.ouch=Math.max(0,G.ouch-dt);
 if(G.arr){G.arr.t-=dt;G.arr.push-=dt;if(G.arr.t<=0){G.hp=0;finish(false)}return}
 G.stepT+=dt;if(!G.arrDone&&G.p.arrest&&G.step===G.p.arrest&&G.stepT>2.5)return arrest();
 G.time-=dt;G.adrCd-=dt;G.hp-=dt*(G.open?.95:.4);
 if(G.hp<35&&(G.beepT=(G.beepT||0)-dt)<0){G.beepT=.6;sfx.beep()}
 if(G.p.crisis){G.hicT-=dt;if(G.hicT<0){G.hicT=rnd(8,12);G.shake=.6;G.hp=Math.max(1,G.hp-6);tone(220,.3,'square',.08,110);cry(false);G.warn='צניחת לחץ דם!';G.warnT=1.4;
   if(G.type==='scalpel'&&G.data.on){G.data.on=false;say('עצור! המשך מהנקודה הזוהרת',2)}}}
 const d=G.data,p=G.pt;
 if(G.down&&G.tool===need()&&p){
  if(G.type==='swab'){let hit=false;for(const c of d)if(c.v>0&&dist(c,p)<30){c.v-=dt*5;hit=true;if(c.v<=0)good(1,c.x,c.y)}if(hit&&Math.random()<.2)sfx.spray();
   if(d.filter(c=>c.v>0).length<=1){d.forEach(c=>c.v=0);stepDone()}}
  if(G.type==='syringe'&&dist(d,p)<18){d.v-=dt*.7;if(Math.random()<.15)tone(rnd(500,700),.05,'sine',.05);if(d.v<=0){d.v=0;G.asleep=1;good(40,d.x,d.y);stepDone()}}
  if(G.type==='suction'||G.type==='cautery'){for(const o of d)if(o.v>0&&dist(o,p)<o.s+14){o.v-=dt*(G.type==='suction'?.9:1.3);if(Math.random()<.25){tone(G.type==='suction'?rnd(90,150):rnd(1800,2600),.05,'sawtooth',.03);if(G.type==='cautery')G.fx.push({x:o.x,y:o.y,vx:rnd(-15,15),vy:rnd(-110,-60),t:rnd(.3,.6),c:'#dddddd99'})}if(o.v<=0){sfx.pop();good(20,o.x,o.y)}}
   if(d.every(o=>o.v<=0))stepDone()}}
 if(G.over)return;if(!G.arrDone&&G.p.arrest&&G.hp<=8&&G.time>0)return arrest();if(G.time<=0||G.hp<=0){G.time=Math.max(0,G.time);finish(false)}}

/* ---------- drawing ---------- */
function ell(x,y,rx,ry,f,s,lw=4){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw;g.stroke()}}
function box(x,y,w,h,r,f,s,lw=3){g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw;g.stroke()}}
function poly(a,f,s,lw=3){g.beginPath();a.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=lw;g.stroke()}}
function stroke(a,c,lw){g.beginPath();a.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.strokeStyle=c;g.lineWidth=lw;g.lineCap=g.lineJoin='round';g.stroke()}
function txt(s,x,y,size=16,c='#fff',al='center'){g.font=`800 ${size}px system-ui,Arial`;g.textAlign=al;g.textBaseline='middle';g.direction='rtl';g.fillStyle=c;g.fillText(s,x,y)}
function shade(x,y,r,c){const gr=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r*1.15);gr.addColorStop(0,'#fff8');gr.addColorStop(.3,c);gr.addColorStop(1,'#0000');return gr}
function body(x,y,rx,ry,c){ell(x,y,rx,ry,c,'#2a2350',5);ell(x,y,rx-3,ry-3,shade(x,y,Math.max(rx,ry),c));const gr=g.createLinearGradient(x,y,x,y+ry);gr.addColorStop(0,'#0000');gr.addColorStop(1,'#0005');ell(x,y,rx-3,ry-3,gr)}
const INK='#4a2d26';
function metal(x0,x1){const m=g.createLinearGradient(x0,0,x1,0);m.addColorStop(0,'#5d6675');m.addColorStop(.3,'#e9eef5');m.addColorStop(.55,'#aab4c2');m.addColorStop(.8,'#f7faff');m.addColorStop(1,'#6b7383');return m}
/* a surgical instrument, drawn with its working tip at (x,y) and the handle pointing up */
function instrument(id,x,y,rot=.6,sc=1,v=1){g.save();g.translate(x,y);g.rotate(rot);g.scale(sc,sc);const k='#2b303b';
 const bar=(a,c,w)=>{stroke(a,k,w+3);stroke(a,c,w)},P2=(a,b)=>({x:a,y:b});
 if(id==='scalpel'){poly([[0,0],[-9,-10],[-6,-34],[4,-34],[3,-14]],metal(-9,5),k,1.5);box(-5,-108,10,76,4,metal(-5,5),k,1.5);for(let j=-92;j<-52;j+=6)stroke([P2(-4,j),P2(4,j)],'#6b7383',1.5)}
 else if(id==='forceps'){for(const s of[-1,1]){bar([P2(s*2,0),P2(s*11,-38),P2(s*9,-78),P2(s*3,-104)],metal(-14,14),5);for(let j=-66;j<-48;j+=5)stroke([P2(s*7,j),P2(s*13,j)],'#6b7383',1.5)}box(-5,-112,10,12,4,metal(-5,5),k,1.5)}
 else if(id==='swab'){bar([P2(-3,-10),P2(-10,-55),P2(-3,-100)],metal(-12,4),5);bar([P2(3,-10),P2(10,-55),P2(3,-100)],metal(-4,12),5);ell(-9,-112,9,11,null,k,6);ell(-9,-112,9,11,null,'#c9d1dc',3);ell(9,-112,9,11,null,k,6);ell(9,-112,9,11,null,'#c9d1dc',3);ell(0,-4,12,11,'#f4efe2',k,1.5);ell(0,1,9,6,'#a85a1e')}
 else if(id==='syringe'){stroke([P2(0,0),P2(0,-28)],k,3.5);stroke([P2(0,0),P2(0,-28)],'#dfe6ee',1.8);box(-4,-36,8,9,2,'#9aa5b5',k,1.5);box(-10,-90,20,54,4,'#ffffffd0',k,2);const h=44*v;box(-8,-40-h,16,h,2,'#8fd8ffcc');for(let j=-82;j<-42;j+=8)stroke([P2(-9,j),P2(-2,j)],k,1);box(-16,-95,32,6,3,metal(-16,16),k,1.5);const py=-95-22*v;box(-3,py,6,22*v+2,1,'#c9d1dc',k,1);box(-12,py-6,24,7,3,metal(-12,12),k,1.5)}
 else if(id==='suction'){bar([P2(0,-2),P2(1,-28),P2(9,-58),P2(9,-92)],metal(-4,16),7);ell(0,-2,5,4,'#c9d1dc',k,1.5);box(3,-104,12,16,3,'#7d8797',k,1.5);bar([P2(9,-104),P2(14,-118),P2(30,-122)],'#bfe6f2',8)}
 else if(id==='cautery'){stroke([P2(0,0),P2(0,-22)],k,4);stroke([P2(0,0),P2(0,-22)],'#cfd6e0',2);box(-4,-34,8,14,2,'#e8ecf2',k,1.5);box(-9,-104,18,72,7,'#2f6fd0',k,2);box(-4,-84,8,12,3,'#ffd23f',k,1);box(-4,-66,8,12,3,'#5ab8ff',k,1);stroke([P2(0,-104),P2(8,-118),P2(24,-116)],'#2b303b',3);ell(0,1,3,3,'#ffd23f')}
 else if(id==='needle'){g.beginPath();g.arc(8,-4,11,.3,Math.PI*1.25);g.strokeStyle=k;g.lineWidth=4;g.stroke();g.strokeStyle='#e9eef5';g.lineWidth=2;g.stroke();g.beginPath();g.moveTo(17,-1);g.bezierCurveTo(40,-20,10,-40,34,-62);g.strokeStyle='#3b2a8c';g.lineWidth=2;g.stroke();bar([P2(-2,-12),P2(3,-58),P2(-8,-92)],metal(-12,6),5);bar([P2(3,-12),P2(-3,-58),P2(8,-92)],metal(-6,12),5);ell(-11,-103,8,10,null,k,6);ell(-11,-103,8,10,null,'#d9b24a',3);ell(11,-103,8,10,null,k,6);ell(11,-103,8,10,null,'#d9b24a',3);ell(0,-50,3,3,'#d9b24a',k,1)}
 else{g.rotate(-.5);g.translate(0,-48);box(-34,-24,68,48,8,'#f7ead9',k,2);box(-17,-13,34,26,4,'#fff',k,1);for(const a of[-27,27])for(const b of[-12,0,12])ell(a,b,1.8,1.8,'#c4a98a')}
 g.restore()}
/* how fast (screen units per second) each thing may be pulled */
const LIMIT={glass:120,appendix:140,tumor:150,stone:190,metal:200,screw:230,key:320,coin:340,shard:120};
function speed(){const a=G.trail||[],now=performance.now();let l=0,n=a.length;while(n&&now-a[0].t>160){a.shift();n--}for(let i=1;i<a.length;i++)l+=dist(a[i-1],a[i]);return a.length<2?0:l/Math.max(.12,(a[a.length-1].t-a[0].t)/1000)}
function tooFast(o){G.hold=null;G.down=false;const at={x:o.x,y:o.y};
 if(o.it==='glass'){o.it='shard';o.x=o.hx=clamp(o.x-20,130,270);o.y=o.hy=clamp(o.y,320,410);G.data.push({it:'shard',x:clamp(at.x+24,130,270),y:clamp(at.y+16,320,410),hx:clamp(at.x+24,130,270),hy:clamp(at.y+16,320,410),done:false});tone(2400,.3,'square',.08,500);hurt(12,'הזכוכית נשברה!',at)}
 else{mark(at.x,at.y,'blood');o.x=o.hx;o.y=o.hy;hurt(9,o.it==='appendix'||o.it==='tumor'?'קרע! לאט יותר':'מהר מדי, זה פצע!',at)}}
const ITEMS={shard:'שבר זכוכית',coin:'מטבע',stone:'אבן מרה',glass:'זכוכית',metal:'רסיס',screw:'בורג',key:'מפתח',tumor:'גידול',appendix:'תוספתן'};
function item(it,x,y){g.save();g.translate(x,y);const k='#3a2226';
 if(it==='coin'){ell(0,0,16,16,'#d8b34a',k,2);ell(0,0,11,11,null,'#8c6a14',2);txt('10',0,1,12,'#8c6a14')}
 else if(it==='stone'){poly([[-13,-6],[-4,-14],[9,-11],[15,0],[8,12],[-7,13],[-15,4]],'#8a8f4a',k,2);ell(-4,-4,4,3,'#c3c785');ell(5,4,3,2,'#5d6130')}
 else if(it==='shard'){poly([[-9,-8],[10,-2],[-2,11]],'#bfeaf0cc','#2b6a75',2)}
 else if(it==='glass'){poly([[-5,-18],[12,-4],[4,17],[-9,6]],'#bfeaf0cc','#2b6a75',2);stroke([{x:-3,y:-12},{x:2,y:8}],'#fff',2)}
 else if(it==='metal'){poly([[-17,5],[-6,-9],[0,-2],[14,-12],[9,7],[-2,12]],metal(-17,14),'#2b303b',2)}
 else if(it==='screw'){g.rotate(.8);box(-10,-18,20,8,3,metal(-10,10),'#2b303b',1.5);poly([[-5,-10],[5,-10],[3,14],[0,20],[-3,14]],metal(-5,5),'#2b303b',1.5);for(let j=-6;j<14;j+=5)stroke([{x:-5,y:j},{x:5,y:j+3}],'#4d5563',1.5)}
 else if(it==='key'){ell(-12,0,10,10,null,'#2b303b',8);ell(-12,0,10,10,null,'#d8b34a',4.5);box(-3,-3.5,27,7,2,'#d8b34a','#2b303b',1.5);box(13,3,4,8,1,'#d8b34a','#2b303b',1.5);box(20,3,4,6,1,'#d8b34a','#2b303b',1.5)}
 else if(it==='tumor'){for(const[a,b,r]of[[-8,0,12],[7,-6,11],[6,8,12]])ell(a,b,r,r,'#c98a9e',k,2);for(const[a,b]of[[-8,-2],[8,-6],[5,9]])ell(a,b,3,3,'#a8627a')}
 else{stroke([{x:-14,y:-10},{x:-2,y:-6},{x:6,y:4},{x:13,y:13}],k,15);stroke([{x:-14,y:-10},{x:-2,y:-6},{x:6,y:4},{x:13,y:13}],'#e0766a',11);ell(11,11,8,8,'#c2453f')}
 g.restore()}
function patient(){const p=G.p,sk=p.sk,t=G.t,br=Math.sin(t*2)*1.5;
 const done=G.over&&G.hp>0&&G.time>0,asleep=G.asleep&&!done,pain=G.ouch>0||(!asleep&&!done&&G.hp<35);
 /* table and body */
 box(66,110,268,430,40,'#6f7f95','#2b303b',4);box(80,118,240,60,26,'#eef2f7','#2b303b',3);
 if(p.long){ell(200,142,58,52,p.hair,INK,3);box(142,140,30,70,15,p.hair);box(228,140,30,70,15,p.hair)}
 box(183,170,34,40,10,sk,INK,3);
 g.beginPath();g.moveTo(108,540);g.bezierCurveTo(112,360,80,250,120,212);g.quadraticCurveTo(160,192,200,194);g.quadraticCurveTo(240,192,280,212);g.bezierCurveTo(320,250,288,360,292,540);g.closePath();g.fillStyle=sk;g.fill();g.strokeStyle=INK;g.lineWidth=3;g.stroke();
 /* head */
 ell(154,142,8,11,sk,INK,3);ell(246,142,8,11,sk,INK,3);ell(200,138,45,50,sk,INK,3);
 g.beginPath();g.ellipse(200,128,47,44,0,Math.PI*1.04,Math.PI*1.96);g.quadraticCurveTo(200,106,154,123);g.fillStyle=p.hair;g.fill();
 if(p.beard){g.beginPath();g.ellipse(200,150,42,38,0,.15,Math.PI-.15);g.quadraticCurveTo(200,158,241,156);g.fillStyle=p.hair;g.fill()}
 const blink=(t%3.7)<.13;
 for(const x of[182,218]){if((asleep&&!pain)||done||blink)stroke([{x:x-7,y:136},{x,y:done?131:140},{x:x+7,y:136}],INK,2.5);else{ell(x,136,8,pain?4:6,'#fff',INK,2);ell(x+(G.pt?clamp((G.pt.x-x)/70,-3,3):0),137,3,3,INK)}
   stroke([{x:x-9,y:pain?123:125},{x:x+9,y:pain?(x<200?128:128):125}],p.hair,3)}
 stroke([{x:200,y:142},{x:196,y:154},{x:201,y:156}],'#00000055',2.5);
 if(G.arr){stroke([{x:175,y:133},{x:189,y:141}],INK,2.5);stroke([{x:189,y:133},{x:175,y:141}],INK,2.5)}
 if(asleep&&!(G.ouch>0)){box(174,148,52,34,16,'#bfeaf2cc','#2b6a75',2.5);ell(200,165,9,9,'#7fc3d0','#2b6a75',2);stroke([{x:200,y:180},{x:200,y:192},{x:262,y:200},{x:330,y:180}],'#7fc3d0',7)}
 else if(done){g.beginPath();g.arc(200,163,13,.1,Math.PI-.1);g.strokeStyle=INK;g.lineWidth=3.5;g.stroke()}
 else if(pain)ell(200,170,8,9,'#7a2430',INK,2);else stroke([{x:189,y:169},{x:200,y:167},{x:211,y:170}],INK,3);
 /* surgical drape with a window over the belly */
 g.beginPath();g.moveTo(58,216+br);g.quadraticCurveTo(200,190+br,342,216+br);g.lineTo(354,544);g.lineTo(46,544);g.closePath();g.moveTo(322,365);g.ellipse(200,365,122,102,0,0,TAU);
 const dg=g.createLinearGradient(46,200,354,544);dg.addColorStop(0,'#3fa58c');dg.addColorStop(1,'#1f6f61');g.fillStyle=dg;g.fill('evenodd');g.strokeStyle='#12463d';g.lineWidth=3;g.stroke();
 for(const[a,b,c,d]of[[80,240,70,520],[320,236,336,530],[120,480,150,540],[290,490,262,538]])stroke([{x:a,y:b},{x:c,y:d}],'#00000022',5);
 ell(200,365+br,5,3,'#00000030')}
function operation(){const d=G.data,L=G.line,t=G.t,type=G.type;
 /* iodine stays on the skin */
 for(const c of G.iodine){g.globalAlpha=(1-clamp(c.v,0,1))*.4;ell(c.x,c.y,19,17,'#b5651d')}g.globalAlpha=1;
 if(type==='swab')for(const c of d)if(c.v>0)ell(c.x,c.y,2.5,2.5,'#ffffffaa');
 if(G.open){ell(200,365,116,86,'#e88a86',INK,3);ell(200,365,103,74,'#7c2230');
   for(const[a,b,rx,ry,c]of[[-45,-22,40,24,'#a33a3f'],[38,-18,44,28,'#8e3038'],[-20,24,48,26,'#c06a72'],[42,26,34,22,'#b25560']])ell(200+a,365+b,rx,ry,c,'#5a1822',2);
   for(let k=0;k<5;k++)stroke([{x:150+k*14,y:392+(k%2)*10},{x:166+k*14,y:402-(k%2)*12},{x:180+k*14,y:390+(k%2)*8}],'#d98890',7);
   ell(168,336,14,5,'#ffffff30');
   for(const s of[-1,1]){const x=200+s*104;stroke([{x:x+s*56,y:365},{x:x,y:365}],'#2b303b',13);stroke([{x:x+s*56,y:365},{x:x,y:365}],'#cfd7e2',9);stroke([{x:x-s*6,y:338},{x:x+s*4,y:338},{x:x+s*4,y:392},{x:x-s*6,y:392}],'#2b303b',9);stroke([{x:x-s*6,y:338},{x:x+s*4,y:338},{x:x+s*4,y:392},{x:x-s*6,y:392}],'#e9eef5',5)}}
 else if(L){const k=type==='scalpel'?d.k:L.length-1;
   if(type==='scalpel'){g.setLineDash([8,8]);stroke(L,'#5b2a86',3.5);g.setLineDash([])}
   if(!G.patched&&k>0){stroke(L.slice(0,k+1),'#7c2230',G.stitched?5:9);stroke(L.slice(0,k+1),'#c8434d',G.stitched?2:4)}
   if(type==='scalpel'){const q=L[k];ell(q.x,q.y,11+Math.sin(t*8)*3,11+Math.sin(t*8)*3,'#ffe27a99','#fff',3)}
   if(G.stitched&&!G.patched)for(let j=2;j<L.length;j+=5){const s=L[j];stroke([{x:s.x-5,y:s.y-11},{x:s.x+5,y:s.y+11}],'#231a55',2.5);ell(s.x-5,s.y-11,2,2,'#231a55');ell(s.x+5,s.y+11,2,2,'#231a55')}}
 if(type==='needle')for(const s of d){if(s.done){stroke([{x:s.x-6,y:s.y-13},{x:s.x+6,y:s.y+13}],'#231a55',3);ell(s.x-6,s.y-13,2.5,2.5,'#231a55');ell(s.x+6,s.y+13,2.5,2.5,'#231a55')}else{ell(s.x,s.y-24,5,5,'#ffe27a',INK,2);ell(s.x,s.y+24,5,5,'#ffe27a',INK,2);g.setLineDash([3,4]);stroke([{x:s.x,y:s.y-18},{x:s.x,y:s.y+18}],'#ffffffcc',2);g.setLineDash([])}}
 if(type==='syringe'){const r=15+Math.sin(t*7)*3;ell(d.x,d.y,r,r,'#ffe27a55','#fff',3);stroke([{x:d.x-22,y:d.y},{x:d.x+22,y:d.y}],'#fff',2);stroke([{x:d.x,y:d.y-22},{x:d.x,y:d.y+22}],'#fff',2)}
 if(G.patched&&L){const y=L[15].y;g.save();g.translate(200,y);g.rotate(-.06);box(-112,-34,224,68,14,'#f4e4cf','#8a6d50',3);box(-70,-24,140,48,8,'#fffdf8','#d8c6ae',2);for(let a=-98;a<=98;a+=14)if(Math.abs(a)>76)for(let b=-18;b<=18;b+=12)ell(a,b,2,2,'#c4a98a');g.restore()}
 if(type==='bandage'&&!G.patched){g.setLineDash([9,7]);box(d.x-90,d.y-34,180,68,14,'#ffffff33','#ffe27a',4);g.setLineDash([])}
 if(type==='suction')for(const o of d)if(o.v>0){const r=o.s*(.3+o.v*.7);ell(o.x,o.y,r,r*.72,'#b5101f','#6d0712',2);ell(o.x+r*.6,o.y+r*.3,r*.35,r*.28,'#b5101f');ell(o.x-r*.3,o.y-r*.22,r*.22,r*.11,'#ffffffaa')}
 if(type==='cautery')for(const o of d)if(o.v>0){const u=(t*1.6+o.x)%1;stroke([{x:o.x-14,y:o.y+8},{x:o.x,y:o.y},{x:o.x+13,y:o.y+10}],'#c8202e',6);ell(o.x,o.y,5+o.v*4,5+o.v*4,'#ff3446','#fff',1.5);ell(o.x+Math.sin(o.y)*6,o.y+6+u*22,3*(1-u)+1,4*(1-u)+1,'#d5121f')}
 if(type==='forceps'){g.save();g.translate(64,500);ell(0,4,52,34,'#0003');ell(0,0,52,34,metal(-52,52),'#2b303b',3);ell(0,0,42,24,'#8f99a8');g.restore();txt('קערה',64,543,12,'#fff');
   d.filter(o=>o.done).forEach((o,k)=>item(o.it,42+k%3*22,492+(k/3|0)*14));
   for(const o of d)if(!o.done){if(o!==G.hold)ell(o.x,o.y,21+Math.sin(t*5)*2,21+Math.sin(t*5)*2,null,'#ffe27a99',2);item(o.it,o.x,o.y)}}}
function damage(){for(const m of G.marks){g.save();g.translate(m.x,m.y);g.rotate(m.a);
 if(m.k==='cut'){stroke([{x:-13,y:0},{x:0,y:-2},{x:13,y:1}],'#8c1420',4);ell(5,6,3,4,'#b5101f')}else if(m.k==='burn'){ell(0,0,11,9,'#3a1c14cc');ell(0,0,5,4,'#0d0605')}else{ell(0,0,7,6,'#b5101f');ell(8,5,3,3,'#b5101f')}g.restore()}}
function xray(){const d=G.data,t=G.t;box(22,112,356,428,16,'#05121f','#8fa3bd',7);
 const bone='#cfe6f5';g.save();g.globalAlpha=.16;ell(200,330,128,190,'#7fb8e0');g.globalAlpha=.62;
 for(let y=150;y<500;y+=24)box(188,y,24,19,6,bone);
 for(let k=0;k<6;k++)for(const s of[-1,1]){g.beginPath();g.moveTo(200+s*12,160+k*25);g.quadraticCurveTo(200+s*120,150+k*26,200+s*(108-k*4),232+k*24);g.strokeStyle=bone;g.lineWidth=8;g.stroke()}
 for(const s of[-1,1]){g.beginPath();g.ellipse(200+s*58,478,52,38,s*.5,0,TAU);g.strokeStyle=bone;g.lineWidth=13;g.stroke()}
 g.restore();
 for(const o of d){g.save();g.filter='grayscale(1) brightness(2)';item(o.it,o.x,o.y);g.restore();if(o.done){ell(o.x,o.y,26,26,null,'#8cf27a',3);txt(ITEMS[o.it],o.x,o.y+38,12,'#8cf27a')}}
 const sy=130+((t*90)%390);stroke([{x:32,y:sy},{x:368,y:sy}],'#7fd8ff30',3);txt(G.p.d,200,524,14,'#8fd8ff')}
function draw(){g.setTransform(1,0,0,1,0,0);g.fillStyle='#10232b';g.fillRect(0,0,cv.width,cv.height);if(!G)return;g.setTransform(S,0,0,S,OX,OY);
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#35606a');bg.addColorStop(1,'#10232b');g.fillStyle=bg;g.fillRect(0,0,W,H);
 for(let x=0;x<W;x+=50)stroke([{x,y:0},{x,y:550}],'#ffffff0c',1);for(let y=0;y<550;y+=50)stroke([{x:0,y},{x:W,y}],'#ffffff0c',1);
 g.save();if(G.shake>0)g.translate(rnd(-5,5),rnd(-5,5));
 if(G.type==='xray'&&!G.intro)xray();else{patient();if(G.type!=='xray'){operation();damage()}}
 if(G.ouch>.2&&!G.intro){box(250,118,100,38,16,'#fff','#b0303c',3);txt('אָאוּ!!',300,138,19,'#b0303c')}
 if(G.arr)arrestDraw();
 g.restore();
 for(const f of G.fx){g.globalAlpha=clamp(f.t*2,0,1);if(f.s)txt(f.s,f.x,f.y-18,f.neg?21:17,f.neg?'#ff6a6a':'#ffe27a');else ell(f.x,f.y,f.vy<0?6:3.5,f.vy<0?6:3.5,f.c);g.globalAlpha=1}
 /* monitor */
 box(6,6,388,70,14,'#04100cee','#5c6b78',3);txt('✕',24,23,18,'#9fb8c4');txt(G.p.n+' · '+G.p.d,200,23,15,'#ffe27a');
 txt('⏱ '+Math.ceil(G.time),352,23,16,G.time<20?'#ff7a7a':'#fff');txt(G.score+'',66,23,15);
 const col=G.hp<35?'#ff5a5a':'#5dff8a';box(16,46,170,16,8,'#1d3a30');box(16,46,Math.max(0,G.hp*1.7),16,8,col);txt('מצב המטופל',101,54,11,'#04100c');
 txt('♥ '+Math.round(G.hp<=0||G.arr?0:60+(100-G.hp)*.7),224,54,16,col);
 const a=[];for(let x=0;x<=128;x+=3){const u=(x+t2()*90)%60;a.push({x:256+x,y:55-(G.arr?0:u>22&&u<28?14:u>=28&&u<34?-8:0)})}stroke(a,col,2);
 box(ADR.x,ADR.y,ADR.w,ADR.h,10,G.adrCd>0||!G.adr?'#3a4650':'#b0303c','#fff',2);txt(G.adrCd>0&&G.adr?'אדרנלין '+Math.ceil(G.adrCd):'אדרנלין ×'+G.adr,ADR.x+46,ADR.y+17,13);
 if(G.warnT>0&&!G.arr)txt(G.warn,160,98,19,'#ffb0b0');
 /* instrument tray */
 box(2,550,396,168,16,metal(2,398),'#2b303b',3);box(8,556,384,156,10,'#1d5d52');
 TOOLS.forEach((o,i)=>{const r=toolRect(i),sel=G.tool===o.id;box(r.x,r.y,r.w,r.h,12,sel?'#f4fbff':'#2a7a6b',sel?'#ffe27a':'#59a898',sel?4:2);
   if(G.i===0&&!save.stars[0]&&!G.intro&&need()===o.id&&!sel&&Math.sin(G.t*7)>0)box(r.x,r.y,r.w,r.h,12,null,'#ffe27a',4);
   instrument(o.id,r.x+22,r.y+50,1.2,.48);txt(o.n,r.x+45,r.y+63,12,sel?'#10232b':'#fff')});
 /* the instrument in your hand */
 if(G.down&&G.pt&&G.tool&&!G.over&&!G.intro&&G.type!=='xray'&&G.pt.y<550&&!G.arr){const v=G.type==='syringe'?G.data.v:1;
   if(G.tool==='forceps'&&G.hold)instrument('forceps',G.pt.x+4,G.pt.y+4,.6,1.15);else instrument(G.tool,G.pt.x,G.pt.y,.6,1.15,v)}
 if(G.hold&&G.type==='forceps'){const r=speed()/LIMIT[G.hold.it],y=clamp(G.hold.y+34,110,520),x=clamp(G.hold.x-45,8,300);box(x,y,90,13,6,'#000c','#fff',1.5);box(x+2,y+2,86*clamp(r,0,1),9,4,r<.6?'#5dff8a':r<.85?'#ffd23f':'#ff5a5a');txt(r<.6?'יפה, לאט':'לאט!',x+45,y+24,13,r<.6?'#5dff8a':'#ff8f8f')}
 if(G.msgT>0&&!G.intro&&!G.arr){box(122,498,270,46,14,'#04100cee','#59a898',2);wrap(G.msg,257,521,254,13)}
 if(G.intro){g.fillStyle='#000a';g.fillRect(0,0,W,H);box(30,240,340,230,22,'#fff','#2a7a6b',6);txt(G.p.n,200,278,24,'#14584c');txt(G.p.d,200,308,17,'#b0303c');wrap(G.p.t,200,368,300,17,'#10232b');txt('נגע כדי להתחיל',200,442,16,'#b0303c')}}
const t2=()=>G?G.t:0;
function wrap(s,x,y,w,size,c){g.font=`800 ${size}px system-ui,Arial`;const lines=[''];for(const word of s.split(' ')){const l=lines[lines.length-1],n=l?l+' '+word:word;if(g.measureText(n).width>w&&l)lines.push(word);else lines[lines.length-1]=n}
 lines.forEach((l,i)=>txt(l,x,y+(i-(lines.length-1)/2)*size*1.25,size,c))}
let last=0;function loop(ms){const dt=Math.min(.05,(ms-last)/1000||0);last=ms;update(dt);draw();requestAnimationFrame(loop)}
showMenu();requestAnimationFrame(loop);
