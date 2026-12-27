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
function music(){if(!ac||muted||ac.currentTime<musT)return;const seq=[0,7,3,10,5,12,3,7,-2,5,2,9,3,10,7,2];const f=220*Math.pow(2,seq[musN%16]/12);tone(f,.5,'sine',.035);if(musN%4==0)tone(f/2,1.4,'triangle',.04);musN++;musT=ac.currentTime+.36}
function audioOn(){if(!ac){try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(ac&&ac.state==='suspended')ac.resume()}

/* ---------- tools ---------- */
const TOOLS=[{id:'swab',n:'חיטוי'},{id:'syringe',n:'מזרק הרדמה'},{id:'scalpel',n:'אזמל'},{id:'forceps',n:'מלקחיים'},
 {id:'suction',n:'שואב'},{id:'cautery',n:'צורב'},{id:'needle',n:'מחט וחוט'},{id:'bandage',n:'תחבושת'}];
const HINT={xray:'צילום רנטגן: געה בממצא כדי לאתר אותו',swab:'חיטוי: מרח על כל האזור',syringe:'מזרק: החזק על הנקודה עד שיתרוקן',scalpel:'אזמל: חתוך לאורך הקו, מתחילתו',forceps:'מלקחיים: הוצא כל ממצא אל הקערה',suction:'שואב: החזק על הדם עד שנעלם',cautery:'צורב: החזק על כל כלי דם מדמם',needle:'מחט וחוט: העבר מצד לצד של החתך',bandage:'תחבושת: געה במקום המסומן'};

/* ---------- patients ---------- */
const P=[
 {n:'יוסי, 34',d:'בליעת מטבעות',sk:'#f0c7a1',hair:'#3b2a20',t:'"שמרתי עליהם בפה. ואז התעטשתי."',time:110,steps:[['xray'],['swab'],['syringe'],['scalpel','line'],['forceps',['coin','coin']],['needle'],['bandage']]},
 {n:'מיכל, 27',d:'דלקת תוספתן',sk:'#e8b48c',hair:'#6b3b22',long:1,t:'"כואב לי נורא בצד הימני של הבטן."',time:115,steps:[['xray'],['swab'],['syringe'],['scalpel','arc'],['suction',2],['forceps',['appendix']],['cautery',2],['needle'],['bandage']]},
 {n:'אבי, 52',d:'אבני מרה',sk:'#d9a074',hair:'#8d8d8d',beard:1,t:'"אחרי כל ארוחה זה תוקף אותי."',time:120,steps:[['xray'],['swab'],['syringe'],['scalpel','arc'],['forceps',['stone','stone','stone','stone']],['needle'],['bandage']]},
 {n:'נועה, 31',d:'רסיסי זכוכית',sk:'#f4d0b0',hair:'#c9953f',long:1,t:'"נפלתי דרך שולחן זכוכית."',time:125,steps:[['xray'],['swab'],['syringe'],['scalpel','wave'],['forceps',['glass','glass','glass','glass','glass']],['cautery',3],['needle'],['bandage']]},
 {n:'דוד, 45',d:'דימום פנימי',sk:'#b97f58',hair:'#1f1712',t:'"אני מרגיש חלש... ומסוחרר."',time:120,crisis:1,steps:[['swab'],['syringe'],['scalpel','line'],['suction',4],['cautery',5],['suction',2],['needle'],['bandage']]},
 {n:'רות, 68',d:'גידול שפיר',sk:'#efc4a4',hair:'#d9d9e0',long:1,t:'"הרופא אמר שצריך להוציא את זה."',time:125,steps:[['xray'],['swab'],['syringe'],['scalpel','arc'],['cautery',3],['forceps',['tumor']],['suction',3],['needle'],['bandage']]},
 {n:'עומר, 23',d:'תאונת אופנוע',sk:'#e3ad83',hair:'#2e1d14',t:'"רק שריטה, נשבע."',time:135,crisis:1,steps:[['xray'],['swab'],['syringe'],['scalpel','wave'],['suction',4],['forceps',['metal','metal','glass','screw']],['cautery',4],['needle'],['bandage']]},
 {n:'ראש העיר, 59',d:'ניתוח חירום משולב',sk:'#e9b9a0',hair:'#55463c',beard:1,boss:1,t:'"יש לי נאום בבוקר. תעשו משהו!"',time:165,crisis:1,steps:[['xray'],['swab'],['syringe'],['scalpel','wave'],['suction',4],['forceps',['key','stone','stone']],['cautery',4],['scalpel','line'],['forceps',['tumor','appendix']],['suction',3],['needle'],['bandage']]}];
let save={stars:[],best:0};try{Object.assign(save,JSON.parse(localStorage.surgery||'{}'))}catch(e){}
const store=()=>{try{localStorage.surgery=JSON.stringify(save)}catch(e){}};

/* ---------- menu ---------- */
let G=null;
function showMenu(extra=''){G=null;menu.style.display='flex';
 const open=save.stars.length;
 menu.innerHTML=`<h1>חדר ניתוח</h1><p>אתה המנתח התורן. אבחן ברנטגן, הרדם, חתוך, טפל ותפור.</p>${extra}
 ${P.map((p,i)=>`<button class="lv" data-l="${i}" ${i>open?'disabled':''}><span>${i+1}. ${p.n} · ${p.d}</span><span class="st">${save.stars[i]?'★'.repeat(save.stars[i]):i>open?'🔒':'חדש'}</span></button>`).join('')}
 <button class="go" data-l="night" ${open<3?'disabled':''}>משמרת לילה אינסופית${save.best?' · שיא '+save.best:open<3?' (אחרי 3 מטופלים)':''}</button>
 <button data-l="mute">${muted?'🔇 הקול כבוי':'🔊 הקול דולק'}</button>`}
menu.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;audioOn();const l=b.dataset.l;
 if(l==='mute'){muted=!muted;showMenu()}else if(l==='night')night(1,0);else start(+l)};

