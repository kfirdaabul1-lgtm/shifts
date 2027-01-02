'use strict';
/* ground vehicles (fire truck, bulldozer), switching between vehicles, and rescuing residents */
const CLEAR=6,isGround=k=>k==='truck'||k==='dozer';
const VEH={plane:['✈️','מטוס'],heli:['🚁','מסוק'],truck:['🚒','כבאית'],dozer:['🚜','דחפור']};
document.head.insertAdjacentHTML('beforeend',`<style>#veh{position:absolute;left:8px;top:calc(170px + env(safe-area-inset-top));display:flex;gap:5px;direction:ltr}
#veh button{width:44px;height:42px;padding:0;font-size:21px;background:rgba(15,18,24,.75)}#veh button.on{background:#6a4a14;outline:2px solid #ffb02e}
#arrow{top:31%}@media (orientation:landscape){#arrow{top:14px}}#sosBar{position:absolute;left:50%;top:44%;transform:translateX(-50%);background:rgba(0,0,0,.7);border-radius:10px;padding:8px 14px;font-weight:800;white-space:nowrap}
.pick button{padding:11px 4px;font-size:14px}</style>`);
$('hud').insertAdjacentHTML('beforeend','<div id="veh">'+Object.keys(VEH).map(k=>`<button data-v="${k}" aria-label="${VEH[k][1]}">${VEH[k][0]}</button>`).join('')+'</div><div id="sosBar" class="hide"></div>');
const SOSTEX=()=>canvas(128,128,q=>{q.fillStyle='#e8232a';q.beginPath();q.arc(64,64,58,0,7);q.fill();q.lineWidth=8;q.strokeStyle='#fff';q.stroke();q.fillStyle='#fff';q.font='bold 48px Arial';q.textAlign='center';q.textBaseline='middle';q.fillText('SOS',64,67)});
function freeSpot(cx,cy,min){for(let r=min;r<20;r++)for(let a=0;a<24;a++){const x=Math.round(cx+Math.cos(a/3.8+min)*r),y=Math.round(cy+Math.sin(a/3.8+min)*r),i=I(x,y);if(inb(x,y)&&G.t[i]===GRASS&&G.fire[i]<=0&&!G.burnt[i])return{x:W(x),z:W(y)}}return{x:W(AIR.x+10),z:W(AIR.y-2)}}
function buttons(){
 const p=G.p,k=p.k,gr=isGround(k);$('bUp').parentElement.style.visibility=gr?'hidden':'';
 $('drop').innerHTML=k==='truck'?'💦<br>התז מים':k==='dozer'?(p.blade?'🚜<br>להב למטה':'🚜<br>להב למעלה'):p.to?'🛫<br>המראה':'💧<br>הטל מים';
 $('drop').style.filter=k==='dozer'?(p.blade?'hue-rotate(190deg)':'grayscale(.7)'):'';
 if(k==='heli'){$('bUp').textContent='▲';$('bDn').textContent='▼'}else{$('bUp').textContent='מהר';$('bDn').textContent='לאט'}
 for(const b of $('veh').children)b.classList.toggle('on',b.dataset.v===k);
}
const HINT={plane:'מטוס: הרבה מים בבת אחת. לחצו "המראה".',heli:'מסוק: מדויק, ויכול לחלץ תושבים כשמרחפים נמוך.',truck:'כבאית: ג׳ויסטיק לנהיגה, החזיקו "התז מים". ממלאים ליד אגם, בבסיס או בברז כיבוי.',dozer:'דחפור: נסעו לפני האש עם להב למטה כדי לחפור קו שהאש לא עוברת.'};
function park(){ /* an aircraft left behind returns to base, keeping what is in its tanks */
 const p=G.p;if(isGround(p.k)){p.v=0;return}const keep={water:p.water,fuel:p.fuel,hp:p.hp};spawn();Object.assign(p,keep)}
