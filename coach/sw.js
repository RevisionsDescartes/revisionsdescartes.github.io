/* Service worker du site coach (application installable).
   Strategie "reseau d'abord" : on sert toujours la version en ligne quand il y a du reseau,
   le cache ne sert qu'en secours hors connexion. Rien d'autre que les fichiers de coach/ n'est mis en cache.
   Les envois (POST, Web3Forms) et les autres sites ne passent pas par ici. */
var CACHE = "coach-v90";
var BASE = new URL("./", self.location).pathname; /* /coach/ */
var PARTAGE = "coach-partage"; /* fichiers recus par le partage Android, lus puis effaces par depot.html */
var PRECACHE = ["./", "index.html", "revision.css", "flashcards.js", "bilan.js", "usage.js", "examen.js", "erreurs.js", "reprise.js", "favicon.svg", "icon-192.png", "manifest.webmanifest"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(PRECACHE); }).catch(function () {}).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== PARTAGE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  /* Partage Android vers Coach (share_target du manifest) : Chrome envoie un POST vers depot.html.
     Le site est statique : on garde les fichiers dans le cache PARTAGE et on ouvre depot.html?partage=1. */
  if (req.method === "POST" && new URL(req.url).pathname === BASE + "depot.html") {
    e.respondWith(recevoirPartage(req));
    return;
  }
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

function recevoirPartage(req) {
  return req.formData().then(function (fd) {
    return caches.delete(PARTAGE).then(function () { return caches.open(PARTAGE); }).then(function (c) {
      var meta = { title: fd.get("title") || "", text: fd.get("text") || "", url: fd.get("url") || "" };
      var fichiers = fd.getAll("fichiers").filter(function (f) { return f && typeof f !== "string" && f.size; });
      return Promise.all(fichiers.map(function (f, i) {
        return c.put(BASE + "partage/" + i, new Response(f, { headers: { "Content-Type": f.type || "application/octet-stream", "X-Nom": encodeURIComponent(f.name || "lecon"), "X-Ordre": String(i) } }));
      }).concat([c.put(BASE + "partage/meta", new Response(JSON.stringify(meta), { headers: { "Content-Type": "application/json" } }))]));
    });
  }).catch(function () {}).then(function () { return Response.redirect(BASE + "depot.html?partage=1", 303); });
}
