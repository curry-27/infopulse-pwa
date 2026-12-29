const cachePrefix='infopulse-public-'
const version=cachePrefix+'reader-6'
const shell=['./','./index.html','./style.css','./shop.css','./parse.js','./pwa.js','./campus.js','./app.js','./shop.js','./catalog.json','./reader.json','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png']
self.addEventListener('install',event=>event.waitUntil((async()=>{const c=await caches.open(version);await c.addAll(shell.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));await self.skipWaiting()})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(let k of await caches.keys())if(k.startsWith(cachePrefix)&&k!==version)await caches.delete(k);await self.clients.claim()})()))
self.addEventListener('fetch',event=>{
 const r=event.request
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
 const u=new URL(r.url);u.search=''
 const key=r.mode==='navigate'?self.registration.scope:u.href
 const translation=/^zh\/[a-f0-9]{24}\.json$/.test(key.slice(self.registration.scope.length))
 if(!translation&&!shell.some(x=>new URL(x,self.registration.scope).href===key))return
 event.respondWith((async()=>{
  const c=await caches.open(version)
  const old=await c.match(key)
  if(old&&!key.endsWith('reader.json'))return old
  try{
   const live=await fetch(key.endsWith('reader.json')?r:key,{cache:'no-cache'})
   if(!live.ok)throw Error()
   if(translation&&!(await live.clone().json()).body)throw Error()
   if(key.endsWith('reader.json')){
    const data=await live.clone().json()
    if(!data?.feeds||!Object.values(data.feeds).some(g=>g?.items?.length))throw Error()
   }
   try{await c.put(key,live.clone())}catch{}return live
  }catch{if(!old)return Response.error();const headers=new Headers({'Content-Type':'application/json'});headers.set('X-InfoPulse-Cache','1');return new Response(await old.arrayBuffer(),{headers})}
 })())
})
