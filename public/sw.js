/* Hand-written service worker (no PWA plugin, by design).
 * Strategy:
 *  - precache: offline page
 *  - HTML navigations: network-first, fall back to cached copy, then /offline
 *    (so plan, venues and accommodation keep working with weak signal at the venue)
 *  - /_next/static/*, /icons/*, /media/thumbs/*: cache-first (immutable)
 *  - never cached: /admin*, /api/*, /g/*, /w/*, /ekipa/*, /dj/* (secret links),
 *    non-GET requests, /media/display|originals
 * Bump VERSION on any change to this file's caching logic.
 * TODO(pwa): verify in production build; add app-shell routes to PRECACHE if useful.
 */
const VERSION = "v3";
const PAGES = `pages-${VERSION}`;
const STATIC = `static-${VERSION}`;
const PRECACHE = ["/offline"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGES)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== PAGES && k !== STATIC)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const p = url.pathname;
  if (
    p.startsWith("/admin") ||
    p.startsWith("/api/") ||
    p.startsWith("/g/") ||
    p.startsWith("/w/") ||
    p.startsWith("/ekipa/") ||
    p.startsWith("/dj/")
  )
    return;

  if (
    p.startsWith("/_next/static/") ||
    p.startsWith("/icons/") ||
    p.startsWith("/media/thumbs/")
  ) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
  }
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) (await caches.open(STATIC)).put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic")
      cache.put(request, response.clone());
    return response;
  } catch {
    return (
      (await cache.match(request)) ??
      (await cache.match("/offline")) ??
      Response.error()
    );
  }
}
