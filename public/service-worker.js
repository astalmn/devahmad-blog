const version='devahmad-BUILD_ID';
const core=['/','/hotspot/','/hotspot/setup/','/en/hotspot/setup/','/data/hotspots.json','/en/','/assets/css/main.css','/assets/js/app.js','/assets/js/theme.js','/assets/js/math.js','/assets/js/tools.js','/assets/js/qr.js','/assets/fonts/ar.woff2','/assets/fonts/arb.woff2','/assets/fonts/inter.woff2','/assets/icons/logo.svg','/assets/ahmad.webp','/assets/js/comments.js','/assets/icons/athkari.svg','/assets/icons/noor-quran.svg','/assets/icons/ask.svg','/assets/icons/smart-circuit.png','/assets/icons/logic-design.png','/apps/ask-devahmad/','/locales/ar.json','/locales/en.json','/data/profile.json','/data/search.json','/data/assistant.json','/manifest.webmanifest','/assets/projects/athkari.jpg','/assets/projects/noor-quran.jpg','/offline.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(core)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('devahmad-')&&k!==version).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==location.origin||/^\/(api|editor|admin|attachments|downloads)(\/|$)/.test(url.pathname)||req.headers.has('Range'))return;
 event.respondWith((async()=>{
 const cache=await caches.open(version);
 const cached=await cache.match(req,{ignoreSearch:true});
 if(cached&&req.mode!=='navigate')return cached;
 try{
 const res=await fetch(req);
 if(res.ok&&!res.redirected&&!/private|no-store/i.test(res.headers.get('cache-control')||'')){
  try{await cache.put(url.pathname,res.clone())}catch{}
 }
 return res
 }catch{return cached||(req.mode==='navigate'?await cache.match('/offline.html'):Response.error())}
 })());
});
