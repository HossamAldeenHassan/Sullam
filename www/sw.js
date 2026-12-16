/* سُلَّم — service worker: كاش فوري + تحديث في الخلفية (stale-while-revalidate)
   عشان الإصلاحات توصل لنسخة الويب من غير ما المستخدم يمسح الكاش يدويًا.
   أوفلاين: النسخة المحفوظة بتشتغل زي ما هي. */
const C='sullam-v10.1';const A=['./','index.html','css/app.css','js/data.js','js/app.js','manifest.webmanifest','assets/icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  if(url.origin!==location.origin)return;
  e.respondWith(caches.open(C).then(async cache=>{
    const cached=await cache.match(e.request,{ignoreSearch:true});
    const network=fetch(e.request).then(res=>{
      if(res&&res.ok)cache.put(e.request,res.clone()).catch(()=>{});
      return res;
    }).catch(()=>null);
    if(cached){e.waitUntil(network);return cached}
    const res=await network;
    return res||new Response('',{status:504,statusText:'Offline'});
  }));
});