function switchTo(k){
 if(!G||G.over||G.p.k===k)return;park();G.p=G.units[k];const p=G.p;ctl.x=ctl.y=ctl.up=ctl.dn=ctl.drop=0;$('drop').classList.remove('on');ring.visible=false;p.hold=false;buttons();tip(HINT[k],6);
 const q=p.m.position;cam.position.set(q.x-Math.cos(p.h)*14,q.y+8,q.z+Math.sin(p.h)*14);
}
const start0=start;
start=function(li){
 const sel=save.k||'plane';save.k=sel==='heli'?'heli':'plane';start0(li);
 const first=G.p,other=first.k==='plane'?'heli':'plane';G.units={[first.k]:first};
 const add=(k,m,s)=>{m.scale.setScalar(s);m.traverse(o=>{if(o.isMesh)o.castShadow=true});m.rotation.order='YZX';scene.add(m);return G.units[k]={k,m}};
 const air=add(other,other==='heli'?mHeli():HERC?mHerc():mPlane(),other==='heli'||!HERC?1.7:1);if(air.m.userData.gear)air.m.userData.gearY=air.m.userData.gear.position.y;G.p=air;spawn();
 [['truck',mTruck(),2.1,3],['dozer',mDozer(),2.1,6]].forEach(([k,m,s,d])=>{const u=add(k,m,s),at=freeSpot(G.town[0],G.town[1],d);m.position.set(at.x,0,at.z);Object.assign(u,{h:Math.atan2(48-G.town[1],48-G.town[0])*-1,v:0,water:100,fuel:100,hp:100,blade:k==='dozer',home:at,to:''})});
 save.k=sel;store();G.p=G.units[sel];G.sos=[];G.sosT=14;G.saved=0;G.miss=0;buttons();tip(HINT[sel],8);
 const q=G.p.m.position;if(isGround(sel))cam.position.set(q.x-14,8,q.z);else if(G.p!==first)spawn();
};
/* ---------- detailed ground vehicles (front = +x) ---------- */
function wheel(g,x,z,r,w){const t=cyl(g,r,r,w,0x141414,x,r,z,18);t.rotation.x=Math.PI/2;const h=cyl(g,r*.5,r*.5,w+.03,0xb9bec4,x,r,z,10);h.rotation.x=Math.PI/2}
mTruck=function(){const g=new T.Group(),RED=0xd0201a,G1=0xb9bec4,GL=0x1c2a38;
 box(g,2.35,.18,.8,0x222222,0,.38);                                    /* chassis */
 box(g,.68,.62,.94,RED,.82,.8);box(g,.6,.2,.9,RED,.78,1.2);            /* cab */
 box(g,.04,.3,.8,GL,1.17,1.0);for(const z of[.48,-.48]){box(g,.42,.28,.02,GL,.82,1.0,z);box(g,.06,.12,.1,0x222222,1.14,.98,z*1.16)}
 box(g,.12,.2,.98,0xd7dadd,1.2,.52);for(const z of[.3,-.3])box(g,.02,.1,.14,0xfff3b0,1.27,.56,z);
 box(g,1.45,.58,.94,RED,-.35,.78);box(g,1.47,.08,.96,0xf4f4f4,-.35,.66);
 for(const x of[-.8,-.35,.1])for(const z of[.48,-.48]){box(g,.36,.34,.02,G1,x,.9,z);box(g,.2,.03,.03,0x333333,x,.78,z*1.02)}
 for(const z of[.22,-.22])box(g,1.5,.05,.05,G1,-.3,1.26,z);for(let x=-1;x<=.4;x+=.16)box(g,.04,.04,.48,G1,x,1.26);  /* ladder */
 box(g,.22,.14,.22,0x333333,.25,1.14);const n=cyl(g,.06,.09,.5,G1,.45,1.34,0);n.rotation.z=-Math.PI/2.4;           /* water cannon */
 for(const x of[.82,-.4,-.9])for(const z of[.46,-.46])wheel(g,x,z,.27,.2);
 g.userData.blink=[light(g,0x2b7bff,.75,1.36,.28),light(g,0xff3322,.75,1.36,-.28)];return g};
mDozer=function(){const g=new T.Group(),Y=0xf2b213,D=0x232323,S=0x9a9ea4;
 for(const z of[.5,-.5]){box(g,1.55,.34,.3,D,0,.23,z);for(const x of[-.78,.78]){const w=cyl(g,.2,.2,.3,D,x,.23,z,14);w.rotation.x=Math.PI/2}
  for(let x=-.6;x<=.6;x+=.3){const w=cyl(g,.11,.11,.32,0x55595e,x,.2,z,10);w.rotation.x=Math.PI/2}for(let x=-.75;x<=.76;x+=.15)box(g,.06,.04,.32,0x3a3a3a,x,.43,z)}
 box(g,1.15,.34,.66,Y,0,.55);box(g,.5,.28,.56,Y,.34,.84);for(let x=.2;x<=.55;x+=.1)box(g,.03,.22,.58,D,x,.84);
 for(const x of[-.5,-.05])for(const z of[.28,-.28])box(g,.05,.6,.05,D,x,1.15,z);box(g,.6,.08,.7,Y,-.28,1.48);box(g,.4,.46,.52,0x2c4558,-.28,1.1);
 cyl(g,.06,.06,.55,0x333333,.3,1.2,.2,10);
 for(const z of[.4,-.4]){const a=box(g,.6,.07,.07,D,.78,.42,z);a.rotation.z=-.15}
 box(g,.1,.58,1.6,S,1.12,.4);box(g,.06,.1,1.62,0x5d6166,1.17,.14);for(const z of[.8,-.8]){const s=box(g,.28,.56,.07,S,1.22,.4,z);s.rotation.y=z>0?.35:-.35}
 g.userData.blink=[light(g,0xffa600,-.28,1.58,0)];return g};
