const CACHE='mathematik-svetlana-family-qrfix-74b365431e3c',PREFIX='mathematik-svetlana-family-';
const ASSETS=['./','./index.html','./family-learning.js','./family-learning-v3.js','./family-qr.js','./vendor/jsQR-1.4.0.js','./manifest.webmanifest','./install.webmanifest','./Mathetraining-Svetlana.html','./pwa.js','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  // Only application resources are replaced. IndexedDB and localStorage stay intact.
  for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    // Online scripts must respect version changes; the previous ignoreSearch
    // cache-first rule silently served v2 instead of the QR-capable v3 client.
    if(request.mode==='navigate'||url.pathname.endsWith('.js')){
      const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),4000);
      try{
        if(!self.navigator.onLine)throw Error('offline');
        const response=await fetch(request,{signal:abort.signal});
        if(response.ok){if(request.mode!=='navigate')await cache.put(request,response.clone());return response;}
      }catch{}finally{clearTimeout(timer);}
      return request.mode==='navigate'?cache.match('./index.html'):cache.match(request,{ignoreSearch:true});
    }
    return await cache.match(request,{ignoreSearch:true})||fetch(request);
  })());
});
