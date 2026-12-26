const C='kav-v26',F=['./','index.html','manifest.json','icon192.png','icon512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kav-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(self.registration.scope))return;
  const saved=()=>caches.open(C).then(c=>c.match(q,{ignoreSearch:true}).then(r=>r||(q.mode==='navigate'?c.match('./'):undefined)));
  const net=fetch(q).then(r=>{if(r.ok&&!r.redirected){const x=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(q,x)))}return r});
  const slow=new Promise(r=>setTimeout(r,3000)).then(saved).then(r=>r||net);
  e.respondWith(Promise.race([net,slow]).catch(()=>saved().then(r=>r||Response.error())))});
