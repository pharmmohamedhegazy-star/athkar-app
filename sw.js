const CACHE_NAME = "mudhakir-app-v1";
const MEDIA_CACHE = "mudhakir-media-v1";
const CORE_ASSETS = ["./athkar_mini_app.html", "./manifest.webmanifest", "./icon.svg"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(c => c.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME && k !== MEDIA_CACHE).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

async function cacheFirstMedia(req) {
  const cache = await caches.open(MEDIA_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const resp = await fetch(req);
  if (resp && resp.ok) {
    cache.put(req, resp.clone()).catch(() => {});
  }
  return resp;
}

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // On-demand cache for audio clips and Quran page images
  if (url.pathname.includes("/audio/") ||
      url.hostname.includes("cdn.jsdelivr.net") ||
      url.hostname.includes("raw.githubusercontent.com")) {
    event.respondWith(cacheFirstMedia(req));
    return;
  }

  // Network-first for app shell so updates arrive immediately while working offline
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req).then(resp => {
        if (resp && resp.ok) {
          caches.open(CACHE_NAME).then(c => c.put(req, resp.clone())).catch(() => {});
        }
        return resp;
      }).catch(() => caches.match(req))
    );
  }
});
