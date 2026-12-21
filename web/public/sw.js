// PremSetu's service worker. It does one thing: when a page cannot load because the phone has no
// internet, it shows a small "You are offline" page instead of the browser's error. It caches
// nothing else and never serves an old copy of a real page, so members always see fresh data.
// The offline page is saved signed out, so a shared phone never shows the last person's menu.
const CACHE = "ps-offline-v2";
const OFFLINE = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(new Request(OFFLINE, { cache: "reload", credentials: "omit" }))));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE).then((r) => r || Response.error())));
});
