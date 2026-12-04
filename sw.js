/* Slovo – praca bez internetu: wszystkie pliki aplikacji w pamięci podręcznej */
const CACHE="rosyjski-11c259bd3c",FILES=["./", "BadScript-Regular.ttf", "MarckScript-Regular.ttf", "PT_Sans-Web-Bold.ttf", "PT_Sans-Web-Regular.ttf", "akcenty.js", "app.js", "apple-touch-icon.png", "audio-1-michael.mp3", "audio-2-german.mp3", "audio-3-banderas.mp3", "audio-4-warhol.mp3", "audio-5-banksy.mp3", "bg-brzozy-t.webp", "bg-brzozy.webp", "bg-cyr-t.webp", "bg-cyr.webp", "bg-mapa-t.webp", "bg-mapa.webp", "bg-mgla-t.webp", "bg-mgla.webp", "bg-miasto-t.webp", "bg-miasto.webp", "bg-zorza-t.webp", "bg-zorza.webp", "czasowniki.js", "czeste.js", "dyktando.js", "ekonomia.js", "gramatyka.js", "icon-192.png", "icon-512.png", "icon-maskable.png", "imieslowy.js", "index.html", "kleski.js", "krotka.js", "kultura.js", "lektor.js", "liczebniki.js", "manifest.webmanifest", "pismo.js", "polityka-prywatnosci.html", "powiadomienia.js", "przymiotniki.js", "reguly.js", "rozkazujacy.js", "rzeczowniki.js", "sad.js", "slownik.js", "typing.js", "umiem.js", "warunki.html", "wybory.js", "zadania.js", "zaimki.js", "zodiak.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* Safari pyta o nagrania kawałkami (nagłówek Range) – odpowiadamy wycinkiem z pamięci (206) */
function part(req,r){const m=/bytes=(\d*)-(\d*)/.exec(req.headers.get("range")||"");if(!m)return r;
  return r.arrayBuffer().then(buf=>{const n=buf.byteLength;let a=m[1]===""?Math.max(0,n-(+m[2]||0)):+m[1],b=m[1]!==""&&m[2]!==""?Math.min(+m[2],n-1):n-1;
    if(a>=n||a>b)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+n}});
    return new Response(buf.slice(a,b+1),{status:206,statusText:"Partial Content",headers:{"Content-Type":r.headers.get("Content-Type")||"audio/mpeg","Content-Range":"bytes "+a+"-"+b+"/"+n,"Content-Length":String(b-a+1),"Accept-Ranges":"bytes"}})})}
/* strona i skrypty: najpierw internet (zawsze najnowsza wersja), bez internetu – z pamięci; nagrania, czcionki, ikony – z pamięci */
const fresh=u=>/(\/|\.html|\.js|\.webmanifest)$/.test(new URL(u).pathname);
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==self.location.origin)return;
  if(fresh(e.request.url)&&!e.request.headers.has("range")){
    e.respondWith(fetch(e.request,{cache:"no-store"}).then(r=>{if(r&&r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c)).catch(()=>{})}return r})
      .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match("index.html"))));return}
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r?(e.request.headers.has("range")?part(e.request,r):r):fetch(e.request).catch(()=>caches.match("index.html"))))});
