/* Public app files only. API traffic and private wardrobe data never enter Cache Storage. */
'use strict';
const VERSION='2026-12-01-simple-2';
const PREFIX=`fitcheck-app:${self.registration.scope}:`;
const SHELL_CACHE=PREFIX+VERSION+':shell';
const IMAGE_CACHE=PREFIX+VERSION+':images';
const MAX_IMAGES=100;
const SHELL=[
  './index.html','./app.css?v=simple-2','./studio.css?v=simple-2','./app.js?v=simple-2',
  './models.js?v=whole-outfit-render','./model-core.js?v=whole-outfit-render',
  './render-core.js?v=whole-outfit-render','./tryon-provider.js?v=whole-outfit-render',
  './tryon-core.js','./demo.js?v=luna-integration','./photo-studio.js','./core.js?v=simple-2',
  './studio-core.js?v=simple-2','./studio.js?v=simple-2','./manifest.webmanifest',
  './assets/app/icon-192.png','./assets/app/icon-512.png',
  './assets/app/icon-maskable-512.png','./assets/app/apple-touch-icon.png',
  './assets/models/studio-balanced.png',
  './assets/studio/photos/balanced-casual.png','./assets/studio/photos/balanced-casual-layer.png',
  './assets/studio/photos/balanced-dress.png','./assets/studio/photos/balanced-dress-layer.png'
].map(path=>new URL(path,self.registration.scope).href);
const shellPaths=new Set(SHELL.map(path=>new URL(path).pathname));
function isPublicImage(url) {
  const base=new URL(self.registration.scope);
  if(url.origin!==base.origin || !url.pathname.startsWith(base.pathname))return false;
  const path=url.pathname.slice(base.pathname.length);
  return /^assets\/(models|demo|studio\/photos|app)\/[a-zA-Z0-9_\/-]+\.(png|jpg|jpeg|webp|svg)$/.test(path);
}
async function cacheImage(request,response) {
  if(!response.ok || !/^image\//.test(response.headers.get('Content-Type') || ''))return;
  const cache=await caches.open(IMAGE_CACHE);
  await cache.put(request,response);
  const keys=await cache.keys();
  for(const key of keys.slice(0,Math.max(0,keys.length-MAX_IMAGES)))await cache.delete(key);
}
self.addEventListener('install',event=>{
  // A failed shell download cannot replace a working offline version.
  event.waitUntil(caches.open(SHELL_CACHE).then(cache=>cache.addAll(SHELL.map(url=>new Request(url,{cache:'reload'})))));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(name=>name.startsWith(PREFIX) && ![SHELL_CACHE,IMAGE_CACHE].includes(name)).map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  if(event.data?.type==='ACTIVATE_UPDATE')self.skipWaiting();
  if(event.data?.type==='CACHE_IMAGES' && Array.isArray(event.data.urls)) {
    event.waitUntil((async()=>{
      const urls=[...new Set(event.data.urls)].slice(0,MAX_IMAGES);
      await Promise.allSettled(urls.map(async path=>{
        const url=new URL(path,self.registration.scope);
        if(!isPublicImage(url))return;
        const cache=await caches.open(IMAGE_CACHE);
        if(await cache.match(url.href))return;
        const response=await fetch(url.href);
        await cacheImage(url.href,response);
      }));
      event.source?.postMessage({type:'OFFLINE_READY'});
    })());
  }
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  const url=new URL(request.url),base=new URL(self.registration.scope);
  // Never intercept POSTs, external sites, API routes, backups, or private files.
  if(request.method!=='GET' || url.origin!==base.origin || !url.pathname.startsWith(base.pathname))return;
  const relative=url.pathname.slice(base.pathname.length);
  if(relative.startsWith('api/') || relative.split('/').some(part=>part.startsWith('.')))return;
  const navigation=request.mode==='navigate' && (relative==='' || relative==='index.html');
  if(navigation) {
    event.respondWith((async()=>{
      try {
        const response=await fetch(request);
        if(response.ok)return response;
      } catch {}
      const cached=await (await caches.open(SHELL_CACHE)).match(new URL('./index.html',base).href);
      return cached || new Response('FitCheck is not available offline yet. Connect once and reopen it.',{status:503,headers:{'Content-Type':'text/plain'}});
    })());
    return;
  }
  if(shellPaths.has(url.pathname)) {
    event.respondWith((async()=>{
      const cached=await (await caches.open(SHELL_CACHE)).match(request);
      return cached || fetch(request);
    })());
    return;
  }
  if(isPublicImage(url)) {
    event.respondWith((async()=>{
      const cached=await (await caches.open(IMAGE_CACHE)).match(request);
      if(cached)return cached;
      const response=await fetch(request);
      event.waitUntil(cacheImage(request,response.clone()).catch(()=>{}));
      return response;
    })());
  }
});
