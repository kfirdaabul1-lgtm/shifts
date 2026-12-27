'use strict';
/* real aircraft meshes converted from FlightGear (see models/CREDITS.txt); loaded on demand */
const MODELS={},LOADING={},TEXC={};
const OPAQUE={mig29:1},TINT={yf23:.34};
function loadModels(renderer,env,keys,onStep){
 const TL=new THREE.TextureLoader();
 const tex=n=>TEXC[n]||(TEXC[n]=new Promise((ok,no)=>TL.load('models/'+n,t=>{t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy();ok(t);},undefined,e=>{delete TEXC[n];no(e);})));
 const one=async key=>{
  const res=await fetch('models/'+key+'.bin');if(!res.ok)throw new Error(key);
  const buf=await res.arrayBuffer();
  const hl=new DataView(buf).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),base=4+hl,parts=[];
  let tx=0,tip=[0,0,0];
  for(const p of meta.parts){
   const g=new THREE.BufferGeometry(),P=new Int16Array(buf,base+p.P,p.n*3);
   for(let i=0;i<p.n;i++){const x=P[i*3];if(Math.abs(x)>tx){tx=Math.abs(x);tip=[Math.abs(x)*meta.scale,P[i*3+1]*meta.scale,P[i*3+2]*meta.scale];}}
   g.setAttribute('position',new THREE.BufferAttribute(P,3));
   g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(buf,base+p.N,p.n*3),3,true));
   if(p.U>=0)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(buf,base+p.U,p.n*2),2));
   g.setIndex(new THREE.BufferAttribute(p.big?new Uint32Array(buf,base+p.I,p.i):new Uint16Array(buf,base+p.I,p.i),1));
   g.computeBoundingSphere();
   const o={envMap:env,envMapIntensity:.32,roughness:.46,metalness:.4,side:THREE.DoubleSide};
   if(p.kind==='glass')Object.assign(o,{color:0x2b2a1c,metalness:.95,roughness:.04,envMapIntensity:1.1,transparent:true,opacity:.82,side:THREE.FrontSide});
   else if(p.tex){o.map=await tex(p.tex);if(p.tex.endsWith('.png')&&!OPAQUE[key]){o.transparent=true;o.alphaTest=.08;o.polygonOffset=true;o.polygonOffsetFactor=-2;}}
   else o.color=new THREE.Color(p.col[0],p.col[1],p.col[2]).convertSRGBToLinear();
   const m=new THREE.MeshStandardMaterial(o);if(TINT[key]&&p.kind!=='glass')m.color.multiplyScalar(TINT[key]);
   parts.push({g,m,kind:p.kind});
  }
  MODELS[key]={parts,scale:meta.scale,ext:meta.ext,tip};
 };
 let done=0;
 return Promise.all(keys.map(k=>MODELS[k]?0:(LOADING[k]||(LOADING[k]=one(k).catch(e=>{delete LOADING[k];throw e;})))).map(p=>Promise.resolve(p).then(()=>onStep&&onStep(++done/keys.length))));
}
/* a new jet body; tint=true darkens toward sand-brown (enemy flying the same type as you) */
function modelBody(key,tint){
 const M=MODELS[key],body=new THREE.Group();
 if(tint&&!M.foe)M.foe=M.parts.map(p=>{const m=p.m.clone();if(p.kind!=='glass')m.color.multiply(new THREE.Color(.62,.48,.38));return m;});
 M.parts.forEach((p,i)=>{const mesh=new THREE.Mesh(p.g,tint?M.foe[i]:p.m);mesh.scale.setScalar(M.scale);body.add(mesh);});
 return body;
}
