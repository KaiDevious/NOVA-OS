/* NOVA Scramjet service worker. Scoped to the GitHub Pages project path. */
const base = new URL("./", self.location.href);
importScripts(new URL("controller/controller.sw.js", base).href);

self.addEventListener("fetch", event => {
  if (self.$scramjetController && self.$scramjetController.shouldRoute(event)) {
    event.respondWith(self.$scramjetController.route(event));
  }
});
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
