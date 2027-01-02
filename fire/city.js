'use strict';
/* city maps and giant fires that need all four vehicles */
const BIG=7;
const GROUPS=[['🌲 יער',0],['🏙️ עיר',8],['🔥 שריפות ענק',10]];
LEVELS.push(
 {n:'שריפה בשכונה',city:1,fires:2,waves:1,houses:0,wind:.35,head:5},
 {n:'מרכז העיר בוער',city:1,fires:4,waves:2,houses:0,wind:.6,head:7},
 {n:'המגדל הבוער',city:1,mega:1,fires:1,waves:1,houses:0,wind:.4,head:4},
 {n:'שריפת ענק ביער',mega:1,fires:2,waves:1,houses:14,wind:.5,head:6},
 {n:'היום הגדול',city:1,mega:2,fires:3,waves:2,houses:0,wind:.65,head:6});
document.head.insertAdjacentHTML('beforeend',`<style>#mega{position:absolute;left:50%;transform:translateX(-50%);top:calc(218px + env(safe-area-inset-top));width:max-content;max-width:94vw;background:rgba(20,8,4,.82);border:1px solid #ff7a2e;border-radius:12px;padding:6px 10px;font-size:13px;text-align:center}
#mega b{color:#ffb02e}#mega i{font-style:normal;opacity:.45;margin:0 3px;font-size:17px}#mega i.on{opacity:1;background:#8a3b10;border-radius:8px;padding:1px 5px}#mega i.ok{opacity:1}
#arrow{top:38%}@media (orientation:landscape){#arrow{top:14px}#mega{top:auto;bottom:38px}}#veh button.need{animation:need .6s infinite alternate}@keyframes need{to{background:#ff7a2e}}.sec{margin-top:6px;font-weight:900;color:#ffb02e}</style>`);
/* ---------- maps ---------- */
const CITY={x0:28,x1:68,y0:24,y1:64};
const makeMap0=makeMap;
makeMap=function(L){
 if(!L.city)return makeMap0(L);
 const t=new Uint8Array(N*N);
 for(let k=0;k<70;k++){const x=R()*N|0,y=R()*N|0;if(x<CITY.x0-6||x>CITY.x1+6||y<CITY.y0-6||y>CITY.y1+6)blob(t,x,y,3+R()*4|0,FOREST)}
 const lakes=[[10,34,7],[86,52,7]];lakes.forEach(l=>blob(t,l[0],l[1],l[2],WATER));
 let h=0;for(let y=CITY.y0;y<=CITY.y1;y++)for(let x=CITY.x0;x<=CITY.x1;x++){const i=I(x,y);
  if(x%4===0||y%4===0)t[i]=PAVE;else{const park=((x>>2)*7+(y>>2)*13)%9===0;t[i]=park?(R()<.6?FOREST:GRASS):HOUSE;if(!park)h++}}
 for(let y=AIR.y;y<AIR.y+5;y++)for(let x=AIR.x;x<AIR.x+RW;x++)t[I(x,y)]=PAVE;
 for(let y=AIR.y-3;y<AIR.y;y++)for(let x=AIR.x;x<AIR.x+16;x++)t[I(x,y)]=PAVE;
 for(let y=CITY.y1;y<AIR.y;y++)t[I(48,y)]=PAVE;
 return{t,town:[48,44],houses:h,lakes};
};
const ignite0=ignite;
ignite=function(){
 if(!G.city)return ignite0();
 for(let k=0;k<900;k++){const x=CITY.x0+(R()*(CITY.x1-CITY.x0)|0),y=CITY.y0+(R()*(CITY.y1-CITY.y0)|0),i=I(x,y);
  if(G.t[i]===HOUSE&&!G.burnt[i]&&G.fire[i]<=0&&(k>500||Math.hypot(x-48,y-44)>9)){G.fire[i]=.7;return}}
};
/* ---------- buildings ---------- */
const FACADE=()=>canvas(64,64,q=>{q.fillStyle='#fff';q.fillRect(0,0,64,64);for(let y=5;y<60;y+=14)for(let x=5;x<60;x+=15){q.fillStyle=Math.random()<.15?'#ffd98a':Math.random()<.5?'#2f4355':'#4d6a82';q.fillRect(x,y,9,9)}q.fillStyle='#777';q.fillRect(0,61,64,3)});
let facade,roofM;const blockMat=c=>new T.MeshLambertMaterial({map:facade,color:new T.Color(c).convertSRGBToLinear()});
function tower(w,h,d,color){const g=new T.Group(),side=blockMat(color),b=new T.Mesh(new T.BoxGeometry(w,h,d),[side,side,roofM,roofM,side,side]);
 const uv=b.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.max(1,Math.round(w/3.4)),uv.getY(i)*Math.max(1,Math.round(h/3.6)));
 b.position.y=h/2;b.castShadow=b.receiveShadow=true;g.add(b);box(g,w*.35,.5,d*.3,0x8d9298,w*.15,h+.2,-d*.1);return g}
