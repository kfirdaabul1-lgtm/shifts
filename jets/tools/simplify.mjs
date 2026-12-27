import fs from 'fs';
import {MeshoptSimplifier as S} from 'meshoptimizer';
await S.ready;S.useExperimentalFeatures=true;
const dir=new URL('../models/',import.meta.url).pathname,MAX=20000;
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.bin'))){
 const d=fs.readFileSync(dir+f),hl=d.readUInt32LE(0),meta=JSON.parse(d.slice(4,4+hl).toString()),base=4+hl;
 const ab=d.buffer.slice(d.byteOffset,d.byteOffset+d.length);
 const total=meta.parts.reduce((a,p)=>a+p.i/3,0);if(total<=MAX*1.1)continue;
 const ratio=MAX/total,chunks=[];let off=0,after=0;
 const add=a=>{const pad=(4-off%4)%4;if(pad){chunks.push(Buffer.alloc(pad));off+=pad;}const o=off,b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);chunks.push(b);off+=b.length;return o;};
 for(const p of meta.parts){
  const P=new Int16Array(ab,base+p.P,p.n*3),N=new Int8Array(ab,base+p.N,p.n*3),U=p.U>=0?new Float32Array(ab,base+p.U,p.n*2):null;
  let I=Uint32Array.from(p.big?new Uint32Array(ab,base+p.I,p.i):new Uint16Array(ab,base+p.I,p.i));
  if(p.i>900){
   const pos=Float32Array.from(P,v=>v/32000),att=new Float32Array(p.n*5);
   for(let i=0;i<p.n;i++){att.set([N[i*3]/127,N[i*3+1]/127,N[i*3+2]/127,U?U[i*2]:0,U?U[i*2+1]:0],i*5);}
   const target=Math.max(300,Math.floor(p.i*ratio/3)*3);
   [I]=S.simplifyWithAttributes(I,pos,3,att,5,[.3,.3,.3,1,1],null,target,.02,[]);
  }
  /* drop unused vertices */
  const map=new Int32Array(p.n).fill(-1);let n=0;for(const i of I)if(map[i]<0)map[i]=n++;
  const P2=new Int16Array(n*3),N2=new Int8Array(n*3),U2=U&&new Float32Array(n*2);
  for(let i=0;i<p.n;i++){const j=map[i];if(j<0)continue;P2.set(P.subarray(i*3,i*3+3),j*3);N2.set(N.subarray(i*3,i*3+3),j*3);if(U)U2.set(U.subarray(i*2,i*2+2),j*2);}
  const big=n>65535,I2=big?Uint32Array.from(I,i=>map[i]):Uint16Array.from(I,i=>map[i]);
  p.n=n;p.i=I2.length;p.big=big;p.P=add(P2);p.N=add(N2);p.U=U2?add(U2):-1;p.I=add(I2);after+=I2.length/3;
 }
 let h=JSON.stringify(meta);h+=' '.repeat((4-Buffer.byteLength(h)%4)%4);const hb=Buffer.from(h),len=Buffer.alloc(4);len.writeUInt32LE(hb.length);
 fs.writeFileSync(dir+f,Buffer.concat([len,hb,...chunks]));console.log(f,total,'->',after);
}
