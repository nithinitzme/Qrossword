'use strict';
const base=new URL(self.registration.scope),prefix='qrossword:'+base.pathname+':',cacheName=prefix+'mobile-v3-release-qa';
const shell=['./','index.html','puzzles.json','paper-puzzles.json','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png'].map(x=>new URL(x,base).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell.map(url=>new Request(url,{cache:'reload'}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return;
 const isPage=req.mode==='navigate'&&(url.pathname===base.pathname||url.pathname===new URL('index.html',base).pathname);
 const canonical=isPage?new URL('index.html',base).href:url.href;
 if(!isPage&&!shell.includes(canonical))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  try{const response=await fetch(req,{cache:'no-cache'});if(response.ok){await cache.put(canonical,response.clone()).catch(()=>{});return response}const saved=await cache.match(canonical);return saved||response}
  catch(err){const saved=await cache.match(canonical);if(saved)return saved;return new Response('Qrossword is offline. Connect to download puzzle data.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
 })());
});
