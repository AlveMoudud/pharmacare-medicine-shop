// The build injects the exact versioned list of public app assets.
// No transaction or prescription content is placed in Cache Storage.
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(paths);
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("pharmacare-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const r = event.request,
    u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin) return;
  if (r.mode === "navigate" && u.pathname === "/") {
    event.respondWith(
      fetch(r).catch(() =>
        caches.open(cacheName).then((c) => c.match("/", { ignoreVary: true })),
      ),
    );
  } else if (paths.includes(u.pathname) && !u.search) {
    event.respondWith(
      caches
        .open(cacheName)
        .then(
          async (c) => (await c.match(r, { ignoreVary: true })) || fetch(r),
        ),
    );
  }
});
