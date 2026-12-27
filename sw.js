const CACHE='mi-despensa-v6';
const files=['./','./index.html','./style.css','./app.js','./families.js','./voice.js','./install.js','./label-reader.js','./config.js','./manifest.json','./icon-192.png','./icon-512.png'];
const lazy=['tesseract.min.js','worker.min.js','tesseract-core-lstm.wasm.js','spa.traineddata.gz'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mi-despensa-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 if(lazy.includes(u.pathname.split('/').pop())){
  e.respondWith(caches.open(CACHE).then(async c=>{
   const hit=await c.match(e.request);if(hit)return hit;
   const response=await fetch(e.request);
   if(response.ok)await c.put(e.request,response.clone());
   return response;
  }));return;
 }
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())));
});
