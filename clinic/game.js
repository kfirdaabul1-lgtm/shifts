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
const TOOLS=[
 {id:'spray',n:'מתז מנטה',c:'#4fe0b5'},{id:'beam',n:'עט אור',c:'#ff6fae'},{id:'claw',n:'צבתית',c:'#ffd23f'},
 {id:'vac',n:'שואבון',c:'#59b8ff'},{id:'thread',n:'חוט כוכב',c:'#c79bff'},{id:'patch',n:'מדבקה',c:'#ff9a5c'},{id:'calm',n:'טיפת רוגע',c:'#8cf27a'}];
const HINT={spray:'שפשף עם מתז המנטה עד שהאזור מבריק',beam:'עט אור: עקוב אחרי הקו המקווקו מתחילתו',claw:'צבתית: גרור כל חפץ אל המגש',vac:'שואבון: החזק על השלוליות',thread:'חוט כוכב: העבר אצבע מצד לצד של החתך, בכל נקודה',patch:'מדבקה: געה במקום המסומן',zap:'צבתית: תפוס את הגחליליות בנגיעה',melt:'מתז מנטה: החזק על הגחלים עד שיכבו'};

/* ---------- patients ---------- */
const ITEMS={clock:'שעון מעורר',key:'מפתח',sock:'גרב',duck:'ברווז גומי',spoon:'כפית',die:'קובייה',bulb:'נורה',boot:'מגף',coin:'מטבע',fish:'דג',cactus:'קקטוס',egg:'ביצה'};
const P=[
 {n:'בּוּבּוֹ',kind:'blob',col:'#6fd66f',t:'"בלעתי את השעון. עכשיו אני מצלצל."',time:100,steps:[['spray'],['beam','line'],['claw',['clock']],['thread'],['patch']]},
 {n:'גברת נוצה',kind:'owl',col:'#c99a6b',t:'"חיפשתי את המפתחות. מצאתי. בבטן."',time:105,steps:[['spray'],['beam','arc'],['claw',['key','key','coin']],['thread'],['patch']]},
 {n:'זִיזִי החייזר',kind:'alien',col:'#8fd0ff',t:'"אצלנו גרביים זה מעדן. כנראה לא."',time:110,steps:[['spray'],['beam','wave'],['vac',3],['claw',['sock','sock']],['thread'],['patch']]},
 {n:'רוֹקִי הגולם',kind:'rock',col:'#a7a3b8',t:'"צמח לי משהו בפנים. זה דוקר."',time:110,hic:1,steps:[['spray'],['beam','line'],['claw',['cactus','die','spoon']],['thread'],['patch']]},
 {n:'לוּלוּ הדרקונית',kind:'dragon',col:'#ff8a70',t:'"אפצ׳י! סליחה. יש לי צרבת."',time:115,steps:[['spray'],['beam','arc'],['melt',4],['vac',3],['claw',['egg']],['thread'],['patch']]},
 {n:'נורי הרוח',kind:'ghost',col:'#dcd6ff',t:'"בלילה אני לא נכבה. משהו מאיר בי."',time:115,steps:[['spray'],['beam','wave'],['zap',6],['claw',['bulb']],['thread'],['patch']]},
 {n:'טוֹטוֹ התמנון',kind:'octo',col:'#d77bd9',t:'"שמונה ידיים, אפס שליטה במה שאני אוכל."',time:120,hic:1,steps:[['spray'],['beam','arc'],['vac',4],['claw',['boot','spoon','duck','coin']],['thread'],['patch']]},
 {n:'ראש העיר קרפדון',kind:'blob',col:'#b8c94a',t:'"ניתוח דחוף. יש לי נאום בבוקר!"',time:135,hic:1,boss:1,steps:[['spray'],['beam','wave'],['zap',5],['claw',['fish','clock','duck']],['vac',4],['melt',3],['beam','line'],['claw',['key','die']],['thread'],['patch']]}];
let save={stars:[],best:0};try{Object.assign(save,JSON.parse(localStorage.clinic||'{}'))}catch(e){}
const store=()=>{try{localStorage.clinic=JSON.stringify(save)}catch(e){}};

