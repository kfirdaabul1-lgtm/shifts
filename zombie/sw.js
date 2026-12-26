const C='zombie-85d374d0',F=['./','index.html','game.js','r3d.js','three.min.js','manifest.json','icon192.png','icon512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('zombie-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(self.registration.scope))return;
  e.respondWith(caches.open(C).then(c=>c.match(q,{ignoreSearch:true})).then(r=>r||fetch(q)))});
