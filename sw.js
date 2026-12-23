const C='nq-1',D='data-ede185c705.js';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./',D,'icon.png','manifest.webmanifest'])))});
self.addEventListener('activate',e=>e.waitUntil(caches.open(C).then(async c=>{for(const k of await c.keys())if(/data-/.test(k.url)&&!k.url.endsWith(D))await c.delete(k)}).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 if(/data-/.test(u.pathname))return e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request)))});