/* ---------- driving ---------- */
const STONE=new T.Matrix4().makeScale(0,0,0);
function clearCell(i){
 const t=G.t[i];if((t!==GRASS&&t!==FOREST)||G.fire[i]>0)return;G.t[i]=CLEAR;(G.trees.at[i]||[]).forEach(([im,n])=>{im.setMatrixAt(n,STONE);im.instanceMatrix.needsUpdate=true});paint(i);G.cut=(G.cut||0)+1;
}
function drive(dt){
 const p=G.p,q=p.m.position,dz=p.k==='dozer';
 const sx=cl(ctl.x+(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),-1,1),sy=cl(ctl.y+(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0),-1,1);
 const a=C(q.x),b=C(q.z),here=inb(a,b)?G.t[I(a,b)]:GRASS;
 const max=(dz?7.5:13)*(here===FOREST&&!(dz&&p.blade)?.45:here===PAVE||here===CLEAR?1.25:1);
 const want=sy>0?sy*max:sy*max*.5;p.v+=(want-p.v)*Math.min(1,dt*2.5);
 p.h-=sx*dt*(dz?1.6:1.9)*(p.v<-1?-1:1)*Math.min(1,.35+Math.abs(p.v)/6);
 const nx=q.x+Math.cos(p.h)*p.v*dt,nz=q.z-Math.sin(p.h)*p.v*dt,na=C(nx),nb=C(nz),nt=inb(na,nb)?G.t[I(na,nb)]:WATER;
 if(nt===WATER||nt===BIG||(G.city&&nt===HOUSE&&!G.burnt[I(na,nb)])||(!dz&&blocked(nx,nz))||(nt===HOUSE&&Math.hypot(nx-W(na),nz-W(nb))<1.9&&!G.burnt[I(na,nb)]))p.v*=-.25;else{q.x=nx;q.z=nz}
 p.m.rotation.set(0,p.h,0);q.y=Math.abs(p.v)>1?Math.sin(G.time*22)*.03:0;
 if(dz){if(p.blade&&Math.abs(p.v)>.8){const fx_=Math.cos(p.h),fz=-Math.sin(p.h);for(const s of[-3,0,3]){const x=C(q.x+fx_*2-fz*s),y=C(q.z+fz*2+fx_*s);if(inb(x,y))clearCell(I(x,y))}
    if(Math.random()<dt*14)part(q.x+fx_*2.5,.5,q.z+fz*2.5,(Math.random()-.5)*4,3,(Math.random()-.5)*4,.6,1.6,1)}}
 else{
  const wet=canFill(q);
  p.filling=wet&&p.water<100&&(p.water<=0||!ctl.drop&&!keys[' ']);if(p.filling){p.water=Math.min(100,p.water+30*dt);if(p.water>=100){tip('המיכל מלא',2);beep(700,.25)}}
  if((ctl.drop||keys[' '])&&p.water>0){
   p.water=Math.max(0,p.water-7*G.D.drain*dt);
   /* the nozzle turns by itself to a fire in front */
   let tx=q.x+Math.cos(p.h)*11,tz=q.z-Math.sin(p.h)*11,best=22;
   for(let y=b-6;y<=b+6;y++)for(let x=a-6;x<=a+6;x++)if(inb(x,y)&&G.fire[I(x,y)]>0){const dx=W(x)-q.x,dzz=W(y)-q.z,d=Math.hypot(dx,dzz);let g=Math.atan2(-dzz,dx)-p.h;g=Math.atan2(Math.sin(g),Math.cos(g));if(d<best&&(Math.abs(g)<1.25||d<7)){best=d;tx=W(x);tz=W(y)}}
   const mg=G.mega&&G.mega.find(m=>m.stage===2);if(mg){const d=Math.hypot(mg.x-q.x,mg.z-q.z);let g=Math.atan2(-(mg.z-q.z),mg.x-q.x)-p.h;g=Math.atan2(Math.sin(g),Math.cos(g));if(d<24&&(Math.abs(g)<1.25||d<11)){tx=mg.x;tz=mg.z}}
   const T_=.55;for(let n=0;n<2;n++)part(q.x,3,q.z,(tx-q.x)/T_+(Math.random()-.5)*4,(-3+11*T_*T_)/T_+(Math.random()-.5)*2,(tz-q.z)/T_+(Math.random()-.5)*4,T_,1.4);
   p.acc=(p.acc||0)+dt;if(p.acc>.15){drops.push({t:T_,x:tx,z:tz,r:1,a:p.acc*3.8});p.acc=0}
   if(p.water<=0)tip('נגמרו המים. נסעו לאגם או לבסיס 🔵',4)}
 }
 if(inb(a,b)&&G.fire[I(a,b)]>0)hurt((dz?9:13)*dt,'אתם בתוך האש! צאו משם',true);
 if(p.hp<=0){banner('הרכב נפגע','חוזר לבסיס');q.set(p.home.x,0,p.home.z);p.v=0;p.water=100;p.hp=100;switchTo('plane')}else p.hp=Math.min(100,p.hp+2.5*dt);
}
const fly0=fly;fly=function(dt){if(isGround(G.p.k)){ring.visible=false;drive(dt)}else fly0(dt)};
const camera0=camera;
camera=function(dt){
 const p=G.p;if(!isGround(p.k))return camera0(dt);
 const q=p.m.position,fx_=Math.cos(p.h),fz=-Math.sin(p.h),k=Math.min(1,dt*4),back=G.city?7:12,high=G.city?27:17,e=G.env;
 cam.position.x+=(q.x-fx_*back-cam.position.x)*k;cam.position.z+=(q.z-fz*back-cam.position.z)*k;cam.position.y+=(high-cam.position.y)*k;cam.lookAt(q.x+fx_*5,1,q.z+fz*5);
 const f=cam.aspect<1?74:58;if(Math.abs(cam.fov-f)>.2){cam.fov+=(f-cam.fov)*k;cam.updateProjectionMatrix()}
 e.sky.position.copy(cam.position);e.sun.target.position.copy(q);e.sun.position.copy(q).addScaledVector(SUN,120);
};
/* ---------- residents to rescue ---------- */
let sosTex;
function sosAdd(){
 const list=[];for(let i=0;i<N*N;i++)if(G.t[i]===HOUSE&&!G.burnt[i]&&G.fire[i]<=0&&!G.sos.some(s=>s.i===i)){const f=nearest(W(i%N),W(i/N|0),j=>G.fire[j]>0);if(f&&f.d>10)list.push([f.d,i])}
 if(!list.length)return false;list.sort((a,b)=>a[0]-b[0]);const i=list[Math.random()*Math.min(5,list.length)|0][1],s=new T.Sprite(new T.SpriteMaterial({map:sosTex||(sosTex=SOSTEX()),depthTest:false}));s.position.set(W(i%N),7,W(i/N|0));s.scale.setScalar(3.4);s.renderOrder=6;scene.add(s);G.sos.push({i,s,k:0});banner('קריאת חילוץ','תושבים לכודים!');tip('הגיעו עם 🚒 או 🚁 ועצרו ליד הבית עם הסימן SOS',6);beep(990,.5);return true;
}
function sosStep(dt){
 if((G.sosT-=dt)<=0)G.sosT=G.sos.length<2&&sosAdd()?(G.D.every):6;
 const p=G.p,q=p.m.position;let shown=false;
 G.sos=G.sos.filter(o=>{
  const x=W(o.i%N),z=W(o.i/N|0);o.s.position.y=(G.hh?G.hh[o.i]||0:0)+7+Math.sin(G.time*4)*.6;
  if(G.burnt[o.i]){scene.remove(o.s);G.miss++;banner('אוי לא','לא הספקנו לחלץ');return false}
  const d=Math.hypot(q.x-x,q.z-z),ok=p.k==='truck'?d<9&&Math.abs(p.v)<2.5:p.k==='heli'?d<8&&q.y<(G.hh?G.hh[o.i]||0:0)+9&&Math.abs(p.v)<5:false;
  if(ok){o.k+=dt/3;shown=true;$('sosBar').textContent='מחלצים... '+Math.round(Math.min(1,o.k)*100)+'%'}else o.k=Math.max(0,o.k-dt/2);
  if(o.k>=1){scene.remove(o.s);G.saved++;banner('כל הכבוד','התושבים חולצו');beep(520,.2);setTimeout(()=>beep(780,.4),200);return false}
  return true});
 $('sosBar').classList.toggle('hide',!shown);
}
const tick0=tick;
tick=function(dt){if(!G||G.over)return;tick0(dt);if(G.over)return;sosStep(dt);if(G.miss>=((save.d??1)?2:3))finish(false)};
const finish0=finish;
finish=function(win){finish0(win);$('sosBar').classList.add('hide');const h=$('menu').querySelector('h1');if(h){if(!win&&G.lost<=G.houses*G.D.lose)h.textContent='התושבים לא חולצו';h.insertAdjacentHTML('afterend',`<p>🆘 חולצו: ${G.saved} · לא חולצו: ${G.miss}</p>`)}};
/* ---------- HUD ---------- */
const hud0=hud;
hud=function(dt){
 hud0(dt);const p=G.p,q=p.m.position,gr=isGround(p.k);
 if(gr){$('fuelRow').style.display='none';$('sA').textContent=p.k==='dozer'?'חפרתם '+(G.cut||0)*4+' מ׳'+(p.blade?' · להב למטה':''):Math.round(Math.abs(p.v)*5)+' קמ״ש'+(p.filling?' · ממלא!':'')}
 if(G.sos.length)$('sF').textContent+=' · 🆘 '+G.sos.length;
 const sos=(p.k==='truck'||p.k==='heli')&&G.sos.length&&!p.to?G.sos[0]:null;
 const g=sos?{n:'🆘 לחילוץ',x:W(sos.i%N),z:W(sos.i/N|0)}:gr?(p.k==='truck'&&p.water<12?{n:'💧 למים',...fillPoint(q)}:{n:'🔥 לאש',...nearest(q.x,q.z,i=>G.fire[i]>0)}):null;
 if(g){const a=$('arrow'),d_=Math.hypot(g.x-q.x,g.z-q.z);if(d_>9){let d=Math.atan2(-(g.z-q.z),g.x-q.x)-p.h;d=Math.atan2(Math.sin(d),Math.cos(d));a.style.visibility='visible';a.firstChild.textContent='⬆';a.firstChild.style.transform=`rotate(${-d}rad)`;a.lastChild.textContent=g.n+' · '+Math.round(d_*4)+' מ׳'}else a.style.visibility='hidden'}
 const k=110/(N*S),dot=(x,z,c,r)=>{mx.fillStyle=c;mx.beginPath();mx.arc((x+HW)*k,(z+HW)*k,r,0,7);mx.fill()};
 for(const u of Object.values(G.units))if(u!==p&&isGround(u.k))dot(u.m.position.x,u.m.position.z,u.k==='truck'?'#ff2a2a':'#ffd21f',3.5);
 for(const o of G.sos)dot(W(o.i%N),W(o.i/N|0),'#ff00e0',4);
};
const engine0=engine;
engine=function(v){engine0(v);const p=G&&G.p;if(eng&&p&&isGround(p.k)&&v!==0&&!save.mute){eng.g.gain.value=.04;eng.o.frequency.value=(p.k==='dozer'?34:44)+Math.abs(p.v)*4}};
const menu0=menu;
menu=function(){menu0();const m=$('menu'),k=save.k||'plane',b=m.querySelector('[data-k]');if(b)b.parentElement.innerHTML=Object.keys(VEH).map(v=>`<button data-k="${v}" class="${k===v?'on':''}">${VEH[v][0]}<br>${VEH[v][1]}</button>`).join('');
 const t=m.querySelector('p');if(t)t.textContent='4 כלים, מחליפים ביניהם תוך כדי משימה: מטוס, מסוק, כבאית ודחפור. כבו את האש וחלצו תושבים.';const r=m.querySelector('[data-ref]');if(r)r.textContent='⚙️ רענון המשחק · גרסה 5'};
$('veh').addEventListener('click',e=>{const b=e.target.closest('button');if(b)switchTo(b.dataset.v)});
$('drop').addEventListener('pointerdown',()=>{if(G&&G.p.k==='dozer'){G.p.blade=!G.p.blade;buttons();tip(G.p.blade?'הלהב למטה: חופרים קו':'הלהב למעלה: נוסעים בלי לחפור',3)}});
