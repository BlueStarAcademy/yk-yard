/* Minimal installability worker. Network-only: do not cache game assets. */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  /* Presence of a fetch handler keeps Chromium installability without caching. */
});
