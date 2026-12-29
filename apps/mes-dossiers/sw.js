/* Coquille de l'appli « Démarches », disponible hors connexion. Seuls les fichiers de ce dossier passent ici :
   les échanges avec GitHub (données, jeton) ne sont jamais mis en cache.
   La page et le manifeste viennent du réseau d'abord (3 secondes au plus), sinon de la copie. Le reste vient de la copie.
   Chaque version forme un tout : la page demande ses fichiers avec leur numéro (« ?v=4 »), et la copie n'est remplacée qu'en entier, à l'installation.
   À chaque modification : changer le numéro ici et dans index.html. */
const VERSION = 4, CACHE = `mes-dossiers-v${VERSION}`;
const FICHIERS = ['./', `demarches.css?v=${VERSION}`, `stockage.js?v=${VERSION}`, `demarches.js?v=${VERSION}`, 'manifest.webmanifest', 'demarches-192.png', 'demarches-512.png',
  'polices/plex-sans-400.woff2', 'polices/plex-sans-600.woff2', 'polices/plex-sans-700.woff2', 'polices/plex-arabe-500.woff2'];
const BASE = new URL('./', self.location).pathname;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache:'reload' })))).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(noms => Promise.all(noms.filter(n => n.startsWith('mes-dossiers-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || !u.pathname.startsWith(BASE)) return;
  const page = e.request.mode === 'navigate', copie = () => caches.open(CACHE).then(c => c.match(page ? BASE : u.pathname + u.search));
  const reseau = () => fetch(page ? BASE : e.request, { cache:'no-cache' });
  if (!page && !u.pathname.endsWith('.webmanifest')) return e.respondWith(copie().then(c => c || reseau()));
  const direct = reseau(), attente = new Promise(r => setTimeout(r, 3000)).then(copie).then(c => c || direct);
  e.respondWith(Promise.race([direct.then(async r => r.ok ? r : (await copie()) || r, async x => { const c = await copie(); if (c) return c; throw x; }), attente]));
});
