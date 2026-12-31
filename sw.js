// Keep authenticated pages, documents and API responses out of shared caches.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.mode==='navigate' && u.origin===self.location.origin && u.href.split(/[?#]/)[0]===self.registration.scope){
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="id"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SIMPEL SPPG</title><body style="font:16px system-ui;background:#f4f6f8;color:#102b46;padding:32px"><h1>SIMPEL SPPG</h1><p>Anda sedang offline. Sambungkan internet untuk membuka dan menyimpan data dapur.</p><button onclick="location.reload()">Coba lagi</button></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
 }
});