const houses0=houses;
houses=function(scene_,list){
 if(!G.city)return houses0(scene_,list);
 facade=FACADE();facade.wrapS=facade.wrapT=T.RepeatWrapping;roofM=mat(0x6d6f73);const hm={},o=new T.Object3D(),col=new T.Color();
 const COLORS=[0xe8d3b0,0xc9d6df,0xd99f82,0xf0f0ea,0xb7c4a8,0xcfb7c9],cls=[4,6.5,9.5],groups=[[],[],[]];
 for(const b of list){const c=Math.max(0,1-Math.hypot(b.x,b.z+8)/90),n=(b.i*7919)%97,k=c>.45&&n%4===0?2:n%3===0?1:0;G.hh[b.i]=cls[k];groups[k].push(b)}
 const top=new T.InstancedMesh(new T.BoxGeometry(1.3,.5,1.1),mat(0x9aa0a6),list.length);let nt=0;
 groups.forEach((g,k)=>{const h=cls[k],geo=new T.BoxGeometry(3.5,h,3.5).translate(0,h/2,0),uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i),uv.getY(i)*Math.round(h/3.2));
  const side=new T.MeshLambertMaterial({map:facade}),im=new T.InstancedMesh(geo,[side,side,roofM,roofM,side,side],g.length);
  g.forEach((b,n)=>{o.position.set(b.x,0,b.z);o.scale.set(1,1,1);o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n,col.set(COLORS[b.i%6]).convertSRGBToLinear());
   o.position.y=h+.2;o.updateMatrix();const t=nt++;top.setMatrixAt(t,o.matrix);
   hm[b.i]={burn(){o.position.set(b.x,0,b.z);o.scale.set(1,.35,1);o.updateMatrix();im.setMatrixAt(n,o.matrix);im.setColorAt(n,new T.Color(0x0c0a09));im.instanceMatrix.needsUpdate=im.instanceColor.needsUpdate=true;top.setMatrixAt(t,STONE);top.instanceMatrix.needsUpdate=true}}});
  im.castShadow=im.receiveShadow=true;im.frustumCulled=false;scene_.add(im)});
 top.count=nt;top.frustumCulled=false;scene_.add(top);return hm;
};
const buildScene0=buildScene;
buildScene=function(){
 G.city=!!G.L.city;G.hh=G.city||G.L.mega?new Float32Array(N*N):null;
 buildScene0();
 G.hyd=[];if(G.city)for(let y=CITY.y0+4;y<CITY.y1;y+=12)for(let x=CITY.x0+4;x<CITY.x1;x+=12){const hx=W(x)+1.5,hz=W(y)+1.5;const g=new T.Group();cyl(g,.3,.36,1,0xd8201a,0,.5,0);cyl(g,.16,.16,.9,0xd8201a,0,.7,0).rotation.z=Math.PI/2;cyl(g,.22,.3,.25,0xffd21f,0,1.1,0);
   const r=new T.Mesh(new T.RingGeometry(1.3,1.7,20),new T.MeshBasicMaterial({color:0x36c5ff,transparent:true,opacity:.7,side:T.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.y=.15;g.add(r);g.position.set(hx,0,hz);scene.add(g);G.hyd.push({x:hx,z:hz})}
};
/* the truck fills at lakes, at the air base and at hydrants */
const atBase=q=>q.z>W(AIR.y-3)-3&&q.x>W(AIR.x)-3&&q.x<W(AIR.x+RW);
function canFill(q){const a=C(q.x),b=C(q.z);for(let y=b-2;y<=b+2;y++)for(let x=a-2;x<=a+2;x++)if(inb(x,y)&&G.t[I(x,y)]===WATER)return true;return atBase(q)||G.hyd.some(h=>Math.hypot(h.x-q.x,h.z-q.z)<6)}
function fillPoint(q){const list=[nearest(q.x,q.z,i=>G.t[i]===WATER),...G.hyd,{x:W(AIR.x+8),z:W(AIR.y-2)}].filter(Boolean);return list.reduce((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)<Math.hypot(b.x-q.x,b.z-q.z)?a:b)}
const blocked=(x,z)=>G.mega&&G.mega.some(m=>m.debris.some(d=>Math.hypot(d.x-x,d.z-z)<2.6));
/* ---------- giant fires ---------- */
const STAGES=[
 {k:'plane',i:'✈️',t:'הנמיכו את הלהבות: הטילו מים מהמטוס על המוקד'},
 {k:'dozer',i:'🚜',t:'פנו את ההריסות שחוסמות את הדרך (להב למטה)'},
 {k:'truck',i:'🚒',t:'התקרבו והתיזו על בסיס האש'},
 {k:'heli',i:'🚁',t:'חלצו את הלכודים: רחפו מעל הגג'}];
const NEED=[12,0,24],ROOF={city:16,forest:7};
let megaTex;
function addMega(cx,cy){
 for(let y=cy-3;y<=cy+4;y++)for(let x=cx-3;x<=cx+3;x++){if(!inb(x,y))continue;const i=I(x,y),core=Math.abs(x-cx)<=1&&Math.abs(y-cy)<=1;
  if(core){if(G.hm[i]){if(G.hm[i].burn)G.hm[i].burn();else scene.remove(G.hm[i]);delete G.hm[i];G.houses--}G.t[i]=BIG;G.hh[i]=G.city?ROOF.city:ROOF.forest;G.fire[i]=0}
  else if(G.t[i]===FOREST||G.t[i]===WATER){G.t[i]=GRASS;G.fire[i]=0}
  if(G.trees.at[i]&&(core||G.t[i]===GRASS)){G.trees.at[i].forEach(([im,n])=>{im.setMatrixAt(n,STONE);im.instanceMatrix.needsUpdate=true})}
  paint(i)}
 const x=W(cx),z=W(cy),h=G.city?ROOF.city:ROOF.forest;
 let mesh;if(G.city){mesh=tower(11,h,11,0xd8dde2);box(mesh,11.3,.7,11.3,0xc8321e,0,h*.62,0)}
 else{mesh=new T.Group();box(mesh,11,5,9,0x9c6b43,0,2.5,0);box(mesh,11.6,1,9.6,0x7d3527,0,5.5,0);box(mesh,4,3,.2,0x3a2a1c,0,1.5,4.6);for(let k=0;k<3;k++){const l=cyl(mesh,.8,.8,8,0x8a5a30,-2+k*1.7,6.8,0);l.rotation.x=Math.PI/2}mesh.traverse(o=>o.castShadow=true)}
 mesh.position.set(x,0,z);scene.add(mesh);
 const flames_=[];for(let k=0;k<22;k++){const s=new T.Sprite(new T.SpriteMaterial({map:FT,transparent:true,depthWrite:false}));const a=k*2.4,r=k<8?6:3+k%4;s.position.set(x+Math.cos(a)*r,k<7?1.5:h*(.4+(k%5)*.17),z+Math.sin(a)*r);s.userData={base:3.5+(k%4),y:s.position.y};scene.add(s);flames_.push(s)}
 const pile=[];for(const[dx,dz]of[[-7,9],[-3.5,10],[0,9],[3.5,10],[7,9],[0,13]]){const g=new T.Group();for(let k=0;k<6;k++){const b=box(g,.6+R()*1.2,.4+R()*.8,.6+R()*1.1,[0x6b6660,0x8b8379,0x3d3a36][k%3],R()*2-1,.3+R()*.5,R()*2-1);b.rotation.set(R(),R()*3,R())}g.position.set(x+dx,0,z+dz);g.traverse(o=>o.castShadow=true);scene.add(g);pile.push({x:x+dx,z:z+dz,g})}
 const mark=new T.Sprite(new T.SpriteMaterial({map:megaTex,depthTest:false}));mark.position.set(x,h+9,z);mark.scale.setScalar(4);mark.renderOrder=7;scene.add(mark);
 G.mega.push({x,z,h,stage:0,got:0,heli:0,debris:pile,piles:pile.length,flames:flames_,mark,ember:6,left:[420,300,240][save.d??1]});
}
const start1=start;
start=function(li){
 start1(li);G.mega=[];const L=G.L;
 if(G.city){G.D={...G.D,lose:G.D.lose*.34,spread:G.D.spread*.95};
  [['truck',48,56],['dozer',44,56]].forEach(([k,x,y])=>{const u=G.units[k];u.home={x:W(x),z:W(y)};u.m.position.set(u.home.x,0,u.home.z);u.h=Math.PI/2})}
 if(L.mega){if(!megaTex)megaTex=canvas(128,128,q=>{q.fillStyle='#ff6a00';q.beginPath();q.arc(64,64,58,0,7);q.fill();q.lineWidth=8;q.strokeStyle='#fff';q.stroke();q.font='64px serif';q.textAlign='center';q.textBaseline='middle';q.fillText('🔥',64,68)});
  const spots=G.city?[[38,34],[58,46]]:[[G.town[0]-12,G.town[1]+10]];
  for(let n=0;n<L.mega;n++)addMega(spots[n][0],spots[n][1]);
  G.waves=L.waves;G.next=Math.max(G.next,60)}
 if(G.p.k==='truck'||G.p.k==='dozer'){const q=G.p.m.position;cam.position.set(q.x-12,17,q.z)}
 G.p.blade!==undefined&&buttons();
 if(L.mega)banner('שריפת ענק!','צריך את כל הכלים');
};
const douse0=douse;
douse=function(px,pz,r,amt){
 douse0(px,pz,r,amt);
 for(const m of G.mega){if(m.stage>=3)continue;const d=Math.hypot(px-m.x,pz-m.z);if(d>15)continue;
  const need=m.stage===0?r>=3:m.stage===2?r===1:false;
  if(need){m.got+=amt;if(m.got>=NEED[m.stage])advance(m)}
  else if(G.time-(G.warnM||0)>4){G.warnM=G.time;tip(m.stage===0?'הלהבות גבוהות מדי! קודם מטוס ✈️':'קודם פנו את ההריסות עם הדחפור 🚜',3)}}
};
function advance(m){m.stage++;m.got=0;beep(520,.2);setTimeout(()=>beep(820,.35),180);
 if(m.stage<4)banner('מעולה!',['','עכשיו הדחפור 🚜','עכשיו הכבאית 🚒','עכשיו המסוק 🚁'][m.stage]);
 else{banner('שריפת הענק כובתה!','כל הכבוד');scene.remove(m.mark);m.flames.forEach(s=>scene.remove(s))}}
const step0=step;
step=function(){
 step0();
 /* in town, embers jump across the street */
 if(G.city){const wx=Math.cos(G.wind.a),wy=Math.sin(G.wind.a);for(let i=0;i<N*N;i++)if(G.fire[i]>.6&&G.t[i]===HOUSE&&Math.random()<.0022*G.D.spread*(1+G.wind.s)){const d=2+(Math.random()*2|0),x=(i%N)+Math.round(wx*d+Math.random()*2-1),y=(i/N|0)+Math.round(wy*d+Math.random()*2-1),j=I(x,y);if(inb(x,y)&&G.t[j]===HOUSE&&flammable(j)&&G.wet[j]<=0)G.fire[j]=.3}}
};
function megaStep(dt){
 for(const m of G.mega){
  if(m.stage>=4)continue;
  const p=G.p,q=p.m.position,d=Math.hypot(q.x-m.x,q.z-m.z);
  if(m.stage===1){const dz=G.units.dozer,o=dz.m.position;m.debris=m.debris.filter(c=>{if(p===dz&&dz.blade&&Math.hypot(c.x-o.x,c.z-o.z)<3.4){scene.remove(c.g);for(let n=0;n<6;n++)part(c.x,1,c.z,(Math.random()-.5)*8,5,(Math.random()-.5)*8,.6,1.6,1);beep(140,.15);return false}return true});if(!m.debris.length)advance(m)}
  if(m.stage===3){if(p.k==='heli'&&d<8&&q.y<m.h+10&&Math.abs(p.v)<6){m.heli+=dt/4;if(m.heli>=1)advance(m)}else m.heli=Math.max(0,m.heli-dt/3)}
  /* the inferno keeps throwing sparks */
  if(m.stage<3&&(m.ember-=dt)<=0){m.ember=[16,11,8][save.d??1];const a=G.wind.a+(Math.random()-.5)*1.6,r=16+Math.random()*16,x=C(m.x+Math.cos(a)*r),y=C(m.z+Math.sin(a)*r);if(inb(x,y)&&flammable(I(x,y))&&G.wet[I(x,y)]<=0)G.fire[I(x,y)]=.5}
  m.left-=dt;if(m.left<=0){finish(false);const h=$('menu').querySelector('h1');if(h)h.textContent='המבנה קרס';return}
  const pw=[1,.6,.6,.18][m.stage];m.flames.forEach((s,i)=>{const k=s.userData.base*pw*(1+Math.sin(G.time*(8+i%5)+i)*.2);s.scale.set(k*.7,k*1.1,1);s.position.y=s.userData.y+k*.35});
  if(Math.random()<dt*9*pw){const s=smoke.find(s=>s.life<=0);if(s){s.life=1;s.s.position.set(m.x+(Math.random()-.5)*8,m.h+2,m.z+(Math.random()-.5)*8);s.s.visible=true}}
 }
}
const tick1=tick;
tick=function(dt){if(!G||G.over)return;tick1(dt);if(!G.over)megaStep(dt)};
const finish1=finish;
finish=function(win){if(win&&G.mega.some(m=>m.stage<4))return;finish1(win);$('mega').classList.add('hide')};
const hud1=hud;
hud=function(dt){
 hud1(dt);const p=G.p,q=p.m.position,m=G.mega.filter(m=>m.stage<4).sort((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)-Math.hypot(b.x-q.x,b.z-q.z))[0],box_=$('mega');
 for(const b of $('veh').children)b.classList.toggle('need',!!m&&b.dataset.v===STAGES[m.stage].k&&p.k!==b.dataset.v);
 box_.classList.toggle('hide',!m);if(!m)return;
 const S_=STAGES[m.stage],pr=m.stage===1?1-m.debris.length/m.piles:m.stage===3?m.heli:m.got/NEED[m.stage],sec=Math.max(0,Math.ceil(m.left));
 const html=`<b>שריפת ענק</b> · ⏱ ${sec/60|0}:${String(sec%60).padStart(2,'0')}<br>${STAGES.map((s,i)=>`<i class="${i===m.stage?'on':i<m.stage?'ok':''}">${i<m.stage?'✅':s.i}</i>`).join('←')}<br>${p.k===S_.k?S_.t:'עברו ל'+VEH[S_.k][1]+' '+S_.i} · ${Math.round(Math.min(1,pr)*100)}%`;
 if(box_.innerHTML!==html)box_.innerHTML=html;
 if(p.k===S_.k&&!p.to&&!(p.water<12&&p.k!=='dozer')){const g=m.stage===1?m.debris[0]:m,a=$('arrow'),d_=Math.hypot(g.x-q.x,g.z-q.z);if(d_>10){let d=Math.atan2(-(g.z-q.z),g.x-q.x)-p.h;d=Math.atan2(Math.sin(d),Math.cos(d));a.style.visibility='visible';a.firstChild.textContent='⬆';a.firstChild.style.transform=`rotate(${-d}rad)`;a.lastChild.textContent='🔥 לשריפת הענק · '+Math.round(d_*4)+' מ׳'}else a.style.visibility='hidden'}
 const k=110/(N*S);for(const m_ of G.mega)if(m_.stage<4){mx.fillStyle='#ff7a00';mx.strokeStyle='#fff';mx.beginPath();mx.arc((m_.x+HW)*k,(m_.z+HW)*k,6,0,7);mx.fill();mx.stroke()}
};
const menu1=menu;
menu=function(){
 menu1();const m=$('menu'),first=m.querySelector('[data-l="0"]');if(!first)return;const old=[...m.querySelectorAll('button.lv')];
 let html='',open=true;LEVELS.forEach((L,i)=>{const g=GROUPS.find(g=>g[1]===i);if(g){html+=`<div class="sec">${g[0]}</div>`;open=true}const s=star(i);html+=`<button class="lv" data-l="${i}" ${open?'':'disabled'}><span>${i+1}. ${L.n}</span><span class="st">${open?'★'.repeat(s)+'☆'.repeat(3-s):'🔒'}</span></button>`;open=!!passed(i)||i>=10});
 old[0].insertAdjacentHTML('beforebegin',html);old.forEach(b=>b.remove());
 const r=m.querySelector('[data-ref]');if(r)r.textContent='⚙️ רענון המשחק · גרסה 6';
};
