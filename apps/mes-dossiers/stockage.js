/* Stockage de l'appli « Démarches ».
   Les données sont dans un seul fichier, donnees.json, d'un dépôt GitHub PRIVÉ. Rien de personnel dans ce code : il est public.
   Sur l'appareil : le jeton, une copie des données et les changements pas encore envoyés (chiffrés si un code protège l'appareil).

   donnees.json : { format, taches:{id:{…}}, organismes:{…}, pieces:{…}, journal:{…}, lettres:{…}, jalons:{…}, chiffres:{…}, textes:{…},
                    reglages:{ appli:{ titre, volets:[{ id, nom, commun }] } } }
   Chaque enregistrement relit le fichier si quelqu'un d'autre l'a changé entre-temps, puis n'y applique que les champs touchés. */
const Stockage = (() => {
  'use strict';
  const FICHIER = 'donnees.json', TOURS = 600000;
  const COLLECTIONS = ['taches', 'organismes', 'pieces', 'journal', 'lettres', 'jalons', 'chiffres', 'textes', 'reglages'];
  const CLE = { cfg:'dossiers:cfg', copie:'dossiers:copie', attente:'dossiers:attente' };

  let cfg = null;      // { depot, jeton } une fois ouvert
  let coffre = null;   // { cle, sel, tours } si un code protège l'appareil
  let base = null;     // { sha, etag, donnees } : dernière version connue de GitHub
  let attente = [];    // changements pas encore envoyés : { op, chemin, v }
  let vue = null;      // base + attente : ce que l'appli affiche
  let surDonnees = () => {}, surEtat = () => {};
  let statut = { mode:'connexion', attente:0, quand:0 };

  /* ---------- Petits outils ---------- */
  const lireLocal = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const ecrireLocal = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const octets = s => new TextEncoder().encode(s), chaine = o => new TextDecoder().decode(o);
  const versB64 = o => { let s = ''; for (let i = 0; i < o.length; i += 0x8000) s += String.fromCharCode(...o.subarray(i, i + 0x8000)); return btoa(s); };
  const deB64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const estObjet = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const enJson = d => JSON.stringify(d, null, 1) + '\n';

  /* ---------- Code d'ouverture : clé tirée du code, contenu chiffré sur l'appareil ---------- */
  async function tirerCle(code, sel, tours) {
    const brut = await crypto.subtle.importKey('raw', octets(code), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name:'PBKDF2', salt:sel, iterations:tours, hash:'SHA-256' }, brut, { name:'AES-GCM', length:256 }, false, ['encrypt', 'decrypt']);
  }
  async function nouveauCoffre(code) {
    const sel = crypto.getRandomValues(new Uint8Array(16));
    return { sel:versB64(sel), tours:TOURS, cle:await tirerCle(code, sel, TOURS) };
  }
  async function fermerBoite(objet) {
    if (!coffre) return objet;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return { iv:versB64(iv), boite:versB64(new Uint8Array(await crypto.subtle.encrypt({ name:'AES-GCM', iv }, coffre.cle, octets(JSON.stringify(objet))))) };
  }
  async function ouvrirBoite(b, cle) {
    if (!b?.boite) return b;
    return JSON.parse(chaine(new Uint8Array(await crypto.subtle.decrypt({ name:'AES-GCM', iv:deB64(b.iv) }, cle, deB64(b.boite)))));
  }

  /* Une autre fenêtre ouverte sur le même appareil peut avoir rangé des changements pas encore envoyés : on les reprend au lieu de les effacer */
  const connus = new Set(); // changements déjà pris en compte par cette fenêtre
  async function reprendre() {
    let file;
    try { file = await ouvrirBoite(lireLocal(CLE.attente), coffre?.cle); } catch (e) { return; }
    const autres = cfg && Array.isArray(file?.ops) ? file.ops.filter(o => o.n && !connus.has(o.n)) : [];
    if (!autres.length) return;
    autres.forEach(o => connus.add(o.n)); attente.push(...autres); actualiser();
  }
  /* Range tout sur l'appareil, un rangement à la fois, toujours avec le dernier état */
  let rangement = Promise.resolve();
  const ranger = () => rangement = rangement.catch(() => {}).then(async () => {
    if (!cfg) return;
    await reprendre();
    if (!cfg) return;
    const secret = await fermerBoite({ jeton:cfg.jeton }), copie = base && await fermerBoite(base), file = attente.length ? await fermerBoite({ ops:attente }) : null;
    if (!cfg) return; // déconnecté pendant le chiffrement
    ecrireLocal(CLE.cfg, { depot:cfg.depot, secret, ...(coffre ? { code:{ sel:coffre.sel, tours:coffre.tours } } : {}) });
    ecrireLocal(CLE.copie, copie); ecrireLocal(CLE.attente, file);
  });

  /* ---------- GitHub ---------- */
  async function api(chemin, { methode = 'GET', corps, etag } = {}) {
    const entetes = { Accept:'application/vnd.github+json', Authorization:`Bearer ${cfg.jeton}` };
    if (corps) entetes['Content-Type'] = 'application/json';
    if (etag) entetes['If-None-Match'] = etag;
    let r;
    try { r = await fetch(`https://api.github.com${chemin}`, { method:methode, headers:entetes, body:corps && JSON.stringify(corps), cache:'no-store', credentials:'omit', signal:AbortSignal.timeout(20000) }); }
    catch (e) { throw { code:'reseau' }; }
    if (r.status === 304) return { inchange:true };
    const j = await r.json().catch(() => ({}));
    if (r.ok) return { corps:j, etag:r.headers.get('etag') || '' };
    const freine = r.status === 429 || r.headers.get('x-ratelimit-remaining') === '0' || r.headers.get('retry-after');
    throw { code:{ 401:'jeton', 404:'introuvable', 409:'conflit', 422:'conflit', 403:freine ? 'quota' : 'droits', 429:'quota' }[r.status] || 'serveur', statut:r.status };
  }
  const url = () => `/repos/${cfg.depot}/contents/${FICHIER}`;

  function lireDonnees(brut) {
    let d;
    try { d = JSON.parse(brut); } catch (e) { throw { code:'format' }; }
    if (!estObjet(d)) throw { code:'format' };
    for (const c of COLLECTIONS) d[c] = Object.fromEntries(Object.entries(estObjet(d[c]) ? d[c] : {}).filter(([id, v]) => /^[\w.-]{1,80}$/.test(id) && id !== '__proto__' && estObjet(v)));
    return d;
  }
  async function lireDistant(etag) {
    const r = await api(url(), { etag });
    if (r.inchange) return null;
    const contenu = r.corps.content || (await api(`/repos/${cfg.depot}/git/blobs/${r.corps.sha}`)).corps.content; // au-delà de 1 Mo, le contenu est à part
    return { sha:r.corps.sha, etag:r.etag, donnees:lireDonnees(chaine(deB64(contenu))) };
  }

  /* Applique des changements sans toucher aux objets déjà distribués */
  function appliquer(donnees, ops) {
    const d = { ...donnees };
    for (const { op, chemin, v } of ops) {
      const [c, id] = chemin.split('/'), col = { ...(d[c] || {}) };
      if (op === 'set') col[id] = v;
      else if (op === 'delete') delete col[id];
      else if (col[id]) col[id] = { ...col[id], ...v }; // supprimé ailleurs entre-temps : la suppression l'emporte
      d[c] = col;
    }
    return d;
  }
  function actualiser() {
    vue = base ? appliquer(base.donnees, attente) : null;
    if (vue) surDonnees(vue);
  }

  /* ---------- Synchronisation ---------- */
  const annoncer = (mode, code = '') => { statut = { mode, code, attente:attente.length, quand:mode === 'ok' ? Date.now() : statut.quand }; surEtat(statut); };
  const remplaces = new Map(); // versions que nous venons de remplacer : GitHub peut encore les servir quelques secondes

  async function recevoir() {
    const r = await lireDistant(base?.etag);
    if (!r) return;
    if (r.sha === base?.sha) { base.etag = r.etag; return; }
    if (remplaces.get(r.sha) > Date.now() - 30000) return;
    base = r; actualiser(); await ranger();
  }
  async function envoyerLot() {
    const lot = attente.slice();
    for (let essai = 0; ; essai++) {
      if (essai || !base) base = await lireDistant();
      const donnees = appliquer(base.donnees, lot), contenu = enJson(donnees);
      if (contenu === enJson(base.donnees)) break;
      try {
        const quoi = [...new Set(lot.map(o => o.chemin))], message = `Mise à jour : ${quoi.slice(0, 3).join(', ')}${quoi.length > 3 ? ` et ${quoi.length - 3} de plus` : ''}`;
        const r = await api(url(), { methode:'PUT', corps:{ message, content:versB64(octets(contenu)), ...(base.sha ? { sha:base.sha } : {}) } });
        if (base.sha) remplaces.set(base.sha, Date.now());
        base = { sha:r.corps.content.sha, etag:'', donnees };
        break;
      } catch (e) {
        if (e.code !== 'conflit' || essai >= 5) throw e;
        await pause(250 * 2 ** essai + Math.random() * 300);
      }
    }
    attente = attente.slice(lot.length); // ce qui a été ajouté pendant l'envoi reste à envoyer
    actualiser(); await ranger();
  }
  let boucle = null, reveil = 0, echecs = 0;
  async function tourner() {
    clearTimeout(reveil);
    const session = cfg;
    try {
      do {
        if (attente.length) { annoncer('envoi'); await envoyerLot(); } else await recevoir();
      } while (attente.length && cfg === session);
      if (cfg !== session) return;
      echecs = 0; annoncer('ok');
    } catch (e) {
      if (cfg !== session) return;
      const code = e?.code || 'interne';
      annoncer(code === 'reseau' ? 'hors-ligne' : ['jeton', 'droits', 'introuvable', 'format'].includes(code) ? 'bloque' : 'attente', code);
      if (statut.mode !== 'bloque') reveil = setTimeout(synchroniser, Math.min(300000, 5000 * 2 ** echecs++));
      if (code === 'interne') console.error(e);
    }
  }
  const synchroniser = () => boucle || (cfg ? boucle = tourner().finally(() => { boucle = null; if (cfg && attente.length && statut.mode === 'ok') synchroniser(); }) : Promise.resolve());

  addEventListener('online', () => { echecs = 0; synchroniser(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { echecs = 0; synchroniser(); } });
  setInterval(() => { if (cfg && document.visibilityState === 'visible' && !attente.length && statut.mode === 'ok') synchroniser(); }, 45000);

  /* ---------- Accès aux fiches : même forme que la base de la version Claude ---------- */
  const nouvelId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  function changer(op, chemin, v) {
    const [c, id] = chemin.split('/');
    if (!vue || !COLLECTIONS.includes(c) || !id || (op === 'update' && !vue[c][id])) return Promise.reject({ code:'absent' });
    const n = nouvelId();
    connus.add(n); attente.push({ n, op, chemin, ...(v ? { v:JSON.parse(JSON.stringify(v)) } : {}) });
    actualiser();
    const range = ranger(); // enregistré sur l'appareil d'abord, envoyé ensuite
    if (statut.mode === 'bloque') annoncer('bloque', statut.code); else synchroniser();
    return range;
  }
  const doc = chemin => ({ id:chemin.split('/')[1], path:chemin, set:v => changer('set', chemin, v), update:v => changer('update', chemin, v), delete:() => changer('delete', chemin) });
  const db = { doc, collection:c => ({ path:c, doc:id => doc(`${c}/${id || nouvelId()}`) }) };

  /* ---------- Ouvrir, connecter, protéger, oublier ---------- */
  const situation = () => { const c = lireLocal(CLE.cfg); return !c?.depot ? 'vierge' : c.code ? 'verrouille' : 'pret'; };
  async function ouvrir(code) { // faux si le code n'est pas le bon
    const c = lireLocal(CLE.cfg);
    if (!c?.depot) return false;
    let nouveau = null, secret, copie, file;
    try {
      if (c.code) nouveau = { ...c.code, cle:await tirerCle(code, deB64(c.code.sel), c.code.tours) };
      secret = await ouvrirBoite(c.secret, nouveau?.cle);
    } catch (e) { return false; }
    try { copie = await ouvrirBoite(lireLocal(CLE.copie), nouveau?.cle); } catch (e) { copie = null; }
    try { file = await ouvrirBoite(lireLocal(CLE.attente), nouveau?.cle); } catch (e) { file = null; }
    coffre = nouveau; cfg = { depot:c.depot, jeton:secret.jeton };
    base = copie?.donnees ? copie : null; attente = Array.isArray(file?.ops) ? file.ops : [];
    attente.forEach(o => o.n && connus.add(o.n));
    return true;
  }
  /* Vérifie l'accès au dépôt, refuse un dépôt public, garde les changements en attente. Rend « pret » ou « vide ». */
  async function connecter({ depot, jeton, code }) {
    depot = depot.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/(\.git)?\/*$/, '');
    jeton = jeton.replace(/\s+/g, '');
    if (!/^[\w.-]+\/[\w.-]+$/.test(depot)) throw { code:'nom' };
    if (/^gh[a-z]_/.test(jeton)) throw { code:'ancien' };
    if (!jeton) throw { code:'sans-jeton' };
    const avant = cfg, change = avant && avant.depot !== depot;
    cfg = { depot, jeton };
    let recu = null;
    try {
      if ((await api(`/repos/${depot}`)).corps.private !== true) throw { code:'public' };
      try { recu = await lireDistant(); } catch (e) { if (e.code !== 'introuvable') throw e; }
    } catch (e) { cfg = avant; throw e; }
    base = recu; if (change) attente = [];
    if (code !== undefined) coffre = code ? await nouveauCoffre(code) : null;
    await ranger();
    return recu ? 'pret' : 'vide';
  }
  /* Premier fichier du dépôt : un export, ou des dossiers vides */
  async function importer(brut) {
    const donnees = lireDonnees(brut), n = COLLECTIONS.filter(c => c !== 'reglages').reduce((t, c) => t + Object.keys(donnees[c]).length, 0);
    const r = await api(url(), { methode:'PUT', corps:{ message:'Premier import', content:versB64(octets(enJson({ format:1, ...donnees }))), ...(base?.sha ? { sha:base.sha } : {}) } });
    base = { sha:r.corps.content.sha, etag:'', donnees:{ format:1, ...donnees } }; attente = [];
    actualiser(); await ranger();
    return n;
  }
  async function changerCode(code) { coffre = code ? await nouveauCoffre(code) : null; await ranger(); }
  const fermer = () => { clearTimeout(reveil); cfg = coffre = base = vue = null; attente = []; statut = { mode:'connexion', attente:0, quand:0 }; };
  async function verrouiller() { await ranger(); fermer(); }
  function oublier() { fermer(); Object.values(CLE).forEach(k => ecrireLocal(k, null)); }

  return {
    COLLECTIONS, db, situation, ouvrir, connecter, importer, changerCode, verrouiller, oublier, synchroniser,
    lancer(donnees, etat) { surDonnees = donnees; surEtat = etat; actualiser(); surEtat(statut); return synchroniser(); },
    exporter: () => enJson(vue || {}),
    infos: () => ({ depot:cfg?.depot || lireLocal(CLE.cfg)?.depot || '', protege:!!coffre, ...statut, attente:attente.length }),
  };
})();