function night(n,score){const base=P[Math.random()*(P.length-1)|0],keys=['coin','stone','glass','metal','screw','key','tumor'],pick=c=>Array.from({length:c},()=>keys[Math.random()*keys.length|0]);
 const mids=[['forceps',pick(Math.min(2+(n>>1),6))],['suction',Math.min(2+(n>>1),6)],['cautery',Math.min(2+(n>>1),7)]].sort(()=>Math.random()-.5).slice(0,Math.min(2+(n>>2),3));
 start(-1,{...base,n:'מטופל '+n,d:'מיון לילה',t:'"דוקטור, זה דחוף!"',time:Math.max(80,130-n*4),crisis:n>3,boss:0,steps:[['swab'],['syringe'],['scalpel',['line','arc','wave'][n%3]],...mids,['needle'],['bandage']],night:n,score})}

/* ---------- operation ---------- */
const AREA={x:200,y:365,r:118};
function start(i,custom){const p=custom||P[i];menu.style.display='none';
 G={i,p,step:-1,tool:null,hp:100,time:p.time,score:p.score||0,combo:0,mist:0,adrCd:0,open:0,shake:0,hicT:8,t:0,fx:[],msg:'',msgT:0,over:0,intro:1,asleep:0,iodine:[],line:null,stitched:false,patched:false,p0:null,down:false};next()}
