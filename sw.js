// Prof de musique 2.0 – service worker : l'application s'ouvre même sans internet.
const CACHE = "pdm-v3";
const FICHIERS = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await c.addAll(FICHIERS);
      try {
        const req = new Request(CDN, { mode: "no-cors" });
        await c.put(req, await fetch(req));
      } catch (err) { /* la bibliothèque sera enregistrée à la prochaine visite */ }
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Internet d'abord (pour les mises à jour), sinon la copie enregistrée.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  const nous = url.origin === location.origin;
  if (e.request.method !== "GET" || !(nous || e.request.url === CDN)) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copie = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copie));
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html")))
  );
});
