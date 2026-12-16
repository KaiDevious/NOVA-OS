/* NOVA app-shell offline cache + Scramjet transport worker. */
const base = new URL("./", self.location.href);
const CACHE_NAME = "nova-shell-v1";
const SHELL = [
  new URL("./", base).href,
  new URL("manifest.webmanifest", base).href,
  new URL("nova-icon.svg", base).href
];
importScripts(new URL("controller/controller.sw.js", base).href);

self.addEventListener("fetch", event => {
  if (self.$scramjetController && self.$scramjetController.shouldRoute(event)) {
    event.respondWith(self.$scramjetController.route(event));
    return;
  }
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const inScope = url.pathname.startsWith(base.pathname);
  const isShellNavigation = inScope && request.mode === "navigate";
  const isShellAsset = SHELL.includes(url.href.split("?")[0]);
  if (!isShellNavigation && !isShellAsset) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const key = isShellNavigation ? base.href : request;
        await cache.put(key, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request, {ignoreSearch:true}) ||
        (isShellNavigation ? await cache.match(base.href) : null);
      if (cached) return cached;
      return new Response("NOVA is offline. Reconnect and reload to open the latest workspace.", {
        status: 503,
        headers: {"Content-Type":"text/plain; charset=utf-8"}
      });
    }
  })());
});

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(SHELL.map(async url => {
      try {
        const response = await fetch(url, {cache:"reload"});
        if (response.ok) await cache.put(url, response);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("nova-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
