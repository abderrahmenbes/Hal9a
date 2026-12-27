const V="halaqa-v1";
const CORE=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
 const r=e.request;if(r.method!=="GET")return;
 const u=new URL(r.url);
 const mine=u.origin===location.origin;
 const lib=u.href.indexOf("@supabase/supabase-js")>-1;
 if(!mine&&!lib)return;
 e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(V).then(c=>c.put(r,cp)).catch(()=>{});return res}).catch(()=>caches.match(r).then(m=>m||(mine?caches.match("index.html"):Response.error()))))});

/* إشعارات ولي الأمر */
self.addEventListener("push",e=>{let d={};try{d=e.data.json()}catch(x){}
 e.waitUntil(self.registration.showNotification(d.title||"حلقة القرآن",{body:d.body||"",icon:"icon-192.png",badge:"icon-192.png",tag:d.tag,dir:"rtl",lang:"ar"}))});
self.addEventListener("notificationclick",e=>{e.notification.close();
 e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(L=>{const w=L.find(c=>c.url.indexOf("parent.html")>-1);return w?w.focus():self.clients.openWindow("parent.html")}))});