function spot(r=80){const a=rnd(0,TAU),d=Math.sqrt(Math.random())*r;return{x:AREA.x+Math.cos(a)*d,y:AREA.y+Math.sin(a)*d*.75}}
function path(kind){const pts=[];for(let k=0;k<=30;k++){const u=k/30,x=110+180*u;let y=365;if(kind==='arc')y=395-Math.sin(u*Math.PI)*60;if(kind==='wave')y=365+Math.sin(u*TAU)*32;pts.push({x,y})}return pts}
function next(){G.step++;if(G.step>=G.p.steps.length)return finish(true);
 const [type,arg]=G.p.steps[G.step];G.type=type;G.data=null;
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
function hurt(v,why){G.hp=Math.max(0,G.hp-v);G.combo=0;G.mist++;G.shake=Math.max(G.shake,.25);sfx.bad();if(why){G.warn=why;G.warnT=1.6}navigator.vibrate&&navigator.vibrate(60)}
function good(pts,x,y){G.combo++;const v=pts*Math.min(5,1+(G.combo/4|0));G.score+=v;if(pts>=20){G.fx=G.fx.filter(f=>!f.s);G.fx.push({x,y,t:.8,s:'+'+v})}}
function sparkle(x,y,c){for(let k=0;k<8;k++)G.fx.push({x,y,vx:rnd(-90,90),vy:rnd(-110,40),t:rnd(.4,.8),c})}
function stepDone(){sfx.ok();sparkle(AREA.x,AREA.y,'#ffe27a');next()}
function finish(win){G.over=1;const g0=G;
 if(win){sfx.win();const stars=g0.mist<=1&&g0.time>g0.p.time*.35?3:g0.mist<=5?2:1,total=g0.score+Math.round(g0.time)*5+Math.round(g0.hp)*3;
  if(g0.p.night){const n=g0.p.night;save.best=Math.max(save.best,total);store();setTimeout(()=>{if(G===g0)night(n+1,total)},1300);say('הניתוח הצליח! המטופל הבא בדרך',9);return}
  save.stars[g0.i]=Math.max(save.stars[g0.i]||0,stars);store();
  setTimeout(()=>{if(G===g0)showMenu(`<h1>${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</h1><p>הניתוח של ${g0.p.n} הצליח · ${total} נקודות</p>${g0.i<P.length-1?`<button class="go" data-l="${g0.i+1}">למטופל הבא</button>`:'<p>סיימת את כל התורנות. מנהלת המחלקה מינתה אותך למנתח בכיר!</p>'}`)},900)}
 else{sfx.bad();setTimeout(()=>{if(G===g0)showMenu(`<p>${g0.time<=0?'נגמר הזמן':'הדופק ירד מדי'}. ${g0.p.n} יוצב ומחכה לניסיון נוסף.${g0.p.night?' ניקוד: '+g0.score:''}</p><button class="go" data-l="${g0.p.night?'night':g0.i}">נסה שוב</button>`)},900)}}

/* ---------- input ---------- */
const pos=e=>{const r=cv.getBoundingClientRect(),d=cv.width/r.width;return{x:((e.clientX-r.left)*d-OX)/S,y:((e.clientY-r.top)*d-OY)/S}};
const toolRect=i=>({x:301-(i%4)*96,y:i<4?560:640,w:90,h:74});
const ADR={x:300,y:82,w:92,h:32};
cv.addEventListener('pointerdown',e=>{audioOn();if(!G||G.over)return;e.preventDefault();const p=pos(e);try{cv.setPointerCapture(e.pointerId)}catch(_){}
 if(G.intro){G.intro=0;return}
 if(p.x<52&&p.y<40){showMenu();return}
 if(p.x>ADR.x&&p.x<ADR.x+ADR.w&&p.y>ADR.y&&p.y<ADR.y+ADR.h){if(G.adrCd<=0){G.hp=Math.min(100,G.hp+30);G.adrCd=14;sfx.ok();sparkle(346,98,'#8cf27a')}else say('האדרנלין עוד לא מוכן',1.2);return}
 for(let i=0;i<TOOLS.length;i++){const r=toolRect(i);if(p.x>r.x&&p.x<r.x+r.w&&p.y>r.y&&p.y<r.y+r.h){G.tool=TOOLS[i].id;sfx.tick();return}}
 G.down=true;G.p0=p;G.pt=p;const d=G.data;
 if(G.type==='xray'){const f=d.find(o=>!o.done&&dist(o,p)<30);if(f){f.done=true;sfx.pop();good(25,f.x,f.y);if(d.every(o=>o.done))stepDone()}return}
 if(!G.tool){say('קודם בוחרים כלי מהמגש',2);return}
 if(G.tool!==need()){if(Math.hypot(p.x-AREA.x,p.y-AREA.y)<130)hurt(6,'לא הכלי הנכון!');return}
 if(G.type==='scalpel'){if(dist(p,G.line[d.k])<28)d.on=true;else say('מתחילים מהנקודה הזוהרת',1.5)}
 else if(G.type==='forceps'){G.hold=d.find(o=>!o.done&&dist(o,p)<34)||null;if(G.hold)sfx.tick()}
 else if(G.type==='bandage'){if(Math.hypot(p.x-d.x,p.y-d.y)<60){G.patched=true;good(50,p.x,p.y);stepDone()}}
});
cv.addEventListener('pointermove',e=>{if(!G||G.over)return;const p=pos(e),prev=G.pt;G.pt=p;if(!G.down||G.tool!==need())return;const d=G.data;
 if(G.type==='scalpel'&&d.on){const L=G.line;let moved=false;while(d.k<L.length-1&&dist(p,L[d.k+1])<20){d.k++;moved=true}
   if(moved){if(d.k%3===0){sfx.tick();good(3,p.x,p.y)}}else if(dist(p,L[d.k])>42){d.on=false;hurt(8,'סטית מהקו!')}
   if(d.k===L.length-1){d.on=false;stepDone()}}
 else if(G.type==='forceps'&&G.hold){G.hold.x=p.x;G.hold.y=p.y}
 else if(G.type==='needle'){const s=d.find(o=>!o.done&&Math.abs(p.x-o.x)<20&&(prev.y-o.y)*(p.y-o.y)<=0&&Math.abs(p.y-o.y)<70&&prev.y!==p.y);
   if(s){s.done=true;sfx.pop();good(15,s.x,s.y);if(d.every(o=>o.done)){G.stitched=true;stepDone()}}}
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
 G.time-=dt;G.adrCd-=dt;G.hp-=dt*(G.open?.7:.25);
 if(G.hp<35&&(G.beepT=(G.beepT||0)-dt)<0){G.beepT=.6;sfx.beep()}
 if(G.p.crisis){G.hicT-=dt;if(G.hicT<0){G.hicT=rnd(8,12);G.shake=.6;G.hp=Math.max(1,G.hp-6);tone(220,.3,'square',.08,110);G.warn='צניחת לחץ דם!';G.warnT=1.4;
   if(G.type==='scalpel'&&G.data.on){G.data.on=false;say('עצור! המשך מהנקודה הזוהרת',2)}}}
 const d=G.data,p=G.pt;
 if(G.down&&G.tool===need()&&p){
  if(G.type==='swab'){let hit=false;for(const c of d)if(c.v>0&&dist(c,p)<30){c.v-=dt*5;hit=true;if(c.v<=0)good(1,c.x,c.y)}if(hit&&Math.random()<.2)sfx.spray();
   if(d.filter(c=>c.v>0).length<=1){d.forEach(c=>c.v=0);stepDone()}}
  if(G.type==='syringe'&&dist(d,p)<30){d.v-=dt*.7;if(Math.random()<.15)tone(rnd(500,700),.05,'sine',.05);if(d.v<=0){d.v=0;G.asleep=1;good(40,d.x,d.y);stepDone()}}
  if(G.type==='suction'||G.type==='cautery'){for(const o of d)if(o.v>0&&dist(o,p)<o.s+14){o.v-=dt*(G.type==='suction'?.9:1.3);if(Math.random()<.25){tone(G.type==='suction'?rnd(90,150):rnd(1800,2600),.05,'sawtooth',.03);if(G.type==='cautery')G.fx.push({x:o.x,y:o.y,vx:rnd(-15,15),vy:rnd(-110,-60),t:rnd(.3,.6),c:'#dddddd99'})}if(o.v<=0){sfx.pop();good(20,o.x,o.y)}}
   if(d.every(o=>o.v<=0))stepDone()}}
 if(G.over)return;if(G.time<=0||G.hp<=0){G.time=Math.max(0,G.time);finish(false)}}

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
const ITEMS={coin:'מטבע',stone:'אבן מרה',glass:'זכוכית',metal:'רסיס',screw:'בורג',key:'מפתח',tumor:'גידול',appendix:'תוספתן'};
function item(it,x,y){g.save();g.translate(x,y);const k='#3a2226';
 if(it==='coin'){ell(0,0,16,16,'#d8b34a',k,2);ell(0,0,11,11,null,'#8c6a14',2);txt('10',0,1,12,'#8c6a14')}
 else if(it==='stone'){poly([[-13,-6],[-4,-14],[9,-11],[15,0],[8,12],[-7,13],[-15,4]],'#8a8f4a',k,2);ell(-4,-4,4,3,'#c3c785');ell(5,4,3,2,'#5d6130')}
 else if(it==='glass'){poly([[-5,-18],[12,-4],[4,17],[-9,6]],'#bfeaf0cc','#2b6a75',2);stroke([{x:-3,y:-12},{x:2,y:8}],'#fff',2)}
 else if(it==='metal'){poly([[-17,5],[-6,-9],[0,-2],[14,-12],[9,7],[-2,12]],metal(-17,14),'#2b303b',2)}
 else if(it==='screw'){g.rotate(.8);box(-10,-18,20,8,3,metal(-10,10),'#2b303b',1.5);poly([[-5,-10],[5,-10],[3,14],[0,20],[-3,14]],metal(-5,5),'#2b303b',1.5);for(let j=-6;j<14;j+=5)stroke([{x:-5,y:j},{x:5,y:j+3}],'#4d5563',1.5)}
 else if(it==='key'){ell(-12,0,10,10,null,'#2b303b',8);ell(-12,0,10,10,null,'#d8b34a',4.5);box(-3,-3.5,27,7,2,'#d8b34a','#2b303b',1.5);box(13,3,4,8,1,'#d8b34a','#2b303b',1.5);box(20,3,4,6,1,'#d8b34a','#2b303b',1.5)}
 else if(it==='tumor'){for(const[a,b,r]of[[-8,0,12],[7,-6,11],[6,8,12]])ell(a,b,r,r,'#c98a9e',k,2);for(const[a,b]of[[-8,-2],[8,-6],[5,9]])ell(a,b,3,3,'#a8627a')}
 else{stroke([{x:-14,y:-10},{x:-2,y:-6},{x:6,y:4},{x:13,y:13}],k,15);stroke([{x:-14,y:-10},{x:-2,y:-6},{x:6,y:4},{x:13,y:13}],'#e0766a',11);ell(11,11,8,8,'#c2453f')}
 g.restore()}
function patient(){const p=G.p,sk=p.sk,t=G.t,br=Math.sin(t*2)*1.5;
 const done=G.over&&G.hp>0&&G.time>0,asleep=G.asleep&&!done,pain=!asleep&&!done&&(G.hp<35||G.shake>0);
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
 for(const x of[182,218]){if(asleep||done||blink)stroke([{x:x-7,y:136},{x,y:done?131:140},{x:x+7,y:136}],INK,2.5);else{ell(x,136,8,pain?4:6,'#fff',INK,2);ell(x+(G.pt?clamp((G.pt.x-x)/70,-3,3):0),137,3,3,INK)}
   stroke([{x:x-9,y:pain?123:125},{x:x+9,y:pain?(x<200?128:128):125}],p.hair,3)}
 stroke([{x:200,y:142},{x:196,y:154},{x:201,y:156}],'#00000055',2.5);
 if(asleep){box(174,148,52,34,16,'#bfeaf2cc','#2b6a75',2.5);ell(200,165,9,9,'#7fc3d0','#2b6a75',2);stroke([{x:200,y:180},{x:200,y:192},{x:262,y:200},{x:330,y:180}],'#7fc3d0',7)}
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
 if(G.type==='xray'&&!G.intro)xray();else{patient();if(G.type!=='xray')operation()}
 g.restore();
 for(const f of G.fx){g.globalAlpha=clamp(f.t*2,0,1);if(f.s)txt(f.s,f.x,f.y-18,17,'#ffe27a');else ell(f.x,f.y,f.vy<0?6:3.5,f.vy<0?6:3.5,f.c);g.globalAlpha=1}
 /* monitor */
 box(6,6,388,70,14,'#04100cee','#5c6b78',3);txt('✕',24,23,18,'#9fb8c4');txt(G.p.n+' · '+G.p.d,200,23,15,'#ffe27a');
 txt('⏱ '+Math.ceil(G.time),352,23,16,G.time<20?'#ff7a7a':'#fff');txt(G.score+'',66,23,15);
 const col=G.hp<35?'#ff5a5a':'#5dff8a';box(16,46,170,16,8,'#1d3a30');box(16,46,Math.max(0,G.hp*1.7),16,8,col);txt('מצב המטופל',101,54,11,'#04100c');
 txt('♥ '+Math.round(G.hp<=0?0:60+(100-G.hp)*.7),224,54,16,col);
 const a=[];for(let x=0;x<=128;x+=3){const u=(x+t2()*90)%60;a.push({x:256+x,y:55-(u>22&&u<28?14:u>=28&&u<34?-8:0)})}stroke(a,col,2);
 box(ADR.x,ADR.y,ADR.w,ADR.h,10,G.adrCd>0?'#3a4650':'#b0303c','#fff',2);txt(G.adrCd>0?'אדרנלין '+Math.ceil(G.adrCd):'אדרנלין +',ADR.x+46,ADR.y+17,13);
 if(G.warnT>0)txt(G.warn,160,98,19,'#ffb0b0');
 /* instrument tray */
 box(2,550,396,168,16,metal(2,398),'#2b303b',3);box(8,556,384,156,10,'#1d5d52');
 TOOLS.forEach((o,i)=>{const r=toolRect(i),sel=G.tool===o.id;box(r.x,r.y,r.w,r.h,12,sel?'#f4fbff':'#2a7a6b',sel?'#ffe27a':'#59a898',sel?4:2);
   if(save.stars.length<2&&!G.intro&&need()===o.id&&!sel&&Math.sin(G.t*7)>0)box(r.x,r.y,r.w,r.h,12,null,'#ffe27a',4);
   instrument(o.id,r.x+22,r.y+50,1.2,.48);txt(o.n,r.x+45,r.y+63,12,sel?'#10232b':'#fff')});
 /* the instrument in your hand */
 if(G.down&&G.pt&&G.tool&&!G.over&&!G.intro&&G.type!=='xray'&&G.pt.y<550){const v=G.type==='syringe'?G.data.v:1;
   if(G.tool==='forceps'&&G.hold)instrument('forceps',G.pt.x+4,G.pt.y+4,.6,1.15);else instrument(G.tool,G.pt.x,G.pt.y,.6,1.15,v)}
 if(G.msgT>0&&!G.intro){box(122,498,270,46,14,'#04100cee','#59a898',2);wrap(G.msg,257,521,254,13)}
 if(G.intro){g.fillStyle='#000a';g.fillRect(0,0,W,H);box(30,240,340,230,22,'#fff','#2a7a6b',6);txt(G.p.n,200,278,24,'#14584c');txt(G.p.d,200,308,17,'#b0303c');wrap(G.p.t,200,368,300,17,'#10232b');txt('נגע כדי להתחיל',200,442,16,'#b0303c')}}
const t2=()=>G?G.t:0;
function wrap(s,x,y,w,size,c){g.font=`800 ${size}px system-ui,Arial`;const lines=[''];for(const word of s.split(' ')){const l=lines[lines.length-1],n=l?l+' '+word:word;if(g.measureText(n).width>w&&l)lines.push(word);else lines[lines.length-1]=n}
 lines.forEach((l,i)=>txt(l,x,y+(i-(lines.length-1)/2)*size*1.25,size,c))}
let last=0;function loop(ms){const dt=Math.min(.05,(ms-last)/1000||0);last=ms;update(dt);draw();requestAnimationFrame(loop)}
showMenu();requestAnimationFrame(loop);