/* ---------- menu ---------- */
let G=null;
function showMenu(extra=''){G=null;menu.style.display='flex';
 const open=save.stars.length;
 menu.innerHTML=`<h1>מרפאת חצות</h1><p>המרפאה היחידה בעיר שמקבלת מפלצות. אתה המתמחה החדש, והרופאה הראשית ישנה.</p>${extra}
 ${P.map((p,i)=>`<button class="lv" data-l="${i}" ${i>open?'disabled':''}><span>${i+1}. ${p.n}</span><span class="st">${save.stars[i]?'★'.repeat(save.stars[i]):i>open?'🔒':'חדש'}</span></button>`).join('')}
 <button class="go" data-l="night" ${open<3?'disabled':''}>משמרת לילה אינסופית${save.best?' · שיא '+save.best:open<3?' (אחרי 3 מטופלים)':''}</button>
 <button data-l="mute">${muted?'🔇 הקול כבוי':'🔊 הקול דולק'}</button>`}
menu.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;audioOn();const l=b.dataset.l;
 if(l==='mute'){muted=!muted;showMenu()}else if(l==='night')night(1,0);else start(+l)};

function night(n,score){const kinds=['blob','owl','alien','rock','dragon','ghost','octo'],k=kinds[Math.random()*7|0],keys=Object.keys(ITEMS),pick=c=>Array.from({length:c},()=>keys[Math.random()*keys.length|0]);
 const mids=[['claw',pick(Math.min(2+(n>>1),5))],['vac',Math.min(2+(n>>1),6)],['zap',Math.min(3+(n>>1),9)],['melt',Math.min(2+(n>>1),6)]].sort(()=>Math.random()-.5).slice(0,Math.min(2+(n>>2),4));
 const base=P.find(p=>p.kind===k);
 start(-1,{n:'מטופל '+n,kind:k,col:base.col,t:'"דוקטור, זה דחוף!"',time:Math.max(70,120-n*4),hic:n>3,steps:[['spray'],['beam',['line','arc','wave'][n%3]],...mids,['thread'],['patch']],night:n,score})}

/* ---------- operation ---------- */
const AREA={x:200,y:365,r:118};
function start(i,custom){const p=custom||P[i];menu.style.display='none';
 G={i,p,step:-1,tool:null,hp:100,time:p.time,score:p.score||0,combo:0,mist:0,calmCd:0,open:0,shake:0,hicT:7,t:0,fx:[],msg:'',msgT:0,over:0,intro:1,closed:0,line:null,stitched:false,patched:false,p0:null,down:false};next()}
function spot(r=80){const a=rnd(0,TAU),d=Math.sqrt(Math.random())*r;return{x:AREA.x+Math.cos(a)*d,y:AREA.y+Math.sin(a)*d*.75}}
function path(kind){const pts=[];for(let k=0;k<=30;k++){const u=k/30,x=110+180*u;let y=365;if(kind==='arc')y=395-Math.sin(u*Math.PI)*60;if(kind==='wave')y=365+Math.sin(u*TAU)*32;pts.push({x,y})}return pts}
function next(){G.step++;if(G.step>=G.p.steps.length)return finish(true);
 const [type,arg]=G.p.steps[G.step];G.type=type;G.data=null;
 if(type==='spray'){const c=[];for(let y=-70;y<=70;y+=28)for(let x=-84;x<=84;x+=28)if((x/100)**2+(y/80)**2<1)c.push({x:AREA.x+x,y:AREA.y+y,v:1});G.data=c}
 if(type==='beam'){G.line=path(arg);G.data={k:0}}
 if(type==='claw'){G.open=1;G.data=arg.map((it,k)=>{const a=k/arg.length*TAU+.6,p={x:AREA.x+(arg.length>1?Math.cos(a)*62:0),y:AREA.y+(arg.length>1?Math.sin(a)*40:0)};return{it,x:p.x,y:p.y,hx:p.x,hy:p.y,done:false,wig:rnd(0,9)}})}
 if(type==='vac'||type==='melt'){G.data=Array.from({length:arg},()=>({...spot(),v:1,s:rnd(20,30)}))}
 if(type==='zap'){G.data=Array.from({length:arg},()=>({...spot(),vx:rnd(-1,1),vy:rnd(-1,1),done:false}))}
 if(type==='thread'){G.data=G.line.filter((_,k)=>k%5===2).map(p=>({...p,done:false}))}
 if(type==='patch'){G.open=0;G.data={x:200,y:G.line[15].y}}
 say(HINT[type],99)}
