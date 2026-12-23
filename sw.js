// Cache the generic app shell only. Never cache family setup/backup uploads,
// localStorage data, weather responses, calendar feeds, or summary requests.
const CACHE='academy-shell-v9';
const SHELL=['./','index.html','style.css','fonts/fonts.css','fonts/Bangers-Regular.ttf','fonts/Nunito-Variable.ttf','app.mjs','integrity.mjs','integrity-ui.mjs','integrity-coach.mjs','personal-ui.mjs','task-planning.mjs','engine.mjs','state.mjs','season.mjs','progression.mjs','matches.mjs','chronicles.mjs','manga.mjs','stages.mjs','learning.mjs','focus-timer.mjs','calendar.mjs','setup.mjs','weather.mjs','summary.mjs','parent.mjs','parent-ui.mjs','ui.mjs','drawing.mjs','school-feed.mjs','calendar-export.mjs','review/hero.mjs','review/body-art.mjs','review/accessory-art.mjs','review/hero-options.mjs','art/environments.mjs','art/environments/academy.webp','art/environments/dojo-village.webp','art/environments/cyber-city.webp','art/environments/sky-isles.webp','art/environments/star-forge.webp','manifest.webmanifest','icons/academy.svg','icons/icon-192.png','icons/icon-512.png'];
const scope=self.registration.scope;
const allowed=new Set(SHELL.map(path=>new URL(path,scope).href));
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL.map(path=>new URL(path,scope).href))));
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('academy-shell-')&&name!==CACHE)await caches.delete(name);
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!allowed.has(request.url))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{
   const response=await fetch(request);
   if(response.ok&&response.type!=='opaque')await cache.put(request,response.clone());
   return response;
  }catch(error){
   const cached=await cache.match(request);
   if(cached)return cached;
   throw error;
  }
 })());
});
