/* Full Body 16 — offline support. Network first (so updates arrive), cache as fallback. */
const CACHE='fb16-cache-v1';
const CORE=['./','./index.html','./manifest.json','./icon.svg','./icon-180.png','./icon-512.png'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET') return;
  const url=new URL(req.url);
  if(url.searchParams.has('check')) return;                      // version check: always live
  if(url.origin===location.origin){
    e.respondWith(fetch(req).then(res=>{ if(res.ok){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req.mode==='navigate'?'./index.html':req,copy)); } return res; })
      .catch(()=>caches.match(req.mode==='navigate'?'./index.html':req,{ignoreSearch:true}).then(r=>r||caches.match('./index.html'))));
    return;
  }
  if(/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)){   // fonts: cache, refresh in background
    e.respondWith(caches.open(CACHE).then(c=>c.match(req).then(hit=>{ const net=fetch(req).then(res=>{ c.put(req,res.clone()); return res; }).catch(()=>hit); return hit||net; })));
  }
});