const need=()=>G.type==='zap'?'claw':G.type==='melt'?'spray':G.type;
function say(m,t=2.5){G.msg=m;G.msgT=t}
function hurt(v,why){G.hp=Math.max(0,G.hp-v);G.combo=0;G.mist++;G.shake=Math.max(G.shake,.25);sfx.bad();if(why){G.warn=why;G.warnT=1.6}navigator.vibrate&&navigator.vibrate(60)}
function good(pts,x,y){G.combo++;const v=pts*Math.min(5,1+(G.combo/4|0));G.score+=v;if(pts>=20){G.fx=G.fx.filter(f=>!f.s);G.fx.push({x,y,t:.8,s:'+'+v})}}
function sparkle(x,y,c){for(let k=0;k<8;k++)G.fx.push({x,y,vx:rnd(-90,90),vy:rnd(-110,40),t:rnd(.4,.8),c})}
function stepDone(){sfx.ok();sparkle(AREA.x,AREA.y,'#ffe27a');next()}
function finish(win){G.over=1;const g0=G;
 if(win){sfx.win();const stars=g0.mist<=1&&g0.time>g0.p.time*.35?3:g0.mist<=5?2:1,total=g0.score+Math.round(g0.time)*5+Math.round(g0.hp)*3;
  if(g0.p.night){const n=g0.p.night;save.best=Math.max(save.best,total);store();setTimeout(()=>{if(G===g0)night(n+1,total)},1300);say('הציל! המטופל הבא בדרך',9);return}
  save.stars[g0.i]=Math.max(save.stars[g0.i]||0,stars);store();
  setTimeout(()=>{if(G===g0)showMenu(`<h1>${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</h1><p>${g0.p.n} יצא על הרגליים · ${total} נקודות</p>${g0.i<P.length-1?`<button class="go" data-l="${g0.i+1}">למטופל הבא</button>`:'<p>סיימת את כל התורנות. הרופאה הראשית התעוררה ונתנה לך מפתח למרפאה!</p>'}`)},900)}
 else{sfx.bad();setTimeout(()=>{if(G===g0)showMenu(`<p>${g0.time<=0?'נגמר הזמן':'הדופק ירד מדי'}. ${g0.p.n} נשלח לישון ומחכה לניסיון נוסף.${g0.p.night?' ניקוד: '+g0.score:''}</p><button class="go" data-l="${g0.p.night?'night':g0.i}">נסה שוב</button>`)},900)}}

/* ---------- input ---------- */
const pos=e=>{const r=cv.getBoundingClientRect(),d=cv.width/r.width;return{x:((e.clientX-r.left)*d-OX)/S,y:((e.clientY-r.top)*d-OY)/S}};
const toolRect=i=>({x:i<4?304-i*96:256-(i-4)*96,y:i<4?560:640,w:90,h:72});
cv.addEventListener('pointerdown',e=>{audioOn();if(!G||G.over)return;e.preventDefault();const p=pos(e);try{cv.setPointerCapture(e.pointerId)}catch(_){}
 if(G.intro){G.intro=0;return}
 if(p.x<52&&p.y<40){showMenu();return}
 for(let i=0;i<TOOLS.length;i++){const r=toolRect(i);if(p.x>r.x&&p.x<r.x+r.w&&p.y>r.y&&p.y<r.y+r.h){const id=TOOLS[i].id;
   if(id==='calm'){if(G.calmCd<=0){G.hp=Math.min(100,G.hp+30);G.calmCd=14;sfx.ok();sparkle(200,110,'#8cf27a')}else say('טיפת הרוגע עוד מתמלאת',1.2)}
   else{G.tool=id;sfx.tick()}return}}
 G.down=true;G.p0=p;G.pt=p;
 if(!G.tool){say('קודם בוחרים כלי למטה',2);return}
 if(G.tool!==need()){if(Math.hypot(p.x-AREA.x,p.y-AREA.y)<130)hurt(6,'לא הכלי הנכון!');return}
 const d=G.data;
 if(G.type==='beam'){if(dist(p,G.line[d.k])<28)d.on=true;else say('מתחילים מהנקודה הזוהרת',1.5)}
 else if(G.type==='claw'){G.hold=d.find(o=>!o.done&&dist(o,p)<34)||null;if(G.hold)sfx.pop()}
 else if(G.type==='zap'){const f=d.find(o=>!o.done&&dist(o,p)<32);if(f){f.done=true;sfx.pop();good(20,f.x,f.y);sparkle(f.x,f.y,'#fff27a');if(d.every(o=>o.done))stepDone()}}
 else if(G.type==='patch'){if(Math.hypot(p.x-d.x,p.y-d.y)<60){G.patched=true;good(50,p.x,p.y);stepDone()}}
});
cv.addEventListener('pointermove',e=>{if(!G||G.over||!G.down)return;const p=pos(e),prev=G.pt;G.pt=p;if(G.tool!==need())return;const d=G.data;
 if(G.type==='beam'&&d.on){const L=G.line;let moved=false;while(d.k<L.length-1&&dist(p,L[d.k+1])<20){d.k++;moved=true}
   if(moved){if(d.k%3===0){sfx.tick();good(3,p.x,p.y)}}else if(dist(p,L[d.k])>42){d.on=false;hurt(8,'סטית מהקו!')}
   if(d.k===L.length-1){d.on=false;stepDone()}}
 else if(G.type==='claw'&&G.hold){G.hold.x=p.x;G.hold.y=p.y}
 else if(G.type==='thread'){const s=d.find(o=>!o.done&&Math.abs(p.x-o.x)<20&&(prev.y-o.y)*(p.y-o.y)<=0&&Math.abs(p.y-o.y)<70&&prev.y!==p.y);
   if(s){s.done=true;sfx.pop();good(15,s.x,s.y);if(d.every(o=>o.done)){G.stitched=true;stepDone()}}}
});
const up=()=>{if(!G||!G.down)return;G.down=false;if(G.over)return;const d=G.data;
 if(G.type==='beam'&&d)d.on=false;
 if(G.type==='claw'&&G.hold){const o=G.hold;G.hold=null;
  if(o.x<120&&o.y>455){o.done=true;sfx.ok();good(30,o.x,o.y);if(d.every(q=>q.done))stepDone()}
  else{if(Math.hypot(o.x-o.hx,o.y-o.hy)>30)hurt(5,'נפל! צריך להביא עד המגש');o.x=o.hx;o.y=o.hy}}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);

