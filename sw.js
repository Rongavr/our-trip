// Shows the saved copy at once, and refreshes it in the background when there is a network.
const NAME='trip-v17',STREETS='map-streets',SAVED='map-saved',KEEP=1500,FILES=['./','index.html','app.css','app.js','scenery.js','sheet.js','store.js','puzzle.js','clue.woff2','voice.js','pages.js','map.js','map-base.json','lib/maplibre-gl.mjs','lib/maplibre-gl-worker.mjs','trip.enc.json','manifest.json','heebo-he.woff2','heebo-la.woff2','icon-180.png'];
addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('trip-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method==='GET'&&u.hostname==='tiles.openfreemap.org'){if(e.request.cache!=='no-store')e.respondWith(streets(e,u));return};if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(NAME).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:true})||e.request.mode==='navigate'&&await c.match('./');
    const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r});if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}))});
// the saved copy of the parks has its own store, filled from the map screen and never trimmed. A weak signal gets 6 seconds, then the kept list is used
// streets seen once stay on the phone. The list of tiles is asked for each time, so an old map gives way to a new one
async function streets(e,u){const c=await caches.open(STREETS),tile=u.pathname.endsWith('.pbf');if(tile){const hit=await c.match(e.request)||await(await caches.open(SAVED)).match(u.origin+'/saved/'+u.pathname.split('/').slice(-3).join('/').replace('.pbf',''));if(hit)return hit}
  try{const r=await Promise.race([fetch(e.request),...tile?[]:[new Promise((_,no)=>setTimeout(no,6000))]]);if(r.ok){const copy=r.clone();e.waitUntil(c.put(e.request,copy).then(async()=>{if(tile&&Math.random()<.02){const k=(await c.keys()).filter(q=>q.url.endsWith('.pbf'));await Promise.all(k.slice(0,Math.max(0,k.length-KEEP)).map(q=>c.delete(q)))}}).catch(()=>{}))}return r}
  catch(x){const old=await c.match(e.request);if(old)return old;throw x}}
