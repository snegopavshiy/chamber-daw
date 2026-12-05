const C='chamber-daw-v11',A=['./','./index.html','./style.css','./debug.js','./instruments.js','./fx.js','./project.js','./engine.js','./exporters.js','./theory.js','./app.js','./helper.js','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(A.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!=C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!='GET')return;
 e.respondWith((async()=>{const c=await caches.open(C);
  try{const r=await Promise.race([fetch(e.request),new Promise((_,j)=>setTimeout(j,3000))]);if(r&&r.ok)c.put(e.request,r.clone());return r}
  catch(_){return(await c.match(e.request,{ignoreSearch:true}))||Response.error()}})())});
