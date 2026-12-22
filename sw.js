const CACHE = "month-v16";
const SHELL = [
  "./", "./index.html", "./login.html", "./styles.css", "./app.js",
  "./manifest.json", "./icon.svg", "./favicon.svg",
  "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png",
];
const LOGIN_URL = new URL("./login.html", self.location.href).href;

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);

  // Cross-origin requests (the Cloudflare API on workers.dev) are NOT
  // intercepted — they go straight to the network.
  if (url.origin !== self.location.origin) return;

  // Page navigations: network-first, so the password gate always applies
  // (a cached app shell must never bypass login after logout).
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((c) => c || caches.match(LOGIN_URL)))
    );
    return;
  }

  // Static assets: cache-first, refresh in background
  e.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
