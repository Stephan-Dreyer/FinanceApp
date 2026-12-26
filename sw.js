// Network first, so updates show straight away. Only the app's own files are cached, never sheet data.
const C='money-v1';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('fetch',e=>{const r=e.request;
  if(r.method!='GET'||new URL(r.url).origin!=location.origin)return;
  e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(C).then(x=>x.put(r,c))}return res})
    .catch(()=>caches.match(r).then(m=>m||Response.error())))});
