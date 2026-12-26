const C='zombie-ed87a430',F=['./','index.html','game.js','r3d.js','street.js','world.js','three.min.js','manifest.json','av/civ0.bin','av/civ1.bin','av/civ2.bin','av/civ3.bin','av/civ4.bin','av/guard0.bin','av/guard1.bin','av/hero.bin','av/gardener.bin','av/cook.bin','av/builder.bin','av/water.bin','av/civ0.jpg','av/civ1.jpg','av/civ2.jpg','av/civ3.jpg','av/civ4.jpg','av/guard0.jpg','av/guard1.jpg','av/hero.jpg','av/gardener.jpg','av/cook.jpg','av/builder.jpg','av/water.jpg','av/civ0_a.jpg','av/civ1_a.jpg','av/civ3_a.jpg','av/civ4_a.jpg','av/gardener_a.jpg','av/builder_a.jpg','av/z0.jpg','av/z1.jpg','av/z2.jpg','av/z3.jpg','icon192.png','icon512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('zombie-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* online: always the latest files; offline or a very slow line: the saved copy */
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(q,{ignoreSearch:true});
    const net=fetch(q.url,{cache:'no-cache'}).then(r=>{if(r.ok){c.put(q.url,r.clone());return r}return old||r});
    if(!old)return net;
    return Promise.race([net.catch(()=>old),new Promise(res=>setTimeout(()=>res(old),3500))])})())});
