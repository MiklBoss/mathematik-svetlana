const CACHE="mathematik-svetlana-family-f871fbac5b5f",PREFIX="mathematik-svetlana-family-",ASSETS=["./", "./family-learning.js", "./index.html", "./manifest.webmanifest", "./Mathetraining-Svetlana.html", "./pwa.js", "./icons/icon-192.png", "./icons/icon-512.png"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const n of await caches.keys())if(n.startsWith(PREFIX)&&n!==CACHE)await caches.delete(n);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
e.respondWith((async()=>{const c=await caches.open(CACHE);if(r.mode==='navigate'){try{const x=await fetch(r);if(x.ok)return x;}catch{}return c.match('./index.html');}return await c.match(r,{ignoreSearch:true})||fetch(r);})());});
