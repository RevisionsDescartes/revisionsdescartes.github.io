/* Service worker du site coach (application installable).
   Strategie "reseau d'abord" : on sert toujours la version en ligne quand il y a du reseau,
   le cache ne sert qu'en secours hors connexion. Rien d'autre que les fichiers de coach/ n'est mis en cache.
   Les envois (POST, Web3Forms) et les autres sites ne passent pas par ici. */
var CACHE = "coach-v23";
var BASE = new URL("./", self.location).pathname; /* /coach/ */
var PRECACHE = ["./", "index.html", "revision.css", "flashcards.js", "bilan.js", "usage.js", "favicon.svg", "icon-192.png", "manifest.webmanifest"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(PRECACHE); }).catch(function () {}).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.indexOf(BASE) !== 0) return;
  e.respondWith(
    fetch(req, { cache: "no-cache" }).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === "navigate") return caches.match("index.html").then(function (x) { return x || new Response("Hors connexion.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }); });
        return new Response("", { status: 504 });
      });
    })
  );
});
