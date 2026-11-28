/*
 * Service worker : l'appli fonctionne hors-ligne (salle sans réseau).
 * Stratégie : on sert le cache tout de suite, et on le met à jour en
 * arrière-plan quand le réseau est là. Après une mise à jour du site,
 * la nouvelle version s'affiche à l'ouverture suivante.
 * Pense à changer VERSION à chaque mise en ligne.
 */
const VERSION = "renfo-v1";
const ASSETS = [
  "./",
  "index.html",
  "css/style.css",
  "js/program.js",
  "js/store.js",
  "js/app.js",
  "manifest.webmanifest",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(VERSION).then((cache) =>
      cache.match(req, { ignoreSearch: true }).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })
    )
  );
});
