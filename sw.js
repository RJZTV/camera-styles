// keeps a copy of the app so it opens without internet
const CACHE = "camera-styles";
const FILES = ["./", "manifest.json", "icon-192.png", "icon-512.png"];
const HANDS = ["https://cdn.jsdelivr.net/npm/@mediapipe/", "https://storage.googleapis.com/mediapipe-models/"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

async function fetchAndKeep(request) {
  const response = await fetch(request);
  if (response.ok || response.type === "opaque") (await caches.open(CACHE)).put(request, response.clone());
  return response;
}
self.addEventListener("fetch", event => {
  const { request } = event, url = request.url;
  if (request.method !== "GET") return;
  if (url.startsWith(self.registration.scope)) {
    // the app itself: the newest from the internet, the kept copy when there is none
    event.respondWith(fetchAndKeep(request).catch(async () => await caches.match(request, { ignoreSearch: true }) || Response.error()));
  } else if (HANDS.some(start => url.startsWith(start))) {
    // hand recognition: large and rarely changes, so the kept copy first and refresh it behind
    const fresh = fetchAndKeep(request);
    event.waitUntil(fresh.catch(() => {}));
    event.respondWith(caches.match(request).then(kept => kept || fresh));
  }
});
