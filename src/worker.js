/* global entries, release */
const prefix = "memories-v1-";
const current = prefix + release;

// Cache.addAll commits atomically. Reject a partial or mixed release.
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current);
      try {
        await cache.addAll(
          entries.map(
            ([path, integrity]) =>
              new Request(path, {
                cache: "reload",
                integrity,
                credentials: "same-origin",
              }),
          ),
        );
      } catch (error) {
        await caches.delete(current);
        throw error;
      }
    })(),
  );
});
self.addEventListener("message", (event) => {
  if (event.data === "ACTIVATE_MEMORIES") event.waitUntil(self.skipWaiting());
});
// Older open tabs may still request the previous release's lazy bundles.
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter(
        (k) => k.startsWith(prefix) && k !== current,
      );
      await Promise.all(old.slice(0, -1).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    url.origin !== location.origin ||
    request.method !== "GET" ||
    url.pathname === "/sw.js"
  )
    return;
  const path = url.pathname === "/index.html" ? "/" : url.pathname;
  event.respondWith(
    (async () => {
      const match = await caches.match(path, {
        cacheName: current,
        ignoreVary: true,
      });
      if (match) return match;
      if (path.startsWith("/assets/")) {
        for (const key of await caches.keys()) {
          if (key !== current && key.startsWith(prefix)) {
            const prior = await caches.match(path, {
              cacheName: key,
              ignoreVary: true,
            });
            if (prior) return prior;
          }
        }
      }
      return fetch(request);
    })(),
  );
});
