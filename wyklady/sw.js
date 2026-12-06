// Działanie bez internetu: pliki aplikacji + transformers.js i silnik ONNX z jsDelivr. Modele trzyma transformers.js (Cache „transformers-cache”).
const V = "wyklady-1";
const SHELL = ["./", "index.html", "app.js", "worker.js", "manifest.webmanifest", "icon.svg", "icon-192.png",
  "lib/jspdf.umd.min.js", "lib/PT_Sans-Web-Regular.ttf", "lib/PT_Sans-Web-Bold.ttf"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys()
  .then((ks) => Promise.all(ks.filter((k) => k.startsWith("wyklady-") && k !== V && k !== V + "-cdn").map((k) => caches.delete(k))))
  .then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.origin === location.origin) {
    // najpierw sieć (świeża wersja), bez sieci – kopia
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const c = r.clone(); caches.open(V).then((ca) => ca.put(e.request, c)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  } else if (u.hostname === "cdn.jsdelivr.net") {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) { const c = r.clone(); caches.open(V + "-cdn").then((ca) => ca.put(e.request, c)); }
      return r;
    })));
  }
});
