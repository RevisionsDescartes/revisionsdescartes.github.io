/* Coquille de l'appli « Démarches », disponible hors connexion.
   Réseau d'abord (3 secondes au plus), sinon la copie en cache. Seuls les fichiers de ce dossier passent ici :
   les échanges avec GitHub (données, jeton) ne sont jamais mis en cache. */
const CACHE = 'mes-dossiers-v2';
const FICHIERS = ['./', 'style.css', 'stockage.js', 'appli.js', 'manifest.webmanifest', 'demarches-192.png', 'demarches-512.png'];
const BASE = new URL('./', self.location).pathname;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache:'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(noms => Promise.all(noms.filter(n => n.startsWith('mes-dossiers-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(BASE)) return;
  const cle = e.request.mode === 'navigate' ? BASE : u.pathname;
  const copie = () => caches.open(CACHE).then(c => c.match(cle));
  const reseau = fetch(e.request.mode === 'navigate' ? BASE : e.request, { cache:'no-cache' }).then(r => {
    if (r.ok && r.type === 'basic') { const double = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(cle, double))); }
    return r;
  });
  const attente = new Promise(r => setTimeout(r, 3000)).then(copie).then(c => c || reseau);
  e.respondWith(Promise.race([reseau.then(async r => r.ok ? r : (await copie()) || r, async x => { const c = await copie(); if (c) return c; throw x; }), attente]));
});