/* ---------- update ---------- */
function update(dt){music();if(!G)return;G.fx.forEach(f=>{f.t-=dt;if(f.vx!=null){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=200*dt}else f.y-=30*dt});G.fx=G.fx.filter(f=>f.t>0);
 G.t+=dt;G.shake=Math.max(0,G.shake-dt);G.warnT-=dt;G.msgT-=dt;if(G.over||G.intro)return;
 G.time-=dt;G.calmCd-=dt;G.hp-=dt*(G.open?.75:.3);
 if(G.hp<35&&(G.beepT=(G.beepT||0)-dt)<0){G.beepT=.6;sfx.beep()}
 if(G.p.hic){G.hicT-=dt;if(G.hicT<0){G.hicT=rnd(6,10);G.shake=.6;tone(300,.15,'square',.08,700);G.warn='שיהוק!';G.warnT=1;
   if(G.type==='beam'&&G.data.on){G.data.on=false;say('שיהוק! המשך מהנקודה הזוהרת',2)}}}
 const d=G.data,p=G.pt;
 if(G.type==='zap')for(const f of d){if(f.done)continue;f.vx+=rnd(-6,6)*dt;f.vy+=rnd(-6,6)*dt;const s=Math.hypot(f.vx,f.vy)||1,v=45+(G.p.night||0)*3;f.x+=f.vx/s*v*dt;f.y+=f.vy/s*v*dt;if(Math.abs(f.x-AREA.x)>100)f.vx=-Math.sign(f.x-AREA.x)*Math.abs(f.vx);if(Math.abs(f.y-AREA.y)>75)f.vy=-Math.sign(f.y-AREA.y)*Math.abs(f.vy)}
 if(G.down&&G.tool===need()&&p){
  if(G.type==='spray'){let hit=false;for(const c of d)if(c.v>0&&dist(c,p)<30){c.v-=dt*5;hit=true;if(c.v<=0)good(1,c.x,c.y)}if(hit&&Math.random()<.3){sfx.spray();sparkle(p.x,p.y,'#bfffee')}
   if(d.filter(c=>c.v>0).length<=1){d.forEach(c=>c.v=0);stepDone()}}
  if(G.type==='vac'||G.type==='melt'){for(const o of d)if(o.v>0&&dist(o,p)<o.s+14){o.v-=dt*.9;if(Math.random()<.25){tone(G.type==='vac'?rnd(100,160):rnd(1500,2500),.05,'sawtooth',.03);sparkle(o.x,o.y,G.type==='vac'?'#9be36a':'#ddd')}if(o.v<=0){sfx.pop();good(20,o.x,o.y)}}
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
function patient(){const{kind,col}=G.p,t=G.t,b=Math.sin(t*2.4)*3,dk='#2a2350';
 if(kind==='owl'){poly([[95,190],[125,110],[170,165]],col,dk,5);poly([[305,190],[275,110],[230,165]],col,dk,5);body(70,370,42,110,col);body(330,370,42,110,col)}
 if(kind==='alien')for(const s of[-1,1]){stroke([{x:200+s*50,y:160},{x:200+s*95,y:105+b}],dk,10);stroke([{x:200+s*50,y:160},{x:200+s*95,y:105+b}],col,5);body(200+s*95,105+b,15,15,'#ffe27a')}
 if(kind==='dragon'){for(const s of[-1,1])poly([[200+s*120,260],[200+s*195,190+b*3],[200+s*180,300],[200+s*195,360],[200+s*140,350]],'#c94f6a',dk,4);for(const s of[-1,1])poly([[200+s*35,140],[200+s*75,90],[200+s*75,160]],'#ffe9c2',dk,4)}
 if(kind==='octo')for(let k=0;k<8;k++){const a=[{x:80+k*34,y:430}];for(let j=1;j<6;j++)a.push({x:80+k*34+(k-3.5)*j*7+Math.sin(t*2+k+j)*6,y:430+j*17});stroke(a,dk,26);stroke(a,col,18)}
 if(kind==='rock'){poly([[90,190],[150,120],[270,125],[325,210],[345,400],[290,495],[110,500],[55,390]],col,dk,6);poly([[90,190],[150,120],[180,200],[55,390]],'#ffffff30');poly([[325,210],[345,400],[290,495],[260,300]],'#00000025');for(const s of[[110,230,140,250],[300,440,270,470],[260,150,240,185]])stroke([{x:s[0],y:s[1]},{x:s[2],y:s[3]}],'#5d596e',4)}
 else if(kind==='ghost'){g.beginPath();g.moveTo(75,330);g.bezierCurveTo(70,60,330,60,325,330);g.lineTo(335,500);for(let k=1;k<=6;k++)g.quadraticCurveTo(335-k*45+22,455+(k%2)*60+b,335-k*45,500);g.closePath();g.fillStyle=col;g.fill();g.strokeStyle=dk;g.lineWidth=5;g.stroke();ell(200,320,120,170,shade(200,320,170,col))}
 else{body(200,330+b*.3,135,185,col)}
 if(kind==='dragon')for(let k=0;k<3;k++)ell(200,440+k*22,70-k*14,9,'#ffd9a8');
 // face
 const pain=G.hp<35||G.shake>0,done=G.over&&G.hp>0&&G.time>0,blink=(t%3.7)<.13;
 const eyes=kind==='alien'?[[150,205],[200,190],[250,205]]:[[160,200],[240,200]];
 for(const[x,y]of eyes){const r=kind==='owl'?30:kind==='alien'?19:22;
  if(done||blink){stroke([{x:x-14,y:y+(done?5:0)},{x,y:y-(done?7:0)},{x:x+14,y:y+(done?5:0)}],dk,5);continue}
  ell(x,y,r,r,'#fff',dk,4);const lx=G.pt?clamp((G.pt.x-x)/30,-7,7):0;ell(x+lx,y+4,r*.45,r*.45,dk);ell(x+lx+3,y,r*.14,r*.14,'#fff')}
 if(kind==='owl')poly([[186,225],[214,225],[200,252]],'#ffb830',dk,3);
 else if(done){g.beginPath();g.arc(200,230,26,0,Math.PI);g.fillStyle='#7a2448';g.fill();g.strokeStyle=dk;g.lineWidth=4;g.stroke()}
 else if(pain)ell(200,245,16,19,'#7a2448',dk,4);
 else stroke([{x:178,y:240},{x:192,y:248},{x:208,y:238},{x:222,y:244}],dk,5);
 if(G.p.boss){box(150,85,100,56,6,'#2b2b3d',dk);box(132,133,136,13,6,'#2b2b3d');box(150,122,100,10,0,'#e0562a')}}
function item(it,x,y){g.save();g.translate(x,y);const k='#2a2350';ell(3,20,22,6,'#0004');
 if(it==='clock'){ell(-13,-18,8,8,'#ffd23f',k);ell(13,-18,8,8,'#ffd23f',k);ell(0,0,21,21,'#ff5a5a',k);ell(0,0,15,15,'#fff');stroke([{x:0,y:-10},{x:0,y:0},{x:8,y:3}],k,3)}
 else if(it==='key'){ell(-12,0,11,11,null,k,9);ell(-12,0,11,11,null,'#ffd23f',5);box(-2,-4,28,8,2,'#ffd23f',k,2);box(14,3,5,9,1,'#ffd23f',k,2);box(22,3,5,7,1,'#ffd23f',k,2)}
 else if(it==='sock'){poly([[-12,-22],[8,-22],[8,4],[22,14],[14,24],[-12,10]],'#5ab0ff',k);box(-12,-22,20,8,2,'#fff',k,2);box(-11,-6,18,5,0,'#fff')}
 else if(it==='duck'){ell(0,6,21,14,'#ffe14a',k);ell(-10,-10,12,12,'#ffe14a',k);poly([[-20,-12],[-32,-7],[-20,-4]],'#ff8a30',k,2);ell(-13,-13,2.5,2.5,k)}
 else if(it==='spoon'){g.rotate(-.7);box(-4,-4,8,32,4,'#d8dde8',k,2);ell(0,-14,12,15,'#eef2fa',k)}
 else if(it==='die'){box(-18,-18,36,36,8,'#fff',k);for(const[a,b]of[[-8,-8],[0,0],[8,8],[8,-8],[-8,8]])ell(a,b,3.5,3.5,k)}
 else if(it==='bulb'){ell(0,-6,18,18,'#fff59a',k);box(-9,9,18,15,3,'#9aa0b5',k,2);stroke([{x:-6,y:0},{x:-2,y:-9},{x:2,y:0},{x:6,y:-9}],'#e08a00',2.5)}
 else if(it==='boot'){poly([[-14,-24],[6,-24],[7,4],[24,8],[24,20],[-14,20]],'#a0623a',k);box(-15,18,40,7,2,'#4a2c1a')}
 else if(it==='coin'){ell(0,0,18,18,'#ffd23f',k);ell(0,0,11,11,null,'#c8920a',3)}
 else if(it==='fish'){poly([[10,0],[27,-13],[27,13]],'#ff8a30',k);ell(-3,0,20,13,'#ff8a30',k);ell(-13,-3,3,3,k)}
 else if(it==='cactus'){box(-8,-24,16,40,8,'#3fae5a',k);box(-22,-10,16,9,4,'#3fae5a',k,2);box(6,-16,16,9,4,'#3fae5a',k,2);box(-13,12,26,13,3,'#c96a3a',k)}
 else{ell(0,0,18,24,'#fdf3df',k);ell(-5,-6,3,4,'#d9b98a');ell(6,7,4,5,'#d9b98a')}
 g.restore()}
function icon(id,x,y,c){const k='#2a2350';g.save();g.translate(x,y);
 if(id==='spray'){box(-9,-4,18,24,5,c,k,2);box(-5,-14,10,10,2,'#fff',k,2);box(-13,-17,14,6,2,c,k,2);ell(-18,-17,2,2,'#fff');ell(-21,-11,2,2,'#fff')}
 else if(id==='beam'){g.rotate(.7);box(-6,-18,12,30,5,'#fff',k,2);poly([[-6,12],[6,12],[0,21]],c,k,2);box(-6,-6,12,7,0,c)}
 else if(id==='claw'){stroke([{x:-9,y:-18},{x:-11,y:6},{x:-2,y:19}],c,6);stroke([{x:9,y:-18},{x:11,y:6},{x:2,y:19}],c,6);ell(0,-18,9,4,c)}
 else if(id==='vac'){box(-15,-4,24,22,9,c,k,2);stroke([{x:6,y:2},{x:16,y:-10},{x:6,y:-18}],'#fff',7);ell(-4,7,5,5,'#fff')}
 else if(id==='thread'){box(-12,-12,24,26,4,c,k,2);box(-16,-17,32,6,3,'#fff');box(-16,13,32,6,3,'#fff');for(let j=-6;j<10;j+=5)stroke([{x:-10,y:j},{x:10,y:j+3}],'#7a4fd0',2)}
 else if(id==='patch'){g.rotate(-.6);box(-21,-9,42,18,9,c,k,2);box(-8,-9,16,18,0,'#ffe0c4');for(const a of[-3,3])for(const b of[-3,3])ell(a,b,1.3,1.3,k)}
 else{g.beginPath();g.moveTo(0,-20);g.bezierCurveTo(20,4,14,19,0,19);g.bezierCurveTo(-14,19,-20,4,0,-20);g.fillStyle=c;g.fill();g.strokeStyle=k;g.lineWidth=2;g.stroke();ell(-5,6,3,5,'#fff')}
 g.restore()}
function operation(){const d=G.data,L=G.line,t=G.t;
 g.save();g.setLineDash([3,9]);ell(AREA.x,AREA.y,112,94,'#ffffff18','#ffffff80',3);g.restore();
 if(G.open){g.save();ell(AREA.x,AREA.y,112,88,'#8e3a6b','#2a2350',6);const gr=g.createRadialGradient(200,365,10,200,365,112);gr.addColorStop(0,'#ff9fc0');gr.addColorStop(1,'#a8457c');ell(AREA.x,AREA.y,100,77,gr);for(let k=0;k<6;k++)ell(200+Math.cos(k*1.7)*55,365+Math.sin(k*2.3)*38,18,11,'#ffffff1c');g.restore()}
 if(G.type==='spray')for(const c of d)if(c.v>0){g.globalAlpha=clamp(c.v,0,1)*.75;ell(c.x,c.y,17,14,'#6b5436');g.globalAlpha=1}
 if(L&&!G.open){const k=G.type==='beam'?d.k:L.length-1;
   if(G.type==='beam'){g.setLineDash([8,8]);stroke(L,'#fff',4);g.setLineDash([])}
   if(!G.patched){if(k>0){stroke(L.slice(0,k+1),'#5c1c3c',10);stroke(L.slice(0,k+1),'#ff6fae',4)}}
   if(G.type==='beam'){const p=L[k];ell(p.x,p.y,13+Math.sin(t*8)*3,13+Math.sin(t*8)*3,'#ffe27a','#fff',3)}}
 if(G.type==='thread')for(const s of d){if(s.done){stroke([{x:s.x-10,y:s.y-13},{x:s.x+10,y:s.y+13}],'#ffe27a',4);stroke([{x:s.x+10,y:s.y-13},{x:s.x-10,y:s.y+13}],'#ffe27a',4)}else{ell(s.x,s.y-24,6,6,'#c79bff','#fff',2);ell(s.x,s.y+24,6,6,'#c79bff','#fff',2);stroke([{x:s.x,y:s.y-16},{x:s.x,y:s.y+16}],'#ffffff70',2)}}
 if(G.patched&&L){const y=L[15].y;g.save();g.translate(200,y);g.rotate(-.12);box(-105,-30,210,60,28,'#ffb27a','#2a2350',4);box(-45,-30,90,60,0,'#ffe0c4');for(let a=-30;a<=30;a+=20)for(let b=-14;b<=14;b+=14)ell(a,b,3,3,'#c9855c');g.restore()}
 if(G.type==='patch'&&!G.patched){g.setLineDash([9,7]);box(d.x-80,d.y-32,160,64,28,'#ff9a5c33','#ffe27a',4);g.setLineDash([])}
 if(G.type==='vac')for(const o of d)if(o.v>0){const r=o.s*(.35+o.v*.65);ell(o.x,o.y,r,r*.75,'#8fdc4f','#3d7a1f',3);ell(o.x-r*.3,o.y-r*.25,r*.2,r*.13,'#fff9')}
 if(G.type==='melt')for(const o of d)if(o.v>0){const r=o.s*(.35+o.v*.65);ell(o.x,o.y+4,r,r*.55,'#4a2630');for(let j=-1;j<=1;j++){const h=r*(1.1+Math.sin(t*11+j*2+o.x)*.3);poly([[o.x+j*r*.5-r*.35,o.y+4],[o.x+j*r*.5,o.y-h],[o.x+j*r*.5+r*.35,o.y+4]],j?'#ff7a2a':'#ffd23f')}}
 if(G.type==='zap')for(const f of d)if(!f.done){ell(f.x,f.y,20+Math.sin(t*9+f.vx)*4,20,'#fff27a40');ell(f.x-7,f.y-7,8,5,'#ffffffaa');ell(f.x+7,f.y-7,8,5,'#ffffffaa');ell(f.x,f.y,8,10,'#ffe14a','#2a2350',2)}
 if(G.type==='claw'){box(14,462,100,76,14,'#cfd6e8','#2a2350',4);txt('מגש',64,525,13,'#4a4f70');d.filter(o=>o.done).forEach((o,k)=>item(o.it,36+k%3*28,482+(k/3|0)*22));
   for(const o of d)if(!o.done)item(o.it,o.x+(o===G.hold?0:Math.sin(t*6+o.wig)*1.5),o.y)}}
function draw(){g.setTransform(1,0,0,1,0,0);g.fillStyle='#151233';g.fillRect(0,0,cv.width,cv.height);if(!G)return;g.setTransform(S,0,0,S,OX,OY);
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#2b2463');bg.addColorStop(1,'#151233');g.fillStyle=bg;g.fillRect(0,0,W,H);
 ell(345,120,24,24,'#fff3b0');ell(355,113,21,21,'#2e2768');for(let k=0;k<18;k++)ell(k*97%390+5,k*53%130+75,1.6,1.6,'#fff8');
 box(20,430,360,110,26,'#59c6c0','#2a2350',5);box(36,440,328,26,13,'#bff0ea');
 g.save();if(G.shake>0)g.translate(rnd(-5,5),rnd(-5,5));patient();operation();g.restore();
 for(const f of G.fx){g.globalAlpha=clamp(f.t*2,0,1);if(f.s)txt(f.s,f.x,f.y-18,17,'#ffe27a');else ell(f.x,f.y,3.5,3.5,f.c);g.globalAlpha=1}
 // header
 box(6,6,388,66,16,'#0d0b26dd');txt('✕',24,23,18,'#aaa4d8');txt(G.p.n,200,22,17,'#ffe27a');
 txt('⏱ '+Math.ceil(G.time),350,22,17,G.time<20?'#ff7a7a':'#fff');txt(G.score+'',66,22,16);
 box(16,44,230,18,9,'#3a3466');box(16,44,Math.max(0,G.hp*2.3),18,9,G.hp<35?'#ff5a5a':'#8cf27a');txt('דופק',131,53,12,'#151233');
 const a=[];for(let x=0;x<=130;x+=3){const u=(x+t2()*90)%65;a.push({x:256+x,y:53-(u>24&&u<30?10*Math.min(1,G.hp/50):u>=30&&u<36?-7:0)})}stroke(a,G.hp<35?'#ff5a5a':'#8cf27a',2);
 if(G.warnT>0)txt(G.warn,200,98,22,'#ff8f8f');
 // tools
 box(4,550,392,168,20,'#0d0b26');
 TOOLS.forEach((o,i)=>{const r=toolRect(i),sel=G.tool===o.id;box(r.x,r.y,r.w,r.h,14,sel?'#5b46c4':'#262055',sel?'#ffe27a':'#4a4190',sel?4:2);
   if(save.stars.length<2&&!G.intro&&need()===o.id&&!sel&&Math.sin(G.t*7)>0)box(r.x,r.y,r.w,r.h,14,null,'#8cf27a',4);
   icon(o.id,r.x+45,r.y+29,o.c);txt(o.n,r.x+45,r.y+61,12);
   if(o.id==='calm'&&G.calmCd>0){g.globalAlpha=.7;box(r.x,r.y,r.w,r.h*Math.min(1,G.calmCd/14),14,'#000');g.globalAlpha=1;txt(Math.ceil(G.calmCd),r.x+45,r.y+30,20)}});
 if(G.msgT>0&&!G.intro){box(122,498,270,46,14,'#0d0b26ee','#7b5cff',2);wrap(G.msg,257,521,254,13)}
 if(G.intro){g.fillStyle='#000a';g.fillRect(0,0,W,H);box(30,250,340,210,22,'#fff','#7b5cff',6);txt(G.p.n,200,290,24,'#5235c9');wrap(G.p.t,200,350,300,17,'#2a2350');txt('נגע כדי להתחיל ניתוח',200,425,16,'#e0562a')}}
const t2=()=>G?G.t:0;
function wrap(s,x,y,w,size,c){g.font=`800 ${size}px system-ui,Arial`;const lines=[''];for(const word of s.split(' ')){const l=lines[lines.length-1],n=l?l+' '+word:word;if(g.measureText(n).width>w&&l)lines.push(word);else lines[lines.length-1]=n}
 lines.forEach((l,i)=>txt(l,x,y+(i-(lines.length-1)/2)*size*1.25,size,c))}
let last=0;function loop(ms){const dt=Math.min(.05,(ms-last)/1000||0);last=ms;update(dt);draw();requestAnimationFrame(loop)}
showMenu();requestAnimationFrame(loop);
