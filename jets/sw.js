const C='jets-76ec2058',F=['./', 'index.html', 'models.js', 'world.js', 'ground.js', 'fx.js', 'game.js', 'three.min.js', 'manifest.json', 'icon192.png', 'icon512.png', 'models/f16.bin', 'models/f16_0.jpg', 'models/f16_1.jpg', 'models/f16_2.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('jets-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* online: always the latest files; offline or a very slow line: the saved copy */
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{const c=await caches.open(C),old=await c.match(q,{ignoreSearch:true});
    const net=fetch(q.url,{cache:'no-cache'}).then(r=>{if(r.ok){c.put(q.url,r.clone());return r}return old||r});
    if(!old)return net;
    return Promise.race([net.catch(()=>old),new Promise(res=>setTimeout(()=>res(old),3500))])})())});
