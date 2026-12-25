// Offline cache for Outer Rim Trivia. Bump VERSION on every deploy so players get the new build.
const VERSION = "ort-v5";
const CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "favicon.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET") return;
  // network first for the page so updates show quickly, cache first for everything else
  if (req.mode === "navigate") {
    // network first so updates show quickly; only the home page is cached; on a weak signal show the cached home page after 4 s
    const home = /\/(index\.html)?$/.test(new URL(req.url).pathname);
    const net = fetch(req).then((r) => { if (r.ok && home) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put("index.html", copy)); } return r; });
    const slow = new Promise((res) => setTimeout(() => (home ? caches.match("index.html") : Promise.resolve(null)).then((hit) => hit && res(hit)), 4000));
    e.respondWith(Promise.race([net, slow]).catch(() => home ? caches.match("index.html") : caches.match(req).then((hit) => hit || caches.match("index.html"))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if ((r.ok || r.type === "opaque") && (req.url.startsWith(self.location.origin) || req.url.includes("fonts.g"))) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return r; })));
});
