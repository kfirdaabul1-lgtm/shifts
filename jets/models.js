'use strict';
/* real aircraft meshes converted from FlightGear (see models/CREDITS.txt) */
const MODELS={};
const MODEL_KEYS=['f16','f15','f14','viggen','f15e'];
function loadModels(renderer,env,onStep){
 const TL=new THREE.TextureLoader(),texCache={};
 const tex=n=>texCache[n]||(texCache[n]=new Promise((ok,no)=>TL.load('models/'+n,t=>{t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy();ok(t);},undefined,no)));
 let done=0;
 return Promise.all(MODEL_KEYS.map(async key=>{
  const buf=await (await fetch('models/'+key+'.bin')).arrayBuffer();
  const hl=new DataView(buf).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,hl))),base=4+hl,parts=[];
  for(const p of meta.parts){
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.BufferAttribute(new Int16Array(buf,base+p.P,p.n*3),3));
   g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(buf,base+p.N,p.n*3),3,true));
   if(p.U>=0)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(buf,base+p.U,p.n*2),2));
   g.setIndex(new THREE.BufferAttribute(p.big?new Uint32Array(buf,base+p.I,p.i):new Uint16Array(buf,base+p.I,p.i),1));
   g.computeBoundingSphere();
   const o={envMap:env,envMapIntensity:.32,roughness:.46,metalness:.4,side:THREE.DoubleSide};
   if(p.kind==='glass')Object.assign(o,{color:0x2b2a1c,metalness:.95,roughness:.04,envMapIntensity:1.1,transparent:true,opacity:.82,side:THREE.FrontSide});
   else if(p.tex){o.map=await tex(p.tex);if(p.tex.endsWith('.png')){o.transparent=true;o.alphaTest=.08;o.polygonOffset=true;o.polygonOffsetFactor=-2;}}
   else o.color=new THREE.Color(p.col[0],p.col[1],p.col[2]).convertSRGBToLinear();
   parts.push({g,m:new THREE.MeshStandardMaterial(o),kind:p.kind});
  }
  MODELS[key]={parts,scale:meta.scale,ext:meta.ext};onStep(++done/MODEL_KEYS.length);
 }));
}
/* a new jet body; enemy paint is the same jet darkened toward sand-brown */
function modelBody(key,team){
 const M=MODELS[key],body=new THREE.Group();
 if(team&&!M.foe)M.foe=M.parts.map(p=>{const m=p.m.clone();if(p.kind!=='glass'&&key!=='f15e')m.color.multiply(new THREE.Color(.62,.48,.38));return m;});
 M.parts.forEach((p,i)=>{const mesh=new THREE.Mesh(p.g,team?M.foe[i]:p.m);mesh.scale.setScalar(M.scale);body.add(mesh);});
 return body;
}
