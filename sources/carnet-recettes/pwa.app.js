(function () {
  var BUILD = '__BUILD__';
  var D = JSON.parse(document.getElementById('data').textContent);
  var T = D.types;
  var R = [], byId = Object.create(null), tById = Object.create(null);
  T.forEach(function (t) { tById[t.id] = t; });
  var order = T.map(function (t) { return t.id; });
  function parseOrder(a) {
    var seen = Object.create(null), out = [];
    (Array.isArray(a) ? a : []).forEach(function (id) { if (typeof id === 'string' && tById[id] && !seen[id]) { seen[id] = 1; out.push(id); } });
    T.forEach(function (t) {
      if (seen[t.id]) return;
      // un type ajouté plus tard se place derrière son voisin habituel, sinon avant « À classer »
      var ti = T.indexOf(t), at = -1, k;
      for (k = ti - 1; k >= 0 && at < 0; k--) at = out.indexOf(T[k].id) >= 0 ? out.indexOf(T[k].id) + 1 : -1;
      if (at < 0) { at = out.indexOf('aclasser'); }
      if (at >= 0 && t.id !== 'aclasser') out.splice(at, 0, t.id); else out.push(t.id);
    });
    return out;
  }
  function TS() { return order.map(function (id) { return tById[id]; }); }
  var MEALS = [{ id: 'dejeuner', label: 'Déjeuner', short: 'Déj.' }, { id: 'diner', label: 'Dîner', short: 'Dîn.' }];
  var mById = Object.create(null); MEALS.forEach(function (m) { mById[m.id] = m; });
  var STATUSES = [
    { id: 'essayer', label: 'À essayer', mark: 'À essayer', cls: 't-sandwichs', filter: 'À essayer' },
    { id: 'testee', label: 'Testée', mark: '✓', cls: 't-salades', filter: 'Testées' },
    { id: 'favorite', label: 'Favorite', mark: '★', cls: 't-dejeuner', filter: '★ Favorites' }
  ];
  var sById = Object.create(null); STATUSES.forEach(function (x) { sById[x.id] = x; });
  function cleanStatus(x) { return sById[x] ? x : ''; }
  var RESERVED = { 'a-traiter': 1, 'a-completer': 1, 'recherche': 1, 'partage': 1, 'repas': 1, 'accueil': 1, 'a-identifier': 1, 'ajouter': 1, 'modifier': 1, 'reglages': 1 };
  var view = document.getElementById('view');
  var firstRoute = true;
  var formActive = false;
  function nk(u) { try { return new URL(u).href; } catch (e) { return ''; } }   // clé de comparaison d'un lien
  var ALLP = [], PBY = Object.create(null);
  D.pendingYt.forEach(function (r, i) { ALLP.push({ id: 'Y' + (i + 1), grp: 'YouTube', date: r.date, url: r.url, key: nk(r.url), note: r.note || '', src: 'YouTube', btn: 'Voir la vidéo ↗' }); });
  (function () { var k = 0; Object.keys(D.pendingFb).sort().forEach(function (y) { D.pendingFb[y].forEach(function (r) { k += 1; ALLP.push({ id: 'F' + k, grp: 'Facebook ' + y, date: r.date, url: r.url, key: nk(r.url), note: '', src: 'Facebook', btn: 'Voir le reel ↗' }); }); }); })();
  ALLP.forEach(function (p) { PBY[p.id] = p; });
  var dismissed = [];
  function cleanDismissed(a) {
    var seen = Object.create(null), out = [];
    (Array.isArray(a) ? a : []).forEach(function (u) { var k = typeof u === 'string' ? nk(u) : ''; if (k && !seen[k] && out.length < 3000) { seen[k] = 1; out.push(k); } });
    return out;
  }
  function pendingList() {
    var used = Object.create(null);
    R.forEach(function (r) { if (r.url) used[nk(r.url)] = 1; });
    dismissed.forEach(function (k) { used[k] = 1; });
    return ALLP.filter(function (p) { return !used[p.key]; });
  }
  var LEVELS = {
    complete: ['Liste complète', true],
    partial: ['Liste partielle', false],
    title: ['Déduit du titre', false],
    none: ['Ingrédients inconnus', false],
    user: ['Saisie dans le carnet', true]
  };

  /* Illustrations : formes simples, couleurs héritées du type (voir .themed) */
  var ICONS = {
    plats: '<circle class="b" cx="32" cy="32" r="17"/><circle class="w" cx="32" cy="32" r="11"/><circle class="a" cx="32" cy="32" r="5.5"/>' +
      '<path class="s" d="M6 10v11a4 4 0 0 0 8 0V10M10 10v44"/><path class="s" d="M58 10c-5 4-6 12-6 20h6M58 10v44"/>',
    accomp: '<path class="b" d="M12 31c2-13 10-20 20-20s18 7 20 20z"/><path class="a" d="M6 31h52c0 14-11 25-26 25S6 45 6 31z"/>' +
      '<circle class="w" cx="23" cy="22" r="1.9"/><circle class="w" cx="33" cy="17" r="1.9"/><circle class="w" cx="41" cy="24" r="1.9"/><circle class="w" cx="31" cy="26" r="1.9"/>',
    'petit-dej': '<ellipse class="b" cx="32" cy="53" rx="27" ry="6"/><rect class="a" x="12" y="41" width="40" height="9" rx="4.5"/>' +
      '<rect class="a" x="14" y="31" width="36" height="8" rx="4"/><rect class="a" x="16" y="22" width="32" height="8" rx="4"/>' +
      '<rect class="b" x="26" y="11" width="12" height="8" rx="2.5"/>',
    salades: '<circle class="b" cx="19" cy="30" r="10"/><circle class="b" cx="32" cy="23" r="12"/><circle class="b" cx="46" cy="30" r="10"/>' +
      '<circle class="a" cx="26" cy="22" r="4.5"/><circle class="a" cx="41" cy="27" r="4"/><circle class="a" cx="20" cy="33" r="3.5"/>' +
      '<path class="a" d="M6 36h52c0 13-11 21-26 21S6 49 6 36z"/>',
    soupes: '<path class="s" d="M22 24c-4-4 4-7 0-12M32 24c-4-4 4-7 0-12M42 24c-4-4 4-7 0-12"/>' +
      '<path class="a" d="M6 33h52c0 14-11 24-26 24S6 47 6 33z"/><ellipse class="b" cx="32" cy="33" rx="26" ry="4.5"/>',
    tajines: '<path class="a" d="M32 10c3 0 4 3 5 7l15 24H12l15-24c1-4 2-7 5-7z"/><circle class="b" cx="32" cy="8.5" r="3.5"/>' +
      '<path class="w" d="M19 33h26l1.6 3.2H17.4z"/><path class="b" d="M8 43h48c0 7-5 12-11 12H19c-6 0-11-5-11-12z"/>',
    sandwichs: '<path class="a" d="M8 28c0-10 10-17 24-17s24 7 24 17z"/>' +
      '<ellipse class="w" cx="22" cy="20" rx="2.2" ry="1.3"/><ellipse class="w" cx="32" cy="16.5" rx="2.2" ry="1.3"/><ellipse class="w" cx="43" cy="20.5" rx="2.2" ry="1.3"/>' +
      '<path class="b" d="M6 31c4 5 8-3 13 0s8-3 13 0 8-3 13 0 8-3 13 0v4H6z"/>' +
      '<rect class="a" x="8" y="38" width="48" height="5" rx="2.5"/><path class="a" d="M8 46h48c0 6-4 9-9 9H17c-5 0-9-3-9-9z"/>',
    snacks: '<circle class="b" cx="20" cy="25" r="8"/><circle class="b" cx="32" cy="18" r="9"/><circle class="b" cx="44" cy="25" r="8"/>' +
      '<circle class="b" cx="26" cy="29" r="7"/><circle class="b" cx="38" cy="29" r="7"/>' +
      '<path class="a" d="M14 32h36l-4 25H18z"/><path class="sw" d="M25 35l1.2 19M32 35v19M39 35l-1.2 19"/>',
    desserts: '<path class="a" d="M19 34h26L32 60z"/><path class="sw" d="M24 39l11 12M40 37L28 51"/>' +
      '<circle class="b" cx="32" cy="22" r="14"/><rect class="a" x="15" y="31" width="34" height="6" rx="3"/><circle class="a" cx="32" cy="7" r="4"/>',
    sauces: '<rect class="b" x="21" y="27" width="22" height="31" rx="7"/><rect class="b" x="27" y="15" width="10" height="14" rx="2"/><rect class="a" x="25" y="6" width="14" height="9" rx="2.5"/>' +
      '<rect class="w" x="26" y="36" width="12" height="13" rx="2.5"/>',
    gateaux: '<rect class="a" x="8" y="52" width="48" height="5" rx="2.5"/><rect class="b" x="13" y="31" width="38" height="22" rx="4"/>' +
      '<path class="a" d="M13 35q5 8 9.5 0t9.5 0 9.5 0 9.5 0V33a4 4 0 0 0-4-4H17a4 4 0 0 0-4 4z"/><rect class="a" x="30" y="14" width="4" height="13" rx="1.5"/><circle class="a" cx="32" cy="9" r="3.4"/>',
    brico: '<rect class="a" x="22" y="20" width="10" height="42" rx="5" transform="rotate(45 27 41)"/><circle class="a" cx="43" cy="21" r="14"/>' +
      '<rect class="w" x="43" y="6" width="9" height="15" rx="2" transform="rotate(45 43 21)"/><circle class="b" cx="18" cy="46" r="2.6"/>',
    aclasser: '<circle class="b" cx="32" cy="32" r="24"/><path class="s" d="M24 26c0-5 3.5-8 8-8s8 3 8 8c0 6-8 6-8 12"/><circle class="a" cx="32" cy="46" r="2.8"/>',
    dejeuner: '<circle class="a" cx="32" cy="32" r="12"/><circle class="b" cx="32" cy="32" r="7"/><path class="s" d="M32 6v8M32 50v8M6 32h8M50 32h8M13.6 13.6l5.7 5.7M44.7 44.7l5.7 5.7M13.6 50.4l5.7-5.7M44.7 19.3l5.7-5.7"/>',
    diner: '<path class="a" d="M40 8A24 24 0 1 0 56 40 19 19 0 0 1 40 8z"/><circle class="b" cx="49" cy="15" r="3"/><circle class="b" cx="56" cy="27" r="2"/>',
    loupe: '<circle class="b" cx="27" cy="27" r="17"/><circle class="w" cx="27" cy="27" r="10"/><path class="s" style="stroke-width:5" d="M40 40l15 15"/>'
  };

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }
  function fmt(iso) {
    if (!iso) return '';
    try { var d = new Date(iso + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return ''; }
  }
  function soft(label) { return label.replace('Accompagnements', 'Accompagne­ments'); }
  function recipesOf(typeId) { return R.filter(function (r) { return r.type === typeId; }); }
  var TIPTYPES = { brico: 1 };   // types qui ne sont pas des plats : ni repas, ni ingrédients à compléter
  function isTip(r) { return !!TIPTYPES[r.type]; }
  function unitOf(typeId) { return TIPTYPES[typeId] ? ['astuce', 'astuces'] : ['recette', 'recettes']; }
  var AUTO_MEAL = { soupes: 'diner' };   // règle : toute soupe est au dîner, sans rien cocher
  function mealsOf(r) {
    if (TIPTYPES[r.type]) return [];
    var a = r.meals, f = AUTO_MEAL[r.type];
    return (f && a.indexOf(f) < 0) ? cleanMeals(a.concat(f)) : a;
  }
  function incompleteWhy(r) {
    if (TIPTYPES[r.type]) return '';
    if (r.lvl === 'partial' || r.lvl === 'title' || r.lvl === 'none') return (LEVELS[r.lvl] || LEVELS.none)[0];
    return r.ing.length ? '' : 'Aucun ingrédient renseigné';
  }
  function fold(x) { return (x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae'); }
  function searchWords(q) { return fold(q).split(/[^a-z0-9]+/).filter(Boolean); }
  function searchRecipes(q) {
    var words = searchWords(q), out = [];
    if (!words.length) return null;
    R.forEach(function (r) {
      var name = fold(r.name);
      var rest = fold([r.sum, r.ing.join(' '), tById[r.type].label, r.cook, r.src, r.status ? sById[r.status].label : '',
        mealsOf(r).map(function (m) { return mById[m].label; }).join(' '), r.tips.join(' ')].join(' '));
      var score = 0, all = true;
      words.forEach(function (w) { if (name.indexOf(w) >= 0) score += 3; else if (rest.indexOf(w) >= 0) score += 1; else all = false; });
      if (all) out.push({ r: r, score: score });
    });
    out.sort(function (a, b) { return b.score - a.score || a.r.name.localeCompare(b.r.name, 'fr'); });
    return out.map(function (x) { return x.r; });
  }
  var searchQ = '', fstat = '';
  function todoCounts() {
    var recs = {}, aclasser = 0, sans = 0, compl = 0;
    R.forEach(function (r) {
      var a = r.type === 'aclasser', b = !mealsOf(r).length && !isTip(r), c = !!incompleteWhy(r);
      if (a) aclasser++; if (b) sans++; if (c) compl++;
      if (a || c) recs[r.id] = 1;   // « Sans repas » n'entre pas dans le total : Petit-déjeuner, Snacks et Desserts y restent par choix
    });
    return { links: pendingList().length, aclasser: aclasser, sans: sans, compl: compl, recipes: Object.keys(recs).length };
  }
  function recipesOfMeal(mealId) { return R.filter(function (r) { var m = mealsOf(r); return mealId === 'sans' ? (!m.length && !isTip(r)) : m.indexOf(mealId) >= 0; }); }
  function link(href, cls, text) { var a = el('a', cls, text); a.href = href; return a; }
  function ext(href, cls, text) { var a = link(href, cls, text); a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
  function back(href, label) { return link(href, 'back', '‹ ' + label); }
  function icon(id, cls) {
    var s = el('span', 'ic-box' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = '<svg class="ic" viewBox="0 0 64 64" focusable="false">' + (ICONS[id] || ICONS.aclasser) + '</svg>';
    return s;
  }
  function tcls(typeId) { return 't-' + (tById[typeId] ? typeId : 'aclasser'); }

  /* ---- Stockage local (réglages, copie hors ligne) ---- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  var DEFAULT_REPO = 'RevisionsDescartes/carnet-recettes', FILE = 'recettes.json', BRANCH = 'main';
  var REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
  var cfg = { repo: DEFAULT_REPO, token: '' };
  try {
    var c0 = JSON.parse(lsGet('carnet:cfg') || '{}');
    if (typeof c0.repo === 'string' && REPO_RE.test(c0.repo)) cfg.repo = c0.repo;
    if (typeof c0.token === 'string') cfg.token = c0.token.trim();
    if (typeof c0.yt === 'string' && /^[A-Za-z0-9_-]{20,60}$/.test(c0.yt.trim())) cfg.yt = c0.yt.trim();   // clé API YouTube, gardée sur cet appareil
  } catch (e) {}
  function saveCfg() { lsSet('carnet:cfg', JSON.stringify(cfg)); }
  function canEdit() { return !!cfg.token; }
  var sync = 'idle';   // idle | ok | offline | missing

  /* ---- Recettes : validation (les données viennent d'un dépôt public, donc non fiables) ---- */
  function str(x, n) { return typeof x === 'string' ? x.trim().slice(0, n) : ''; }
  function cleanList(a, max, n) {
    if (!Array.isArray(a)) return [];
    return a.filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, max).map(function (x) { return x.trim().slice(0, n); });
  }
  function cleanUrl(u) {
    if (typeof u !== 'string' || !u) return '';
    try { var x = new URL(u); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : ''; } catch (e) { return ''; }
  }
  function cleanMeals(a) {
    var out = [];
    if (Array.isArray(a)) MEALS.forEach(function (m) { if (a.indexOf(m.id) >= 0) out.push(m.id); });
    return out;
  }
  // Associations (« Se marie avec ») : identifiants d'autres fiches. Le lien est enregistré d'un seul côté et affiché des deux.
  function cleanPairs(a, selfId) {
    var seen = Object.create(null), out = [];
    (Array.isArray(a) ? a : []).forEach(function (x) {
      if (typeof x === 'string' && /^[a-z0-9][a-z0-9-]{1,59}$/.test(x) && x !== selfId && !seen[x] && out.length < 40) { seen[x] = 1; out.push(x); }
    });
    return out;
  }
  function partnersOf(r) {
    var seen = Object.create(null), out = [];
    function add(x) { if (x && x.id !== r.id && !seen[x.id]) { seen[x.id] = 1; out.push(x); } }
    r.pairs.forEach(function (id) { add(byId[id]); });
    R.forEach(function (x) { if (x.pairs.indexOf(r.id) >= 0) add(x); });
    return out;
  }
  function applyPair(list, op) {
    var a = op.pair[0], b = op.pair[1], A = null, B = null;
    var out = list.map(function (r) { var c = {}; Object.keys(r).forEach(function (k) { c[k] = r[k]; }); c.pairs = r.pairs.slice(); if (c.id === a) A = c; if (c.id === b) B = c; return c; });
    if (!A || !B || a === b) throw new Error('invalide');
    A.pairs = A.pairs.filter(function (x) { return x !== b; }); B.pairs = B.pairs.filter(function (x) { return x !== a; });
    if (op.on) A.pairs.push(b);
    return out;
  }
  // Plusieurs associations d'une même fiche en un seul enregistrement : { id, add: [ids], del: [ids] }
  function applyPairs(list, ch) {
    var by = Object.create(null);
    var out = list.map(function (r) { var c = {}; Object.keys(r).forEach(function (k) { c[k] = r[k]; }); c.pairs = r.pairs.slice(); by[c.id] = c; return c; });
    var A = by[ch.id]; if (!A) throw new Error('invalide');
    function unlink(b) { A.pairs = A.pairs.filter(function (x) { return x !== b; }); if (by[b]) by[b].pairs = by[b].pairs.filter(function (x) { return x !== A.id; }); }
    cleanPairs(ch.del, A.id).forEach(unlink);
    cleanPairs(ch.add, A.id).forEach(function (b) { if (by[b]) { unlink(b); A.pairs.push(b); } });   // une fiche retirée entre-temps est ignorée
    return out;
  }
  // Photo personnelle : seulement un fichier du dossier photos/ du dépôt (jamais une adresse extérieure)
  function cleanPhoto(v) { return (typeof v === 'string' && /^photos\/[a-z0-9][a-z0-9-]{2,80}\.jpg$/.test(v)) ? v : ''; }
  function normalize(o) {
    if (!o || typeof o !== 'object') return null;
    var id = typeof o.id === 'string' ? o.id : '';
    if (!/^[a-z0-9][a-z0-9-]{1,59}$/.test(id) || RESERVED[id] || tById[id]) return null;
    var name = str(o.name, 120); if (!name) return null;
    var ing = cleanList(o.ing, 60, 400);
    var out = {
      id: id, name: name, type: tById[o.type] ? o.type : 'aclasser',
      cook: str(o.cook, 60), servings: str(o.servings, 60),
      src: str(o.src, 40) || 'Ajoutée', date: (typeof o.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.date)) ? o.date : '',
      url: cleanUrl(o.url), btn: str(o.btn, 60) || 'Ouvrir le lien ↗', lvl: LEVELS[o.lvl] ? o.lvl : 'user',
      ing: ing, probable: cleanList(o.probable, 20, 100), ingNote: str(o.ingNote, 600),
      steps: cleanList(o.steps, 60, 600), stepsNote: str(o.stepsNote, 600), tips: cleanList(o.tips, 20, 400),
      sum: str(o.sum, 200) || ing.slice(0, 4).join(', '), ts: typeof o.ts === 'number' ? o.ts : 0,
      meals: cleanMeals(o.meals), status: cleanStatus(o.status), pairs: cleanPairs(o.pairs, id)
    };
    var ph = cleanPhoto(o.photo); if (ph) out.photo = ph;
    var ds = str(o.desc, 5000); if (ds) out.desc = ds;   // description de la vidéo (lue par Claude pour compléter la fiche)
    if (typeof o.pos === 'number' && o.pos >= 0 && o.pos < 10000 && Math.floor(o.pos) === o.pos) out.pos = o.pos;   // rang choisi à la main dans son type   // champ absent quand il n'y a pas de photo (fichier inchangé pour les autres fiches)
    return out;
  }
  function parseRecipes(data) {
    var seen = Object.create(null), out = [];
    ((data && Array.isArray(data.recipes)) ? data.recipes : []).forEach(function (o) {
      var r = normalize(o); if (r && !seen[r.id]) { seen[r.id] = 1; out.push(r); }
    });
    return out;
  }
  function useList(list) {
    R = list; byId = Object.create(null);
    R.forEach(function (r) { byId[r.id] = r; });
  }
  function setData(list, ord, dis) { useList(list); order = parseOrder(ord); dismissed = dis || dismissed; lsSet('carnet:data', JSON.stringify({ recipes: list, typeOrder: order, dismissed: dismissed })); }

  var seed = parseRecipes({ recipes: D.recipes });
  var cached = null, cachedOrder = null;
  try {
    var cj = JSON.parse(lsGet('carnet:data') || 'null');
    if (Array.isArray(cj)) cached = parseRecipes({ recipes: cj });
    else if (cj && typeof cj === 'object') { cached = parseRecipes(cj); cachedOrder = cj.typeOrder; }
  } catch (e) {}
  useList(cached && cached.length ? cached : seed);
  order = parseOrder(cachedOrder);
  try { dismissed = cleanDismissed((JSON.parse(lsGet('carnet:data') || 'null') || {}).dismissed); } catch (e) {}

  /* ---- Dépôt de données (API GitHub) ---- */
  function b64dec(s) {
    var bin = atob(s.replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function b64enc(s) {
    var bytes = new TextEncoder().encode(s), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function api(path, opts) {
    opts = opts || {};
    var h = { 'Accept': 'application/vnd.github+json' };
    if (cfg.token) h['Authorization'] = 'Bearer ' + cfg.token;
    if (opts.body) h['Content-Type'] = 'application/json';
    return fetch('https://api.github.com' + path, { method: opts.method || 'GET', headers: h, body: opts.body, cache: 'no-store' })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) { var e = new Error((j && j.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
          return j;
        });
      });
  }
  function fetchRemote() {
    return api('/repos/' + cfg.repo + '/contents/' + FILE + '?ref=' + BRANCH).then(function (j) {
      var data;
      try { data = JSON.parse(b64dec(j.content)); } catch (e) { throw new Error('format'); }
      return { sha: j.sha, recipes: parseRecipes(data), order: parseOrder(data && data.typeOrder), dismissed: cleanDismissed(data && data.dismissed) };
    });
  }
  var lastSync = 0;
  function refreshData(force) {
    if (!force && Date.now() - lastSync < 60000) return Promise.resolve();
    lastSync = Date.now();
    return fetchRemote().then(function (rm) {
      var ord = inflight > 0 ? order : rm.order;
      var changed = JSON.stringify(rm.recipes) !== JSON.stringify(R) || ord.join() !== order.join() || rm.dismissed.join() !== dismissed.join() || sync !== 'ok';
      sync = 'ok'; setData(rm.recipes, ord, rm.dismissed);
      if (changed) rerender();
    }, function (e) {
      var s = e && e.status === 404 ? 'missing' : 'offline';
      if (s !== sync) { sync = s; rerender(); }
    });
  }
  function applyOp(list, op) {
    var out = list.slice(), i = -1;
    out.forEach(function (r, k) { if (r.id === op.id) i = k; });
    if (op.del) { if (i >= 0) out.splice(i, 1); return out; }
    var rec = normalize(op.rec); if (!rec) throw new Error('invalide');
    rec.pairs = i >= 0 ? out[i].pairs.slice() : [];
    var ph = op.photo !== undefined ? cleanPhoto(op.photo) : (i >= 0 ? (out[i].photo || '') : '');   // la photo ne change que si l'opération le dit
    if (ph) rec.photo = ph; else delete rec.photo;
    var dsc = op.desc !== undefined ? str(op.desc, 5000) : (i >= 0 ? (out[i].desc || '') : '');
    if (dsc) rec.desc = dsc; else delete rec.desc;
    if (i >= 0 && out[i].type === rec.type && out[i].pos !== undefined) rec.pos = out[i].pos; else delete rec.pos;   // le rang ne vaut que dans le même type
    if (i >= 0) out[i] = rec; else out.unshift(rec);
    return out;
  }
  /* Ordre manuel d'un type : les fiches citées prennent leur rang, les autres (ajoutées entre-temps) passent en tête */
  function applyReorder(list, ro) {
    if (!ro || !tById[ro.type] || !Array.isArray(ro.ids)) return list;
    var rank = Object.create(null);
    ro.ids.slice(0, 2000).forEach(function (id, k) { if (typeof id === 'string' && rank[id] === undefined) rank[id] = k; });
    return list.map(function (r) {
      if (r.type !== ro.type) return r;
      var c = {}; Object.keys(r).forEach(function (k) { c[k] = r[k]; });
      if (rank[r.id] !== undefined) c.pos = rank[r.id]; else delete c.pos;
      return c;
    });
  }
  /* Remplit plusieurs fiches d'un coup (import depuis NotebookLM) : seuls les champs de contenu changent */
  function applyFill(list, items) {
    var out = list.slice(), at = Object.create(null);
    out.forEach(function (r, k) { at[r.id] = k; });
    (Array.isArray(items) ? items : []).slice(0, 60).forEach(function (it) {
      if (!it || at[it.id] === undefined) return;
      var o = out[at[it.id]], c = {}; Object.keys(o).forEach(function (k) { c[k] = o[k]; });
      c.ing = it.ing; c.steps = it.steps; c.tips = it.tips && it.tips.length ? it.tips : o.tips;
      if (it.cook) c.cook = it.cook; if (it.servings) c.servings = it.servings;
      c.lvl = it.lvl === 'complete' ? 'complete' : 'partial'; c.probable = [];
      c.ingNote = typeof it.note === 'string' && it.note ? it.note.slice(0, 200) : 'Fiche tirée de la transcription de la vidéo (NotebookLM) : à vérifier.'; c.stepsNote = ''; c.sum = '';
      var n = normalize(c); if (n) out[at[it.id]] = n;
    });
    return out;
  }
  function applyDescs(list, map) {   // descriptions récupérées en lot
    if (!map || typeof map !== 'object') return list;
    return list.map(function (r) {
      if (!Object.prototype.hasOwnProperty.call(map, r.id)) return r;
      var d = str(map[r.id], 5000); if (!d || d === r.desc) return r;
      var c = {}; Object.keys(r).forEach(function (k) { c[k] = r[k]; }); c.desc = d; return c;
    });
  }
  /* Écrit une modification : relit toujours la dernière version avant d'appliquer, et réessaie si un autre appareil a écrit entre-temps. */
  function commit(op, message) {
    function attempt(n) {
      return fetchRemote().catch(function (e) {
        if (e && e.status === 404) return { sha: undefined, recipes: R, order: order, dismissed: dismissed };
        throw e;
      }).then(function (rm) {
        var list = op.id ? applyOp(rm.recipes, op) : rm.recipes;
        if (op.pair) list = applyPair(list, op);
        if (op.pairs) list = applyPairs(list, op.pairs);
        if (op.fill) list = applyFill(list, op.fill);
        if (op.reorder) list = applyReorder(list, op.reorder);
        if (op.descs) list = applyDescs(list, op.descs);
        var ord = op.order ? parseOrder(op.order) : rm.order;
        var dis = op.dismiss ? cleanDismissed(rm.dismissed.concat([op.dismiss])) : rm.dismissed;
        var body = { message: message.slice(0, 120), content: b64enc(JSON.stringify({ recipes: list, typeOrder: ord, dismissed: dis }, null, 1) + '\n'), branch: BRANCH };
        if (rm.sha) body.sha = rm.sha;
        return api('/repos/' + cfg.repo + '/contents/' + FILE, { method: 'PUT', body: JSON.stringify(body) }).then(function () { return { list: list, ord: ord, dis: dis }; }, function (e) {
          if ((e.status === 409 || e.status === 422) && n < 2) return attempt(n + 1);
          throw e;
        });
      });
    }
    return attempt(0).then(function (res) { sync = 'ok'; setData(res.list, res.ord, res.dis); return res.list; });
  }
  /* Retirer une recette : bouton + confirmation. Le lien d'origine n'est plus proposé dans « À traiter ». */
  function removeControl(rec, errEl, statusEl, label) {
    var dz = el('div', 'rmzone');
    var del = el('button', 'btn danger', label || 'Retirer cette recette'); del.type = 'button';
    del.onclick = function () {
      dz.textContent = '';
      var box = el('div', 'confirm');
      box.appendChild(el('p', null, 'Retirer « ' + rec.name + ' » du carnet ?'));
      var wasPending = !!(rec.url && nk(rec.url) && ALLP.some(function (q) { return q.key === nk(rec.url); }));
      var hint = wasPending ? 'Son lien ne sera plus proposé dans « À traiter ». ' : '';
      box.appendChild(el('p', 'help', hint + 'Cette action est définitive.'));
      var row = el('div', 'actions');
      var yes = el('button', 'btn danger', 'Oui, retirer'); yes.type = 'button';
      var no = el('button', 'btn ghost', 'Non, garder'); no.type = 'button';
      no.onclick = function () { dz.textContent = ''; dz.appendChild(del); del.focus(); };
      yes.onclick = function () {
        yes.disabled = true; no.disabled = true; errEl.textContent = ''; statusEl.textContent = 'Suppression…';
        var op = { id: rec.id, del: true };
        if (wasPending) op.dismiss = nk(rec.url);   // sinon le lien d'origine reviendrait dans « À traiter »
        commit(op, 'Retire : ' + rec.name).then(function () {
          location.hash = '#' + rec.type;
        }, function (e) { yes.disabled = false; no.disabled = false; statusEl.textContent = ''; errEl.textContent = writeError(e); });
      };
      row.appendChild(yes); row.appendChild(no); box.appendChild(row); dz.appendChild(box); yes.focus();
    };
    dz.appendChild(del);
    return dz;
  }
  function writeError(e) {
    var s = e && e.status;
    if (s === 401) return 'Jeton refusé ou expiré. Vérifiez-le dans les réglages.';
    if (s === 403 || s === 404) return 'Ce jeton ne peut pas écrire dans le dépôt du carnet (ou le dépôt est introuvable). Vérifiez les réglages.';
    if (s === 409 || s === 422) return 'Le carnet a été modifié ailleurs en même temps. Rechargez la page puis recommencez.';
    if (!s) return 'Pas de connexion : la modification n’a pas été enregistrée.';
    return 'L’enregistrement a échoué (' + s + '). Réessayez.';
  }

  function addButton(href, label) { return link(href, 'btn', label); }
  /* Barre fixe en bas de l'écran : recherche (accueil) et bouton Ajouter (listes) */
  var bar = document.createElement('div'); bar.className = 'bar'; bar.hidden = true;
  var barIn = el('div', 'bar-in'); bar.appendChild(barIn); document.body.appendChild(bar);
  function clearBar() { barIn.textContent = ''; bar.hidden = true; document.body.classList.remove('hasbar'); }
  function showBar(nodes) { nodes.forEach(function (n) { if (n) barIn.appendChild(n); }); bar.hidden = !nodes.some(Boolean); document.body.classList.toggle('hasbar', !bar.hidden); }
  function barAdd(href, label, aria) { var a = link(href, 'btn barbtn', label); if (aria) a.setAttribute('aria-label', aria); return a; }
  function syncHint() {
    if (sync === 'offline') return el('p', 'hint', 'Hors connexion : dernière version enregistrée sur cet appareil.');
    if (sync === 'missing') return el('p', 'hint', 'Dépôt de données introuvable : recettes intégrées à l’appli affichées.');
    return null;
  }

  /* Réorganiser les types : appui long puis glissement (tactile), glisser (souris), flèches (clavier) */
  var reorder = false, inflight = 0, savingP = Promise.resolve(), statusEl = null, reorderOff = null;
  function setStatus(msg, isErr) {
    if (statusEl && statusEl.isConnected) { statusEl.textContent = msg; statusEl.className = isErr ? 'err' : 'status'; }
  }
  function orderFromDom(grid) {
    var vis = Array.prototype.map.call(grid.querySelectorAll('.tile[data-type]'), function (t) { return t.getAttribute('data-type'); });
    return vis.concat(order.filter(function (id) { return vis.indexOf(id) < 0; }));
  }
  function saveOrder(next) {
    if (next.join() === order.join()) return;
    var prev = order.slice(); order = next; inflight += 1;
    setStatus('Enregistrement de l’ordre…');
    savingP = savingP.then(function () { return commit({ order: next }, 'Réorganise les types'); }).then(function () {
      inflight -= 1;
      if (!inflight) setStatus('Ordre enregistré. Vos autres appareils le verront à leur prochaine ouverture.');
    }, function (e) {
      inflight -= 1; order = prev;
      if (reorder) { route(true); setStatus(writeError(e), true); }
    });
  }
  function enableReorder(grid) {
    if (reorderOff) reorderOff();
    var drag = null, timer = null, kbTimer = null, sx = 0, sy = 0, last = { x: 0, y: 0 }, raf = 0, mousePending = null;
    function tiles() { return Array.prototype.slice.call(grid.querySelectorAll('.tile[data-type]')); }
    function xy(e) { var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e; return { x: t.clientX, y: t.clientY }; }
    function pick(tile, p) {
      var r = tile.getBoundingClientRect(), g = tile.cloneNode(true);
      g.classList.add('ghost'); g.removeAttribute('tabindex'); g.removeAttribute('data-type');
      g.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
      document.body.appendChild(g);
      tile.classList.add('placeholder');
      drag = { tile: tile, ghost: g, dx: p.x - r.left, dy: p.y - r.top };
      try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
      last = p; loop();
    }
    function hit(p) {
      var list = tiles();
      for (var i = 0; i < list.length; i++) {
        var t = list[i]; if (t === drag.tile) continue;
        var r = t.getBoundingClientRect();
        if (p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) {
          if (list.indexOf(drag.tile) < i) grid.insertBefore(drag.tile, t.nextSibling); else grid.insertBefore(drag.tile, t);
          return;
        }
      }
    }
    function move(p) {
      last = p;
      drag.ghost.style.left = (p.x - drag.dx) + 'px'; drag.ghost.style.top = (p.y - drag.dy) + 'px';
      hit(p);
    }
    function loop() {   /* défilement automatique près des bords */
      if (!drag) return;
      var h = window.innerHeight || 800, v = 0;
      if (last.y < 80) v = -12; else if (last.y > h - 80) v = 12;
      if (v) { try { window.scrollBy(0, v); } catch (e) {} hit(last); }
      raf = requestAnimationFrame(loop);
    }
    function end() {
      clearTimeout(timer); mousePending = null;
      if (!drag) return;
      cancelAnimationFrame(raf);
      if (drag.ghost.parentNode) drag.ghost.parentNode.removeChild(drag.ghost);
      drag.tile.classList.remove('placeholder'); drag = null;
      saveOrder(orderFromDom(grid));
    }
    /* tactile : appui long (350 ms), puis le doigt entraîne la tuile */
    grid.addEventListener('touchstart', function (e) {
      var t = e.target.closest ? e.target.closest('.tile[data-type]') : null;
      if (!t || drag || (e.touches && e.touches.length > 1)) return;
      var p = xy(e); sx = p.x; sy = p.y; last = p;
      clearTimeout(timer); timer = setTimeout(function () { pick(t, last); }, 350);
    }, { passive: true });
    grid.addEventListener('touchmove', function (e) {
      var p = xy(e);
      if (drag) { e.preventDefault(); move(p); return; }
      last = p;
      if (Math.abs(p.x - sx) > 8 || Math.abs(p.y - sy) > 8) clearTimeout(timer);   // l'utilisateur fait défiler la page
    }, { passive: false });
    grid.addEventListener('touchend', end);
    grid.addEventListener('touchcancel', end);
    /* souris : glisser dès 5 px */
    grid.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      var t = e.target.closest ? e.target.closest('.tile[data-type]') : null;
      if (t) mousePending = { tile: t, x: e.clientX, y: e.clientY };
    });
    function onPtrMove(e) {
      if (e.pointerType === 'touch') return;
      var p = { x: e.clientX, y: e.clientY };
      if (drag) { move(p); return; }
      if (mousePending && (Math.abs(p.x - mousePending.x) > 5 || Math.abs(p.y - mousePending.y) > 5) && grid.isConnected) pick(mousePending.tile, { x: mousePending.x, y: mousePending.y }), move(p);
    }
    function onPtrUp(e) { if (e.pointerType !== 'touch') end(); }
    document.addEventListener('pointermove', onPtrMove);
    document.addEventListener('pointerup', onPtrUp);
    reorderOff = function () { document.removeEventListener('pointermove', onPtrMove); document.removeEventListener('pointerup', onPtrUp); reorderOff = null; };
    grid.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* clavier : flèches sur une tuile */
    grid.addEventListener('keydown', function (e) {
      var t = e.target; if (!t.getAttribute || !t.getAttribute('data-type')) return;
      var k = e.key, list = tiles(), i = list.indexOf(t);
      if ((k === 'ArrowLeft' || k === 'ArrowUp') && i > 0) grid.insertBefore(t, list[i - 1]);
      else if ((k === 'ArrowRight' || k === 'ArrowDown') && i < list.length - 1) grid.insertBefore(t, list[i + 1].nextSibling);
      else return;
      e.preventDefault(); t.focus();
      clearTimeout(kbTimer); kbTimer = setTimeout(function () { saveOrder(orderFromDom(grid)); }, 700);
    });
  }

  /* Niveau 1 : types de plats */
  var cameFrom = '';   // dernière liste ouverte : sert au lien « retour » de la fiche
  function viewSwitch(mode) {
    var nav = el('nav', 'seg'); nav.setAttribute('aria-label', 'Affichage');
    [['types', '#accueil', 'Types de plat'], ['repas', '#repas', 'Repas']].forEach(function (x) {
      var a = link(x[1], null, x[2]);
      if (mode === x[0]) a.setAttribute('aria-current', 'page');
      nav.appendChild(a);
    });
    return nav;
  }
  function home(mode) {
    mode = (mode === 'repas' && !reorder) ? 'repas' : 'types';
    lsSet('carnet:view', mode);
    view.appendChild(el('h1', null, 'Carnet de recettes'));
    if (reorder) view.appendChild(el('p', 'sub', 'Maintenez une tuile enfoncée, puis faites-la glisser.'));
    var results = null, hb = view;
    if (!reorder) {
      results = el('div', 'results'); results.hidden = true; view.appendChild(results);
      hb = el('div', 'homebody'); view.appendChild(hb);
      hb.appendChild(viewSwitch(mode));
      showBar([searchBox(), canEdit() ? barAdd('#ajouter', '+ Ajouter', 'Ajouter une recette') : null]);
    }
    if (reorder) view.className = 'reordering';
    if (canEdit() && reorder) {
      var row = el('div', 'rowbtns');
      var done = el('button', 'btn', 'Terminé'); done.type = 'button';
      done.onclick = function () { reorder = false; statusEl = null; route(true); };
      row.appendChild(done);
      view.appendChild(row);
    }
    if (reorder) { statusEl = el('p', 'status'); statusEl.setAttribute('aria-live', 'polite'); view.appendChild(statusEl); }
    var hint = reorder ? null : syncHint(); if (hint) hb.appendChild(hint);
    var grid = el('div', 'tiles');
    if (reorder) grid.setAttribute('role', 'list');
    if (mode === 'repas') {
      MEALS.concat([{ id: 'sans', label: 'Sans repas' }]).forEach(function (m) {
        var n = recipesOfMeal(m.id).length;
        if (m.id === 'sans' && !n) return;
        var sans = m.id === 'sans';
        var a = link('#repas/' + m.id, 'tile themed ' + (sans ? 't-aclasser wide' : 't-' + m.id + (n ? ' feat' : '')) + (n ? '' : ' zero'));
        a.appendChild(icon(sans ? 'aclasser' : m.id));
        var tx = el('span', 'txt');
        tx.appendChild(el('span', 'tn', m.label));
        tx.appendChild(el('span', 'tc', n ? plural(n, 'recette', 'recettes') : 'Aucune pour l’instant'));
        a.appendChild(tx);
        grid.appendChild(a);
      });
    } else TS().forEach(function (t) {
      var n = recipesOf(t.id).length;
      if (t.id === 'aclasser' && !n) return;
      var cls = 'tile themed ' + tcls(t.id) + (n ? '' : ' zero');
      var a;
      if (reorder) {
        a = el('div', cls); a.setAttribute('data-type', t.id); a.tabIndex = 0; a.setAttribute('role', 'listitem');
        a.setAttribute('aria-label', t.label + '. Flèches pour déplacer.');
      } else a = link('#' + t.id, cls);
      a.appendChild(icon(t.id));
      if (reorder) { var gr = el('span', 'grip', '⋮⋮'); gr.setAttribute('aria-hidden', 'true'); a.appendChild(gr); }
      var tx = el('span', 'txt');
      tx.appendChild(el('span', 'tn', soft(t.label)));
      tx.appendChild(el('span', 'tc', n ? plural(n, unitOf(t.id)[0], unitOf(t.id)[1]) : 'Aucune pour l’instant'));
      a.appendChild(tx);
      grid.appendChild(a);
    });
    if (!reorder) {
      var tc = todoCounts();
      var q = link('#a-traiter', 'tile queue themed');
      q.appendChild(icon('loupe'));
      var qt = el('span', 'txt');
      qt.appendChild(el('span', 'tn', 'À traiter'));
      qt.appendChild(el('span', 'tc', (tc.links || tc.recipes) ? [tc.links ? plural(tc.links, 'lien', 'liens') : '', tc.recipes ? plural(tc.recipes, 'recette', 'recettes') : ''].filter(Boolean).join(' · ') : 'Rien à traiter'));
      q.appendChild(qt);
      grid.appendChild(q);
    }
    (reorder ? view : hb).appendChild(grid);
    if (reorder) enableReorder(grid);
    else {
      var foot = el('div', 'foot');
      foot.appendChild(link('#reglages', null, 'Réglages · ' + (canEdit() ? 'modification activée' : 'lecture seule')));
      if (canEdit() && mode === 'types') {
        var rb = el('button', 'linkbtn', 'Réorganiser les types'); rb.type = 'button';
        rb.onclick = function () { reorder = true; route(true); try { window.scrollTo(0, 0); } catch (e) {} };
        foot.appendChild(rb);
      }
      hb.appendChild(foot);
    }
    if (results && searchWords(searchQ).length) { showResults(results, hb); }
  }

  /* Recherche */
  function searchBox() {
    var wrap = el('div', 'searchbox');
    var inp = el('input'); inp.type = 'search'; inp.id = 'q'; inp.placeholder = 'Rechercher une recette'; inp.value = searchQ;
    inp.autocomplete = 'off'; inp.setAttribute('enterkeyhint', 'search'); inp.setAttribute('aria-label', 'Rechercher une recette ou un ingrédient');
    inp.addEventListener('input', function () {
      searchQ = inp.value;
      var res = view.querySelector('.results'), body = view.querySelector('.homebody');
      if (res && body) showResults(res, body);
    });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    wrap.appendChild(inp);
    return wrap;
  }
  function showResults(res, body) {
    var list = searchRecipes(searchQ);
    res.textContent = '';
    if (!list) { res.hidden = true; body.hidden = false; return; }
    res.hidden = false; body.hidden = true;
    var cnt = el('p', 'sub', list.length ? plural(list.length, 'résultat', 'résultats') : 'Aucun résultat'); cnt.setAttribute('role', 'status'); res.appendChild(cnt);
    if (!list.length) { var eb = el('div', 'emptybox'); eb.appendChild(el('p', null, 'Essayez un autre mot, ou un seul mot-clé. La recherche porte sur le nom, les ingrédients, le type, le repas et le statut.')); res.appendChild(eb); return; }
    var ul = el('ul', 'rows');
    list.slice(0, 60).forEach(function (r) {
      var li = el('li'), a = link('#' + r.id, 'row themed ' + tcls(r.type));
      a.appendChild(icon(r.type));
      a.appendChild(el('span', 'rn', r.name));
      var sb = srcBadge(r); if (sb) a.appendChild(sb);
      if (r.status) a.appendChild(statusChip(r.status));
      var why = incompleteWhy(r);
      if (why) { var d = el('span', 'dot'); d.title = why; d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'Recette incomplète : ' + why); a.appendChild(d); }
      a.appendChild(el('span', 'chev', '›'));
      a.addEventListener('click', function () { cameFrom = '#recherche'; });
      li.appendChild(a); ul.appendChild(li);
    });
    res.appendChild(ul);
    if (list.length > 60) res.appendChild(el('p', 'hint', 'Seuls les 60 premiers résultats sont affichés. Précisez votre recherche.'));
  }

  /* Niveau 2 : plats d'un type */
  function typeScreen(t) {
    var all = recipesOf(t.id), items = byStatus(all);
    cameFrom = '#' + t.id; searchQ = '';
    view.className = 'themed ' + tcls(t.id);
    view.appendChild(back('#accueil', 'Types de plats'));
    var ban = el('div', 'banner');
    ban.appendChild(icon(t.id));
    var bt = el('div');
    bt.appendChild(el('h1', null, t.label));
    var un = unitOf(t.id);
    bt.appendChild(el('p', 'sub', fstat ? items.length + ' sur ' + plural(all.length, un[0], un[1]) : (items.length ? plural(items.length, un[0], un[1]) : 'Aucune ' + un[0] + ' pour l’instant')));
    ban.appendChild(bt);
    view.appendChild(ban);
    if (reordT && reordT !== t.id) reordT = null;
    if (canEdit() && reordT !== t.id) showBar([barAdd('#ajouter/' + t.id, '+ Ajouter à ' + t.label)]);
    var hint = syncHint(); if (hint) view.appendChild(hint);
    var fb = all.length ? filterBar() : null; if (fb) view.appendChild(fb);
    if (all.length && !items.length) {
      var fe = el('div', 'emptybox'); fe.appendChild(el('p', null, 'Aucune ' + un[0] + ' de ce type avec ce statut.'));
      var fr = el('button', 'linkbtn', 'Voir toutes les ' + un[1]); fr.type = 'button'; fr.onclick = function () { fstat = ''; route(true); };
      fe.appendChild(fr); view.appendChild(fe); return;
    }
    if (!items.length) {
      var box = el('div', 'emptybox');
      box.appendChild(el('p', null, t.id === 'soupes'
        ? 'Aucune soupe dans les recettes identifiées. Il y en a peut-être parmi les liens à identifier.'
        : TIPTYPES[t.id] ? 'Aucune astuce pour l’instant. Touchez « Ajouter » pour enregistrer la première.' : 'Aucune recette dans ce type pour l’instant.'));
      if (!TIPTYPES[t.id]) box.appendChild(link('#a-identifier', null, 'Voir les liens à identifier'));
      view.appendChild(box);
      return;
    }
    if (reordT === t.id) { reorderList(t, byManual(all)); return; }
    view.appendChild(rowList(items, true));
    if (canEdit() && !fstat && all.length > 1) {   // en bas de la liste
      var rb0 = el('div', 'reordbar bottom'), ro0 = el('button', 'btn small ghost', '≡ Réorganiser'); ro0.type = 'button';
      ro0.onclick = function () { reordT = t.id; route(true); };
      rb0.appendChild(ro0); view.appendChild(rb0);
    }
  }
  /* Mode « Réorganiser » : poignée ≡ devant chaque fiche (appuyer puis glisser), un seul enregistrement à la fin */
  var reordT = null;
  function reorderList(t, start) {
    var seq = start.slice();
    var un = unitOf(t.id)[0];
    function mkBar() {
      var bar = el('div', 'reordbar');
      var sb = el('button', 'btn rsave', 'Enregistrer l’ordre'); sb.type = 'button';
      var cb = el('button', 'btn ghost rcancel', 'Annuler'); cb.type = 'button';
      bar.appendChild(sb); bar.appendChild(cb); return bar;
    }
    view.appendChild(el('p', 'help', 'Appuyez sur ≡ devant une ' + un + ' et faites-la glisser vers le haut ou le bas. Rien n’est enregistré avant « Enregistrer l’ordre ».'));
    view.appendChild(mkBar());
    var err = el('p', 'err'); err.setAttribute('role', 'alert'); view.appendChild(err);
    var ul = el('ul', 'rows reord'); view.appendChild(ul);
    view.appendChild(mkBar());
    var live = el('p', 'sr-only'); live.setAttribute('aria-live', 'polite'); view.appendChild(live);
    var anyThumb = seq.some(function (r) { return !!r.photo || !!thumbSrc(r.url) || !!vignetteOf(r); });
    function syncSeq() { seq = Array.prototype.map.call(ul.children, function (li) { return byId[li.getAttribute('data-id')]; }).filter(Boolean); }
    function say(li) { var k = Array.prototype.indexOf.call(ul.children, li); live.textContent = li.querySelector('.rn').textContent + ' : position ' + (k + 1) + ' sur ' + ul.children.length; }
    seq.forEach(function (r) {
      var li = el('li', 'rrow'); li.setAttribute('data-id', r.id);
      var hd = el('button', 'rhandle'); hd.type = 'button';
      hd.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
      hd.setAttribute('aria-label', 'Déplacer « ' + r.name + ' » (flèches haut et bas)');
      li.appendChild(hd);
      if (anyThumb) li.appendChild(fillThumb(el('span', 'th'), r));
      li.appendChild(el('span', 'rn', r.name));
      ul.appendChild(li);
      // Clavier : flèches haut / bas
      hd.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowUp' && li.previousElementSibling) { ul.insertBefore(li, li.previousElementSibling); }
        else if (e.key === 'ArrowDown' && li.nextElementSibling) { ul.insertBefore(li.nextElementSibling, li); }
        else return;
        e.preventDefault(); syncSeq(); hd.focus(); say(li);
      });
      // Doigt ou souris : appuyer sur la poignée puis glisser
      hd.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button > 0) return;
        e.preventDefault();
        var y = e.clientY, dragging = true, raf = 0;
        var pid = e.pointerId;   // écoute sur le document : déplacer la ligne dans la liste ferait perdre la capture du pointeur
        li.classList.add('dragging'); ul.classList.add('isdrag');
        function place() {
          var target = null;
          Array.prototype.some.call(ul.children, function (x) {
            if (x === li) return false;
            var b = x.getBoundingClientRect();
            if (y < b.top + b.height / 2) { target = x; return true; }
            return false;
          });
          if (target) { if (li.nextElementSibling !== target) ul.insertBefore(li, target); }
          else if (ul.lastElementChild !== li) ul.appendChild(li);
        }
        function tick() {   // défilement automatique près des bords de l'écran
          if (!dragging) return;
          var edge = 70, h = window.innerHeight, d = 0;
          if (y < edge) d = -Math.ceil((edge - y) / 6); else if (y > h - edge) d = Math.ceil((y - (h - edge)) / 6);
          if (d) { window.scrollBy(0, d); place(); }
          raf = requestAnimationFrame(tick);
        }
        raf = requestAnimationFrame(tick);
        function onMove(ev) { if (ev.pointerId !== pid) return; ev.preventDefault(); y = ev.clientY; place(); }
        function onUp(ev) {
          if (ev && ev.pointerId !== pid) return;
          dragging = false; cancelAnimationFrame(raf);
          document.removeEventListener('pointermove', onMove); document.removeEventListener('pointerup', onUp); document.removeEventListener('pointercancel', onUp);
          li.classList.remove('dragging'); ul.classList.remove('isdrag');
          syncSeq(); say(li);
        }
        document.addEventListener('pointermove', onMove, { passive: false }); document.addEventListener('pointerup', onUp); document.addEventListener('pointercancel', onUp);
      });
    });
    var saves = view.querySelectorAll('.rsave'), cancels = view.querySelectorAll('.rcancel');
    function busy(on, label) {
      Array.prototype.forEach.call(saves, function (b) { b.disabled = on; b.textContent = label; });
      Array.prototype.forEach.call(cancels, function (b) { b.disabled = on; });
    }
    Array.prototype.forEach.call(cancels, function (b) { b.onclick = function () { reordT = null; route(true); }; });
    Array.prototype.forEach.call(saves, function (b) {
      b.onclick = function () {
        busy(true, 'Enregistrement…'); err.textContent = '';
        commit({ reorder: { type: t.id, ids: seq.map(function (r) { return r.id; }) } }, 'Ordre de « ' + t.label + ' »').then(function () {
          reordT = null; route(true);
        }, function (e) { busy(false, 'Enregistrer l’ordre'); err.textContent = writeError(e); try { err.scrollIntoView({ block: 'center' }); } catch (x) {} });
      };
    });
  }


  /* Liste condensée : une ligne par recette */
  function statusChip(id) {
    var st = sById[id], c = el('span', 'schip s-' + id, st.mark);
    c.title = st.label; c.setAttribute('role', 'img'); c.setAttribute('aria-label', st.label);
    return c;
  }
  /* Filtre par statut (valable pour toutes les listes tant que l'appli reste ouverte) */
  function filterBar() {
    var any = R.some(function (r) { return r.status; });
    if (!any && !fstat) return null;
    var nav = el('nav', 'fbar'); nav.setAttribute('aria-label', 'Filtrer par statut');
    [{ id: '', filter: 'Toutes' }].concat(STATUSES.slice().reverse()).forEach(function (x) {
      var b = el('button', 'fchip' + (fstat === x.id ? ' on' : ''), x.filter); b.type = 'button';
      b.setAttribute('aria-pressed', fstat === x.id ? 'true' : 'false');
      b.onclick = function () { fstat = x.id; route(true); };
      nav.appendChild(b);
    });
    return nav;
  }
  function byStatus(items) { return fstat ? items.filter(function (r) { return r.status === fstat; }) : items; }
  var expanded = Object.create(null);   // groupes dépliés (vue Repas), conservés tant que l'appli reste ouverte
  var GROUP_MAX = 3;
  function rowList(items, showMeals, key, combo) {
    items = byManual(items);   // ordre choisi à la main ; à défaut YouTube, puis Facebook, puis maison
    var ul = el('ul', 'rows');
    var extra = [];
    var anyThumb = items.some(function (r) { return !!r.photo || !!thumbSrc(r.url) || !!vignetteOf(r); });   // si au moins une miniature, les autres lignes gardent la même place
    items.forEach(function (r, i) {
      var li = el('li');
      if (key && i >= GROUP_MAX) { extra.push(li); li.hidden = !expanded[key]; }
      var a = link('#' + r.id, 'row');
      if (anyThumb) {
        a.appendChild(fillThumb(el('span', 'th'), r));
      }
      a.appendChild(el('span', 'rn', r.name));
      var sb = srcBadge(r); if (sb) a.appendChild(sb);
      if (r.status) a.appendChild(statusChip(r.status));
      if (showMeals) mealsOf(r).forEach(function (id) { a.appendChild(el('span', 'mchip', mById[id].short)); });
      var why = incompleteWhy(r);
      if (why) {
        var d = el('span', 'dot'); d.title = why; d.setAttribute('role', 'img'); d.setAttribute('aria-label', 'Recette incomplète : ' + why);
        a.appendChild(d);
      }
      a.appendChild(el('span', 'chev', '›'));
      li.appendChild(a);
      if (combo) comboLine(r, li, anyThumb);
      ul.appendChild(li);
    });
    if (extra.length) {
      var more = el('li'), btn = el('button', 'more', '');
      btn.type = 'button';
      var sync = function () {
        var open = !!expanded[key];
        extra.forEach(function (x) { x.hidden = !open; });
        btn.textContent = open ? 'Réduire' : '···';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        btn.setAttribute('aria-label', open ? 'Réduire la liste' : 'Afficher les ' + plural(extra.length, 'autre recette', 'autres recettes'));
      };
      btn.onclick = function () { expanded[key] = !expanded[key]; sync(); };
      sync(); more.appendChild(btn); ul.appendChild(more);
    }
    return ul;
  }

  // Onglet Repas : sous chaque plat, ses accompagnements en pastilles et un « + » pour en associer sans quitter la liste
  function comboLine(r, li, indent) {
    var partners = partnersOf(r).filter(function (x) { return !isTip(x); });
    var canAdd = canEdit() && !!MAIN_TYPES[r.type];
    if (!partners.length && !canAdd) return;
    var line = el('div', 'combo' + (indent ? ' ind' : ''));
    if (partners.length) {
      line.appendChild(el('span', 'cavec', 'avec'));
      partners.forEach(function (x) { var c = link('#' + x.id, 'cchip t-' + x.type, x.name); c.title = tById[x.type].label + ' : ' + x.name; line.appendChild(c); });
    }
    li.appendChild(line);
    if (!canAdd) return;
    var perr = el('p', 'perr'); perr.setAttribute('role', 'alert');
    var add = el('button', 'cadd', partners.length ? '+' : '+ accompagnement'); add.type = 'button';
    add.setAttribute('aria-label', 'Associer des accompagnements à ' + r.name);
    add.onclick = function () {
      add.hidden = true;
      pairPicker(r, perr, function (box) { li.insertBefore(box, perr); }, function () { add.hidden = false; add.focus(); });
    };
    line.appendChild(add); li.appendChild(perr);
  }

  /* Niveau 2 (vue Repas) : recettes d'un repas, groupées par type */
  function mealScreen(id) {
    var sans = id === 'sans';
    var m = sans ? { id: 'sans', label: 'Sans repas' } : mById[id];
    var all = recipesOfMeal(id), items = byStatus(all);
    cameFrom = '#repas/' + id; searchQ = '';
    view.className = 'themed ' + (sans ? 't-aclasser' : 't-' + id);
    view.appendChild(back('#repas', 'Repas'));
    var ban = el('div', 'banner');
    ban.appendChild(icon(sans ? 'aclasser' : id));
    var bt = el('div');
    bt.appendChild(el('h1', null, m.label));
    var subP = el('p', 'sub', fstat ? items.length + ' sur ' + plural(all.length, 'recette', 'recettes') : (items.length ? plural(items.length, 'recette', 'recettes') : 'Aucune recette pour l’instant'));
    bt.appendChild(subP);
    ban.appendChild(bt);
    view.appendChild(ban);
    if (canEdit()) showBar([sans ? barAdd('#ajouter', '+ Ajouter une recette') : barAdd('#ajouter/repas-' + id, '+ Ajouter à ' + m.label)]);
    var hint = syncHint(); if (hint) view.appendChild(hint);
    if (sans && all.length) view.appendChild(el('p', 'sub', 'Ces recettes n’ont pas encore de repas. Ouvrez-en une, puis « Modifier ».'));
    var fb = all.length ? filterBar() : null; if (fb) view.appendChild(fb);
    if (all.length && !items.length) {
      var fe = el('div', 'emptybox'); fe.appendChild(el('p', null, 'Aucune recette avec ce statut ici.'));
      var fr = el('button', 'linkbtn', 'Voir toutes les recettes'); fr.type = 'button'; fr.onclick = function () { fstat = ''; route(true); };
      fe.appendChild(fr); view.appendChild(fe); return;
    }
    if (!items.length) {
      var box = el('div', 'emptybox');
      box.appendChild(el('p', null, sans ? 'Toutes les recettes ont un repas.' : 'Aucune recette n’a ce repas pour l’instant. Ouvrez une recette, puis « Modifier », pour lui en donner un.'));
      view.appendChild(box);
      return;
    }
    // Déjeuner / Dîner : d'abord les plats (avec leurs accompagnements), puis les accompagnements, sauces et salades qui ne vont avec aucun plat de ce repas
    var covered = Object.create(null);
    if (!sans) all.forEach(function (r) { if (!SIDE_TYPES[r.type]) partnersOf(r).forEach(function (x) { covered[x.id] = 1; }); });
    var mains = sans ? items : items.filter(function (r) { return !SIDE_TYPES[r.type]; });
    var sides = sans ? [] : items.filter(function (r) { return SIDE_TYPES[r.type] && !covered[r.id]; });
    function groups(list, combo, suffix) {
      TS().forEach(function (t) {
        var g = list.filter(function (r) { return r.type === t.id; });
        if (!g.length) return;
        g.sort(function (a, b) { return a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }); });
        var sec = el('section', 'grp themed ' + tcls(t.id));
        var gh = el('div', 'grp-head');
        gh.appendChild(icon(t.id));
        gh.appendChild(el('h2', null, t.label + (suffix || '')));
        gh.appendChild(el('span', 'grp-n', String(g.length)));
        sec.appendChild(gh);
        sec.appendChild(rowList(g, false, sans ? '' : id + '/' + t.id, combo));
        view.appendChild(sec);
      });
    }
    if (!sans && !fstat && mains.length + sides.length) subP.textContent = plural(mains.length + sides.length, 'recette', 'recettes');   // les accompagnements rattachés à un plat ne sont pas comptés à part
    groups(mains, !sans);
    if (sides.length) {
      if (mains.length) view.appendChild(el('p', 'sub sidesnote', 'Sans plat associé dans ce repas :'));
      groups(sides, false);
    }
    if (!mains.length && !sides.length) {   // tout est déjà rattaché à un plat masqué par le filtre
      var fe2 = el('div', 'emptybox'); fe2.appendChild(el('p', null, 'Aucune recette à afficher avec ce statut.')); view.appendChild(fe2);
    }
  }

  /* Niveau 3 : fiche d'un plat */
  function recipeScreen(r) {
    var t = tById[r.type];
    view.className = 'themed ' + tcls(r.type);
    var inMeal = /^#repas\/(\w+)$/.exec(cameFrom);
    var backMeal = inMeal && (inMeal[1] === 'sans' ? !mealsOf(r).length : mealsOf(r).indexOf(inMeal[1]) >= 0) ? (inMeal[1] === 'sans' ? 'Sans repas' : mById[inMeal[1]].label) : '';
    if (cameFrom === '#recherche' && searchWords(searchQ).length) view.appendChild(back('#accueil', 'Recherche'));
    else if (cameFrom === '#a-completer' && incompleteWhy(r)) view.appendChild(back('#a-completer', 'À compléter'));
    else view.appendChild(backMeal ? back(cameFrom, backMeal) : back('#' + t.id, t.label));
    var h = el('div', 'hero'), hs = thumbSrc(r.url);
    var heroArt = function () {   // même image que dans les listes : vignette illustrée, sinon icône du type
      h.textContent = ''; var vg = vignetteOf(r);
      if (vg) { h.className = 'hero vg'; h.setAttribute('data-vg', vg); h.innerHTML = '<svg viewBox="7 4 50 34.4" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + VG[vg] + '</svg>'; }
      else { h.className = 'hero'; h.appendChild(icon(r.type)); }
    };
    var ps = photoSrc(r);
    if (ps) {
      h.className = 'hero hasphoto own';
      var pim = el('img', 'heroimg'); pim.alt = ''; pim.loading = 'eager'; pim.decoding = 'async'; pim.referrerPolicy = 'no-referrer'; pim.src = ps;
      pim.onerror = function () { if (hs) { h.textContent = ''; h.className = 'hero hasphoto'; var a2 = el('a', 'herolink'); a2.href = r.url; a2.target = '_blank'; a2.rel = 'noopener noreferrer'; a2.setAttribute('aria-label', 'Ouvrir la vidéo'); var i2 = thumbImg(hs, 'heroimg'); i2.onerror = heroArt; a2.appendChild(i2); a2.appendChild(el('span', 'play', '▶')); h.appendChild(a2); } else heroArt(); };
      h.appendChild(pim);
    } else if (hs) {
      h.className = 'hero hasphoto';
      var ha = el('a', 'herolink'); ha.href = r.url; ha.target = '_blank'; ha.rel = 'noopener noreferrer'; ha.setAttribute('aria-label', 'Ouvrir la vidéo');
      var hi = thumbImg(hs, 'heroimg'); hi.loading = 'eager';
      hi.onerror = heroArt;
      ha.appendChild(hi); ha.appendChild(el('span', 'play', '▶')); h.appendChild(ha);
    } else heroArt();
    view.appendChild(h);
    if (canEdit()) {   // photo personnelle : ajouter, changer, retirer
      var pr = el('div', 'photorow'), perr2 = el('p', 'err'), pst = el('p', 'status');
      perr2.setAttribute('role', 'alert'); pst.setAttribute('aria-live', 'polite');
      var setBusy = function (on) { Array.prototype.forEach.call(pr.querySelectorAll('button'), function (x) { x.disabled = on; }); };
      var pin = photoInput(function (fl) {
        perr2.textContent = ''; pst.textContent = 'Préparation de la photo…'; setBusy(true);
        var old = r.photo;
        shrinkPhoto(fl).then(function (shot) { pst.textContent = 'Envoi de la photo…'; return uploadPhoto(r.id, shot); })
          .then(function (path) { return commit({ id: r.id, rec: r, photo: path }, 'Photo de « ' + r.name + ' »'); })
          .then(function () { dropPhotoFile(old); route(true); }, function (e) { setBusy(false); pst.textContent = ''; perr2.textContent = photoError(e); });
      });
      var pb = el('button', 'btn small ghost', r.photo ? 'Changer la photo' : '📷 Ajouter une photo'); pb.type = 'button'; pb.onclick = function () { pin.click(); };
      pr.appendChild(pb); pr.appendChild(pin);
      if (r.photo) {
        var px = el('button', 'btn small ghost', 'Retirer la photo'); px.type = 'button';
        px.onclick = function () {
          perr2.textContent = ''; pst.textContent = 'Retrait…'; setBusy(true); var old = r.photo;
          commit({ id: r.id, rec: r, photo: '' }, 'Retire la photo de « ' + r.name + ' »').then(function () { dropPhotoFile(old); route(true); },
            function (e) { setBusy(false); pst.textContent = ''; perr2.textContent = writeError(e); });
        };
        pr.appendChild(px);
      }
      view.appendChild(pr); view.appendChild(perr2); view.appendChild(pst);
    }
    view.appendChild(el('h1', null, r.name));
    if (r.cook) { var mc = el('div', 'meta'); mc.appendChild(el('span', 'tag', r.cook)); view.appendChild(mc); }
    if (r.servings) view.appendChild(el('p', 'serv', 'Pour ' + r.servings.charAt(0).toLowerCase() + r.servings.slice(1)));
    if (canEdit()) {
      var sr = el('div', 'statusrow'); sr.setAttribute('role', 'group'); sr.setAttribute('aria-label', 'Statut de la recette');
      var serr = el('p', 'err'); serr.setAttribute('role', 'alert');
      STATUSES.forEach(function (st) {
        var b = el('button', 'fchip' + (r.status === st.id ? ' on' : ''), (st.mark !== st.label ? st.mark + ' ' : '') + st.label); b.type = 'button';
        b.setAttribute('aria-pressed', r.status === st.id ? 'true' : 'false');
        b.onclick = function () {
          var next = r.status === st.id ? '' : st.id, rec2 = {};
          Object.keys(r).forEach(function (k) { rec2[k] = r[k]; }); rec2.status = next;
          Array.prototype.forEach.call(sr.querySelectorAll('button'), function (x) { x.disabled = true; });
          commit({ id: r.id, rec: rec2 }, 'Statut de « ' + r.name + ' » : ' + (next ? st.label : 'aucun')).then(function () { route(true); },
            function (e) { Array.prototype.forEach.call(sr.querySelectorAll('button'), function (x) { x.disabled = false; }); serr.textContent = writeError(e); });
        };
        sr.appendChild(b);
      });
      view.appendChild(sr); view.appendChild(serr);
    }

    var tip = isTip(r);
    var lv = LEVELS[r.lvl] || LEVELS.none;
    var s1 = el('section', 'sheet'); s1.setAttribute('aria-labelledby', 'h-ing');
    var head = el('div', 'sheet-head');
    var h2 = el('h2', null, tip ? 'Matériel' : 'Ingrédients'); h2.id = 'h-ing'; head.appendChild(h2);
    if (!tip) head.appendChild(el('span', 'badge' + (lv[1] ? ' ok' : ''), lv[0]));
    s1.appendChild(head);
    if (r.ing.length) {
      var ul = el('ul', 'ings'); r.ing.forEach(function (x) { ul.appendChild(el('li', null, x)); }); s1.appendChild(ul);
    } else if (r.lvl === 'user' && !tip) s1.appendChild(el('p', 'note', 'Aucun ingrédient renseigné.'));
    if (r.probable && r.probable.length) {
      s1.appendChild(el('p', 'probable', 'Probablement aussi, sans confirmation : ' + r.probable.join(', ').toLowerCase() + '.'));
    }
    if (r.ingNote) s1.appendChild(el('p', 'note', r.ingNote));
    // Fiche sans contenu écrit (juste une vidéo, ou rien) : seulement le lien, le détail se déplie à la demande
    var bare = !r.ing.length && !r.steps.length && !(r.tips && r.tips.length) && !(r.probable && r.probable.length) && !r.ingNote;
    var sb = null, more = null;
    if (bare) {
      sb = el('section', 'sheet bare'); sb.setAttribute('aria-label', tip ? 'Astuce' : 'Recette');
      sb.appendChild(el('p', 'bare-note', r.url ? (tip ? 'Astuce pas encore écrite : tout est dans la vidéo.' : 'Recette pas encore écrite : tout est dans la vidéo.')
        : (tip ? 'Astuce pas encore écrite.' : 'Recette pas encore écrite.')));
      if (r.url) sb.appendChild(ext(r.url, 'btn', r.btn || 'Ouvrir ↗'));
      more = el('details', 'bare-more'); more.appendChild(el('summary', null, 'Voir le détail'));
      sb.appendChild(more); view.appendChild(sb);
    }
    if (!tip || r.ing.length) (more || view).appendChild(s1);

    var s2 = el('section', 'sheet'); s2.setAttribute('aria-labelledby', 'h-rec');
    var h3 = el('h2', null, tip ? 'Astuce' : 'Recette'); h3.id = 'h-rec'; s2.appendChild(h3);
    if (r.steps.length) {
      var ol = el('ol', 'steps'); r.steps.forEach(function (x) { ol.appendChild(el('li', null, x)); }); s2.appendChild(ol);
      if (r.stepsNote) s2.appendChild(el('p', 'note', r.stepsNote));
    } else {
      s2.appendChild(el('p', 'callout', tip
        ? (r.url ? 'Pas encore d’astuce écrite ici. Elle se trouve dans le lien ci‑dessous.' : 'Pas encore d’astuce écrite ici.')
        : r.url ? 'Pas encore de recette écrite ici. Les étapes se trouvent dans le lien ci‑dessous.'
        : 'Pas encore de recette écrite ici.'));
    }
    if (r.tips && r.tips.length) {
      s2.appendChild(el('p', 'tips-title', 'Astuces'));
      var tl = el('ul', 'tips'); r.tips.forEach(function (x) { tl.appendChild(el('li', null, x)); }); s2.appendChild(tl);
    }
    if (r.url && !bare) s2.appendChild(ext(r.url, 'btn', r.btn || 'Ouvrir ↗'));
    (more || view).appendChild(s2);
    if (r.desc) {
      var dd = el('details', 'sheet descbox'); dd.appendChild(el('summary', null, 'Description de la vidéo'));
      dd.appendChild(el('p', 'desctext', r.desc)); (more || view).appendChild(dd);
    }
    if (!tip) pairSection(r);
    if (canEdit()) {
      var rb = el('div', 'rowbtns');
      rb.appendChild(link('#modifier/' + r.id, 'btn ghost', tip ? 'Modifier cette astuce' : 'Modifier cette recette'));
      view.appendChild(rb);
      var rmErr = el('p', 'perr'); rmErr.setAttribute('role', 'alert'); var rmSt = el('p', 'status'); rmSt.setAttribute('aria-live', 'polite');
      view.appendChild(removeControl(r, rmErr, rmSt, tip ? 'Retirer cette astuce' : 'Retirer cette recette'));
      view.appendChild(rmErr); view.appendChild(rmSt);
    }
    // Origine, repas, statut et date : toujours tout en bas de la fiche
    var m = el('div', 'meta foot-meta');
    m.appendChild(el('span', 'tag src', r.src));
    mealsOf(r).forEach(function (id) { m.appendChild(el('span', 'tag', mById[id].label)); });
    if (r.status) { var stt = sById[r.status]; m.appendChild(el('span', 'tag st st-' + r.status, (stt.mark !== stt.label ? stt.mark + ' ' : '') + stt.label)); }
    var dt = fmt(r.date);
    if (dt) m.appendChild(el('span', 'date', (r.src === 'Ajoutée' ? 'Ajoutée le ' : 'Partagée le ') + dt));
    view.appendChild(m);
  }

  /* « Se marie avec » : associations entre fiches */
  var SIDE_TYPES = { accomp: 1, sauces: 1, salades: 1 };
  var MAIN_TYPES = { plats: 1, tajines: 1, sandwichs: 1, soupes: 1 };
  // Liste à cocher des associations d'une fiche ; utilisée sur la fiche et dans l'onglet Repas.
  function pairPicker(r, perr, mount, onClose) {
    perr.textContent = '';
    var initial = Object.create(null), sel = Object.create(null);
    partnersOf(r).forEach(function (x) { initial[x.id] = 1; sel[x.id] = 1; });
    var groups = SIDE_TYPES[r.type] ? MAIN_TYPES : SIDE_TYPES;   // depuis un accompagnement : les plats ; sinon : accompagnements, sauces, salades
    var box = el('div', 'pairpick');
    box.appendChild(el('p', 'help', 'Cochez tout ce qui va avec « ' + r.name + ' », puis enregistrez.'));
    var inp = el('input'); inp.type = 'search'; inp.id = 'pq'; inp.placeholder = 'Chercher dans tout le carnet'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Chercher une recette à associer');
    var res = el('div', 'pairres'), hint = el('p', 'help');
    var bar = el('div', 'pairbar');
    var saveB = el('button', 'btn', 'Enregistrer'); saveB.type = 'button';
    var cancel = el('button', 'btn ghost', 'Annuler'); cancel.type = 'button';
    function changes() {
      var addL = [], delL = [];
      Object.keys(sel).forEach(function (id) { if (sel[id] && !initial[id]) addL.push(id); });
      Object.keys(initial).forEach(function (id) { if (!sel[id]) delL.push(id); });
      return { add: addL, del: delL };
    }
    function sync() {
      var c = changes(), n = c.add.length + c.del.length;
      saveB.disabled = !n;
      saveB.textContent = n ? 'Enregistrer (' + n + (n > 1 ? ' changements)' : ' changement)') : 'Enregistrer';
    }
    function item(x) {
      var lab = el('label', 'pairchk t-' + x.type), cb = el('input'); cb.type = 'checkbox'; cb.value = x.id; cb.checked = !!sel[x.id];
      cb.onchange = function () { sel[x.id] = cb.checked ? 1 : 0; sync(); };
      lab.appendChild(cb); lab.appendChild(thumbBox(x)); lab.appendChild(el('span', 'rn', x.name));
      return lab;
    }
    function block(title, items) {
      if (!items.length) return;
      if (title) res.appendChild(el('h3', 'pairh', title));
      var ul = el('ul', 'rows'); items.forEach(function (x) { var li = el('li'); li.appendChild(item(x)); ul.appendChild(li); }); res.appendChild(ul);
    }
    function fill() {
      var ok = function (x) { return x.id !== r.id && !isTip(x); };
      var found = searchRecipes(inp.value), n = 0;
      res.textContent = '';
      if (found) {
        var list = found.filter(ok); n = list.length;
        block('', list.slice(0, 30));
        hint.textContent = !n ? 'Aucune recette ne correspond.' : n > 30 ? 'Les 30 premières sur ' + n + ' : précisez la recherche.' : '';
      } else {
        var shown = Object.create(null);
        order.forEach(function (tid) {
          if (!groups[tid]) return;
          var items = R.filter(function (x) { return x.type === tid && ok(x); }).sort(function (a, b) { return a.name.localeCompare(b.name, 'fr'); });
          items.forEach(function (x) { shown[x.id] = 1; }); n += items.length;
          block(tById[tid].label, items);
        });
        var others = partnersOf(r).filter(function (x) { return !shown[x.id]; });   // déjà associées, hors de ces types : restent visibles pour pouvoir les décocher
        block('Autres associations', others); n += others.length;
        hint.textContent = n ? '' : 'Rien à proposer ici : utilisez la recherche pour associer une autre recette.';
      }
    }
    function shut() { if (box.parentNode) box.parentNode.removeChild(box); }
    cancel.onclick = function () { shut(); onClose(); };
    saveB.onclick = function () {
      var c = changes(); if (!(c.add.length + c.del.length)) return;
      perr.textContent = ''; saveB.disabled = true; cancel.disabled = true; saveB.textContent = 'Enregistrement…';
      var msg = 'Associations de « ' + r.name + ' » :' + (c.add.length ? ' +' + c.add.length : '') + (c.del.length ? ' −' + c.del.length : '');
      commit({ pairs: { id: r.id, add: c.add, del: c.del } }, msg).then(function () { shut(); route(true); },
        function (e) { cancel.disabled = false; sync(); perr.textContent = writeError(e); });
    };
    inp.addEventListener('input', fill);
    bar.appendChild(saveB); bar.appendChild(cancel);
    box.appendChild(inp); box.appendChild(hint); box.appendChild(res); box.appendChild(bar);
    mount(box); fill(); sync();
    try { box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }
  function thumbBox(x) {
    return fillThumb(el('span', 'th'), x);
  }
  function pairSection(r) {
    var partners = partnersOf(r), edit = canEdit();
    if (!partners.length && !edit) return;
    var sec = el('section', 'sheet pairs'); sec.setAttribute('aria-labelledby', 'h-pair');
    var h = el('h2', null, 'Se marie avec'); h.id = 'h-pair'; sec.appendChild(h);
    var perr = el('p', 'perr'); perr.setAttribute('role', 'alert');
    function rowFor(x) {
      var inner = el('span', 'row prow t-' + x.type);
      inner.appendChild(thumbBox(x)); inner.appendChild(el('span', 'rn', x.name)); inner.appendChild(el('span', 'ptype', tById[x.type].label));
      return inner;
    }
    function send(other, on, btns) {
      perr.textContent = ''; btns.forEach(function (b) { b.disabled = true; });
      commit({ pair: [r.id, other.id], on: on }, (on ? 'Associe : ' : 'Dissocie : ') + r.name + ' + ' + other.name).then(function () { route(true); },
        function (e) { btns.forEach(function (b) { b.disabled = false; }); perr.textContent = writeError(e); });
    }
    if (partners.length) {
      var ul = el('ul', 'rows pairlist');
      partners.forEach(function (x) {
        var li = el('li', 'pairli'), a = link('#' + x.id, 'pairlink'); a.appendChild(rowFor(x)); li.appendChild(a);
        if (edit) {
          var rm = el('button', 'unpair', '×'); rm.type = 'button'; rm.setAttribute('aria-label', 'Retirer l’association avec ' + x.name);
          rm.onclick = function () { send(x, false, [rm]); };
          li.appendChild(rm);
        }
        ul.appendChild(li);
      });
      sec.appendChild(ul);
    } else sec.appendChild(el('p', 'note', 'Aucune association pour l’instant.'));
    if (edit) {
      var add = el('button', 'btn ghost', partners.length ? 'Modifier les associations…' : 'Associer…'); add.type = 'button';
      add.onclick = function () {
        add.hidden = true;
        pairPicker(r, perr, function (box) { sec.insertBefore(box, perr); }, function () { add.hidden = false; add.focus(); });
      };
      sec.appendChild(add);
    }
    sec.appendChild(perr);
    view.appendChild(sec);
  }

  /* Ajouter / modifier */
  function lines(s, max, strip) {
    return s.split(/\r?\n/).map(function (x) { x = x.trim(); return strip ? x.replace(/^(\d+\s*[.)]\s*|[-•*]\s+)/, '') : x; })
      .filter(Boolean).slice(0, max).map(function (x) { return x.slice(0, 600); });
  }
  function newId() { return 'r-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function field(id, label, control, help) {
    var d = el('div', 'field');
    var l = el('label', 'lbl', label); l.htmlFor = id;
    d.appendChild(l); d.appendChild(control);
    if (help) d.appendChild(el('p', 'help', help));
    return d;
  }
  function textInput(id, value, max, ph) {
    var i = el('input'); i.type = 'text'; i.id = id; i.maxLength = max; if (ph) i.placeholder = ph; if (value) i.value = value; return i;
  }
  function textArea(id, value, ph) { var t = el('textarea'); t.id = id; if (ph) t.placeholder = ph; if (value) t.value = value; return t; }

  function linkInfo(u) {
    var h = '';
    try { h = new URL(u).hostname.toLowerCase().replace(/^(www|m)\./, ''); } catch (e) {}
    if (/(^|\.)youtube\.com$|^youtu\.be$/.test(h)) return { label: 'YouTube', btn: 'Voir la vidéo ↗' };
    if (/(^|\.)facebook\.com$|^fb\.watch$|^fb\.com$/.test(h)) return { label: 'Facebook', btn: 'Voir le reel ↗' };
    if (/(^|\.)instagram\.com$/.test(h)) return { label: 'Instagram', btn: 'Voir le reel ↗' };
    if (/(^|\.)tiktok\.com$/.test(h)) return { label: 'TikTok', btn: 'Voir la vidéo ↗' };
    return { label: h ? 'sur ' + h : 'sur un site', btn: 'Ouvrir le lien ↗' };
  }
  // Origine de la recette (pastille dans les listes) : YouTube : pictogramme générique ; Facebook : logo fourni par l'utilisateur
  var SRC_SVG = {
    YouTube: '<circle cx="12" cy="12" r="12" fill="var(--src-yt)"/><path d="M9.5 7.6v8.8l7.2-4.4z" fill="var(--src-on)"/>',
    Facebook: '',
    Maison: '<circle cx="12" cy="12" r="12" fill="var(--src-home)"/><path d="M12 5.6 5.4 11.2h1.9v6.4h3.4v-4h2.6v4h3.4v-6.4h1.9z" fill="var(--src-on)"/>'
  };
  var SRC_RANK = { YouTube: 0, Facebook: 1, Maison: 2 };
  var FB_LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAKHmlDQ1BJQ0MgUHJvZmlsZQAAeJy1VldUk9ka/f7/Ty+0BKQTejNUgQAiJbSISpFuIyQBQgkYEkDFhogKjigiIqgIMijigGMBZFARC7ZBsfcJMiio42DBhspdgQe9687j3P1wznf2+vZZ39nnZQNQhwAAUADIkMikEUF+rNi4eBbxHmCgB5pgBkZ8QXYW/C+Q7+X725OnG2zlav3R63HLm6jmPL/Pf15a407/B+2PUBOKsgUAiD8ALEmMjYsHQLoAgJkYGcEFQG4CkGjCDKEQgKwAgPXJEz2UFGVP8g896fIMMQAlX8lniPjZAJTNAGCWmJYlA6AcVfLSSe2FifoHrUwkSAGgPAQAWo5cJASgKH1ZlytTaqnK9zMFWVJlXQgAboIUvhCA2gkAUyfnn4BRttJAXgDX1dHd1ZXtxHZkJabzBWmsbAE/XXnrvw3lX01WZnsAVAsBWq8K5NKcSQ6nXPBAAVVggg4YgilYARucwA08wQcCYCaEQiTEwUIQQApkgBRyIR9WQxGUwGbYBlVQA/XQCM1wGNqgE07DebgM1+AWPAAFDMILGIH3MIYgCBGhIwxEBzFCzBFbxAnhIDOQAGQWEoHEIQlIMiJB5Eg+sgYpQcqQKqQWaUR+RY4jp5GLSB9yD+lHhpE3yGcUQ2koEzVALVB7lIP6oiFoJLoATUYXo0vRQnQTWonWoQfRVvQ0ehm9hSrQF+goBhgV08KMMTbGwbhYKBaPJWFSbAVWjFVgdVgz1oH1YDcwBfYS+4Qj4Bg4Fo6N88QF46JwAtxi3ArcRlwVbj+uFXcWdwPXjxvBfcPT8fp4W7wHnoePxSfjc/FF+Ap8A/4Y/hz+Fn4Q/55AIGgRLAluhGBCHCGVsIywkbCL0ELoIvQRBgijRCJRh2hL9CKGEvlEGbGIuIN4kHiKeJ04SPxIopKMSE6kQFI8SUIqIFWQDpBOkq6TnpHGyGpkc7IHOZQsJC8hl5LryR3kq+RB8hhFnWJJ8aJEUlIpqymVlGbKOcpDylsqlWpCdaeGU8XUVdRK6iHqBWo/9RNNg2ZD49Lm0+S0TbR9tC7aPdpbOp1uQfehx9Nl9E30RvoZ+mP6RxWGip0KT0WoslKlWqVV5brKK1Wyqrmqr+pC1aWqFapHVK+qvlQjq1mocdX4aivUqtWOq91RG1VnqDuqh6pnqG9UP6B+UX1Ig6hhoRGgIdQo1NircUZjgIExTBlchoCxhlHPOMcYZBKYlkweM5VZwvyF2csc0dTQnKYZrZmnWa15QlOhhWlZaPG00rVKtQ5r3db6PMVgiu8U0ZQNU5qnXJ/yQVtP20dbpF2s3aJ9S/uzDksnQCdNZ4tOm84jXZyujW64bq7ubt1zui/1mHqeegK9Yr3Devf1UX0b/Qj9Zfp79a/ojxoYGgQZZBnsMDhj8NJQy9DHMNWw3PCk4bARw2iGkdio3OiU0XOWJsuXlc6qZJ1ljRjrGwcby41rjXuNx0wsTaJMCkxaTB6ZUkw5pkmm5abdpiNmRmazzfLNmszum5PNOeYp5tvNe8w/WFhaxFiss2izGLLUtuRZLrVssnxoRbfytlpsVWd105pgzbFOs95lfc0GtXGxSbGptrlqi9q62optd9n2TcVPdZ8qmVo39Q6bxvZl57Cb2P12Wnaz7Ars2uxe2ZvZx9tvse+x/+bg4pDuUO/wwFHDcaZjgWOH4xsnGyeBU7XTTWe6c6DzSud259fTbKeJpu2edteF4TLbZZ1Lt8tXVzdXqWuz67CbmVuC2063OxwmJ4yzkXPBHe/u577SvdP9k4erh8zjsMffnmzPNM8DnkPTLaeLptdPH/Ay8eJ71XopZrBmJMzYM0PhbezN967zfuJj6iP0afB55mvtm+p70PeVn4Of1O+Y3weuB3c5t8sf8w/yL/bvDdAIiAqoCngcaBKYHNgUOBLkErQsqCsYHxwSvCX4Ds+AJ+A18kZmus1cPvNsCC1kbkhVyJNZNrOkszpmo7Nnzt46++Ec8zmSOW2hEMoL3Rr6KMwybHHYb+GE8LDw6vCnEY4R+RE9cxlzF809MPd9pF9kaeSDKKsoeVR3tGr0/OjG6A8x/jFlMYpY+9jlsZfjdOPEce3xxPjo+Ib40XkB87bNG5zvMr9o/u0FlgvyFlxcqLswfeGJRaqL+IuOJOATYhIOJHzhh/Lr+KOJvMSdiSMCrmC74IXQR1guHBZ5icpEz5K8ksqShpK9krcmD6d4p1SkvBRzxVXi16nBqTWpH9JC0/aljafHpLdkkDISMo5LNCRpkrOZhpl5mX1ZtllFWYrFHou3LR6RhkgbspHsBdntMqYsS3ZFbiVfK+/PmZFTnfMxNzr3SJ56niTvyhKbJRuWPFsauPTnZbhlgmXd+cb5q/P7l/sur12BrEhc0b3SdGXhysFVQav2r6asTlv9e4FDQVnBuzUxazoKDQpXFQ6sDVrbVKRSJC26s85zXc163Hrx+t4Nzht2bPhWLCy+VOJQUlHyZaNg46WfHH+q/Gl8U9Km3lLX0t2bCZslm29v8d6yv0y9bGnZwNbZW1vLWeXF5e+2Ldp2sWJaRc12ynb5dkXlrMr2HWY7Nu/4UpVSdavar7plp/7ODTs/7BLuur7bZ3dzjUFNSc3nPeI9d2uDalvrLOoq9hL25ux9Wh9d3/Mz5+fGBt2Gkoav+yT7FPsj9p9tdGtsPKB/oLQJbZI3DR+cf/DaL/6/tDezm2tbtFpKDsEh+aHnvyb8evtwyOHuI5wjzUfNj+48xjhW3Iq0LmkdaUtpU7THtfcdn3m8u8Oz49hvdr/t6zTurD6heaL0JOVk4cnxU0tPjXZldb08nXx6oHtR94MzsWdung0/23su5NyF84Hnz/T49py64HWh86LHxeOXOJfaLrtebr3icuXY7y6/H+t17W296na1/Zr7tY6+6X0nr3tfP33D/8b5m7ybl2/NudV3O+r23Tvz7yjuCu8O3Uu/9/p+zv2xB6se4h8WP1J7VPFY/3HdH9Z/tChcFSf6/fuvPJn75MGAYODFn9l/fhksfEp/WvHM6FnjkNNQ53Dg8LXn854Pvsh6Mfay6C/1v3a+snp19G+fv6+MxI4Mvpa+Hn+z8a3O233vpr3rHg0bffw+4/3Yh+KPOh/3f+J86vkc8/nZWO4X4pfKr9ZfO76FfHs4njE+/kM2seMFcFnfc4m/KIkvT5exlIGFm5meKZey5mbxBSIWm6UMMf+3nJK4A6BtLYD2/e8cAIRNbpO5bQLIP1yjBPpdh2kBYM4AaP13LrMOgDMKgG3OFidPcNyISNYPPrAjREkiqUgiELGixaJcsSSZxc2UCMUycaaEJZaw/sumf9mGH3z4npllojzZxJyZWUuk4uQUGYsnkYmkEr5yIn76xO9IlTNmZ0plYnnGVJaTg4M7QHaSs9OkUzR/APwf4+NvLQCI5QBfS8fHx2rHx7/WAWAPALrk/wEKP9n2cYUbIQAABPVJREFUeNrtm0toXFUYx//fd86duTNJbNIYNFH7MIKVRoX6Wtj6gKKgRZdWUg2SjSDiRqi4iCAu7FLEjZCNpgt3uupCocaFIFJciGittXVhNGmmec/j3nvO5+LemcZm7uSmNnUe98CF4T7O3O93vveZIQB48tjkyxbZicB4e2CFARDacwiYrVbORUbl3dNT45/Q46OTx6xkPhWxEOu3sexXGBA7IGIweS+xtXRCxMIa37a/8ABAsMa3IhbW0gktIkMiPoiI0SGDiDjS9iEWgXTGym/UBAHa2uElosDo8KFby3YBIooUeL1fX/dZwjMibQKAiMBMsFbgBwZBYGGsQCIJKSJDBHB0LzNBK259AEoxKpUAxbIPN6Mx0J/HLTd3o+8mFxlHQyAwJgRT8QxKZR/Fso/VNQ8rqxVIqwJgIlgRLC6XsHuoF08dHMbBB3dh+I4+9HRnGz5rjGBppYxX3voCs/MrcBxd05aWAMBMqHgGzITXRh/Gi0dGNghtrdT1DwBBKcKOHheKqfU0IBQ+wI4eF++/eRgH9g/WVrXqAInC++omuZHEQWAhrRYFiMIXd7MOPpx4Bnfv7UcQWCjFUIq2PFdi6M3k7YtlH2+/eqgmvNa8JWGuSeuaRfVX1zw89tBuPH1oGMaEwndWIkTA6HP3hbabYNlFAAkLmX+dIwKMldYBQEQoVwLctWsnDuwfBAFQ3BiAtQJmqmWFV4+cq2OvNR2Aque//55b4WiGsdIQgEgofKns47c/FrC4Ut4QFoPAolzxwQkgNIUJiAD77uxfF8soVngiwudf/oKPPzuD+YUi/MCG1UD1MQlNKO9qKMUNk6CmACAi0IoxONDTMIZV1f77H2cw8cFp5FwHblbDzcabSUuYgAigNdeyPWpwHwCcmj4HjlY4XP2WD4OhWm9WvXF0+a9Lq1CKtuTpWyIRShQnAfi+wfXMjjq+I5QCSHuCN6jSY+bYa8omN2vFFFWIDCKJDa1NEwYJQGAEayulWACebxGYZC+8vFrB5aUSPC+IFVJrRlfOSdQY1du98n5gMbCzC0efHYnvAxjBQF8+US3//OF9eODeIWQctUFAEQET4c+5FXz93UVkHN4Ugt7uQscLLIYGuvHG2COJn2nU5Dh6ZGTTOb769necmj4HN5uDMbY5TMAYWytX6yc6yZofxgriltWYsIP064VC8znBsDD57zlMWClS7BcpJswV1kJNSuAE2ioMVqvo2fkwXZZOygMk8h+BsZhfKEIrThQF2kcDImmXlstYWC5HxVUHmUB1tQuLJawWvXBjpJk0QKTxsRVVbzTPbGENFc+AmJorClSP61IUU72NVKo5QGNslE9sTpYefWFStlN4K4K862DPbb0Ns8V3Xn8Ce2/vrbW+6mkQEfDeR9/g7IUCXFdD1qXCIuHPPS4V1jB3uQit6P9Phas7vcWSjx9+/ju+FvAsiiU/0XxnLxRw5qcZdOUzG2sBARyH4WhGU/1AgpnQlXNiATjaxm54Xj1yWY2ufAZdOaduMSQiW/IpN6wpGle5ESXv4FZNytorR9oQSQGkAFIAKYAUQAogBZACSAGkAFIAKYAUQAogBXAtAKSD5RcmAnUmAwERiIlohtiBiNiOEV3Ehv8fphlmluNEDFYOd4YmCFg5TMRgluM8fXJ8SrM3ppQ6D1amzX2CgJVRSp3X7I1Nnxyf+gdcEzNGRSOUzAAAAABJRU5ErkJggg==';   // logo fourni par l'utilisateur, 64 px
  function srcOf(r) {
    var l = r.url ? linkInfo(r.url).label : '';
    if (SRC_SVG.hasOwnProperty(l)) return l;
    return (r.src === 'YouTube' || r.src === 'Facebook') ? r.src : 'Maison';   // ni YouTube ni Facebook : « maison »
  }
  function byManual(list) {   // ordre choisi à la main s'il existe (fiches sans rang en tête), sinon regroupement par origine
    var base = bySrc(list);
    if (!list.some(function (r) { return r.pos !== undefined; })) return base;
    var at = Object.create(null); base.forEach(function (r, k) { at[r.id] = k; });
    return base.slice().sort(function (a, b) {
      return (a.pos === undefined ? -1 : a.pos) - (b.pos === undefined ? -1 : b.pos) || at[a.id] - at[b.id];
    });
  }
  function bySrc(list) { return list.slice().sort(function (a, b) { return SRC_RANK[srcOf(a)] - SRC_RANK[srcOf(b)]; }); }
  function srcBadge(r) {
    var s = srcOf(r); if (!s) return null;
    var b = el('span', 'src'); b.title = s; b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'Origine : ' + (s === 'Maison' ? 'maison' : s));
    if (s === 'Facebook') { var im = el('img'); im.src = FB_LOGO; im.alt = ''; im.width = 24; im.height = 24; b.appendChild(im); }
    else b.innerHTML = '<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">' + SRC_SVG[s] + '</svg>';
    return b;
  }
  var VG = {"poulet":"<rect width=\"64\" height=\"44\" fill=\"#FCE6D2\"/><ellipse cx=\"32\" cy=\"38\" rx=\"22\" ry=\"3.5\" fill=\"#E9C9AC\"/><g transform=\"rotate(-28 32 22)\"><rect x=\"35\" y=\"19\" width=\"15\" height=\"5\" rx=\"2.5\" fill=\"#FFF8EE\"/><circle cx=\"50\" cy=\"18.6\" r=\"3.2\" fill=\"#FFF8EE\"/><circle cx=\"50\" cy=\"24.4\" r=\"3.2\" fill=\"#FFF8EE\"/><path d=\"M14 21.5c0-7 6-11.5 13-11.5 6 0 10 4 11 8.5l1 3-1 3c-1 4.5-5 8.5-11 8.5-7 0-13-4.5-13-11.5z\" fill=\"#C46A2B\"/><path d=\"M18 17c2-3.5 6-5 10-5\" stroke=\"#E79B5C\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"/></g>","gateau":"<rect width=\"64\" height=\"44\" fill=\"#FBE3EA\"/><ellipse cx=\"32\" cy=\"35.5\" rx=\"22\" ry=\"3.4\" fill=\"#EFC3CF\"/><path d=\"M14 18v15a18 4 0 0 0 36 0V18z\" fill=\"#E3A961\"/><path d=\"M14 25.5a18 4 0 0 0 36 0v3a18 4 0 0 1-36 0z\" fill=\"#FFF4DE\"/><ellipse cx=\"32\" cy=\"18\" rx=\"18\" ry=\"4.2\" fill=\"#F7A8B8\"/><path d=\"M14 18c0 2 1 4.5 2.4 4.5S18 20 19.5 20.5s1 4 2.6 4 1.3-3.4 2.9-3.4 1.3 3 3 3 1.3-2.6 2.9-2.6 1.4 3.2 3 3.2 1.4-3.6 3-3.6 1.3 2.6 3 2.6 1.2-3 2.8-3.4 1.7 2.4 3 1.6c1.3-.8 1.8-3 1.8-4.9\" fill=\"#F7A8B8\"/><circle cx=\"32\" cy=\"13.2\" r=\"3.2\" fill=\"#D83A55\"/><circle cx=\"31\" cy=\"12.2\" r=\".9\" fill=\"#FFB3C1\"/><path d=\"M32.6 10.2c.6-2.4 2.4-3.6 4.4-3.6\" stroke=\"#3E8E36\" stroke-width=\"1.2\" stroke-linecap=\"round\" fill=\"none\"/>","oeuf":"<rect width=\"64\" height=\"44\" fill=\"#E3EEFA\"/><ellipse cx=\"32\" cy=\"23\" rx=\"22\" ry=\"15\" fill=\"#4A5A70\"/><ellipse cx=\"32\" cy=\"22\" rx=\"20\" ry=\"13\" fill=\"#5E7089\"/><path d=\"M51 16 60 10\" stroke=\"#4A5A70\" stroke-width=\"4\" stroke-linecap=\"round\"/><path d=\"M20 22c-2-6 4-10 9-8 3-3 10-2 11 3 5 1 6 7 2 9 0 4-6 6-10 4-4 3-11 1-11-3-3 0-3-4-1-5z\" fill=\"#FFFFFF\"/><circle cx=\"32\" cy=\"22\" r=\"5\" fill=\"#F6B42A\"/><circle cx=\"30.4\" cy=\"20.4\" r=\"1.4\" fill=\"#FFE29A\"/>","chocolat":"<rect width=\"64\" height=\"44\" fill=\"#F1E3D6\"/><ellipse cx=\"32\" cy=\"35\" rx=\"24\" ry=\"5\" fill=\"#FFFFFF\"/><ellipse cx=\"32\" cy=\"34\" rx=\"20\" ry=\"3.4\" fill=\"#F4ECE4\"/><circle cx=\"21\" cy=\"27\" r=\"7\" fill=\"#6B3A22\"/><circle cx=\"43\" cy=\"27\" r=\"7\" fill=\"#6B3A22\"/><circle cx=\"32\" cy=\"21\" r=\"7.5\" fill=\"#7A4429\"/><path d=\"M26 18.5c3 1.5 6 1.5 11-1M15.5 25c3 1.5 8 1 11-1M37.5 25c3 1.5 8 1 11-1\" stroke=\"#C99872\" stroke-width=\"1.4\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"29\" cy=\"18\" r=\"1.3\" fill=\"#A86A45\"/><circle cx=\"18.5\" cy=\"24.5\" r=\"1.1\" fill=\"#8C5434\"/><circle cx=\"40.5\" cy=\"24.5\" r=\"1.1\" fill=\"#8C5434\"/>","pain":"<rect width=\"64\" height=\"44\" fill=\"#FFEFD2\"/><ellipse cx=\"32\" cy=\"38.5\" rx=\"20\" ry=\"3\" fill=\"#EBCFA0\"/><path d=\"M17 37V20c-3-1-4-4-3-6 1-4 6-6 18-6s17 2 18 6c1 2 0 5-3 6v17z\" fill=\"#B9773A\"/><path d=\"M20 35V19c-2-.7-3-2.6-2.4-4 .8-2.6 5-4 14.4-4s13.6 1.4 14.4 4c.6 1.4-.4 3.3-2.4 4v16z\" fill=\"#F2C47E\"/><path d=\"M24 26c4-2 10-2 16 0\" stroke=\"#E2A75A\" stroke-width=\"1.6\" stroke-linecap=\"round\" fill=\"none\"/><rect x=\"25\" y=\"28\" width=\"14\" height=\"4\" rx=\"2\" fill=\"#FFE07A\"/>","pancakes":"<rect width=\"64\" height=\"44\" fill=\"#FFF3D3\"/><ellipse cx=\"32\" cy=\"38\" rx=\"21\" ry=\"3.5\" fill=\"#FFFFFF\"/><ellipse cx=\"32\" cy=\"33\" rx=\"17\" ry=\"4\" fill=\"#C98340\"/><ellipse cx=\"32\" cy=\"31.5\" rx=\"17\" ry=\"4\" fill=\"#E8B26A\"/><ellipse cx=\"32\" cy=\"27\" rx=\"16\" ry=\"4\" fill=\"#C98340\"/><ellipse cx=\"32\" cy=\"25.5\" rx=\"16\" ry=\"4\" fill=\"#E8B26A\"/><ellipse cx=\"32\" cy=\"21\" rx=\"15\" ry=\"4\" fill=\"#C98340\"/><ellipse cx=\"32\" cy=\"19.5\" rx=\"15\" ry=\"4\" fill=\"#EDBC76\"/><path d=\"M20 19.5c4-3 20-3 24 0-2 1.5-4 1-5 4-1-2-3-1.5-4 1-1-3-5-2-6-1-2-2-6-1-9-4z\" fill=\"#A85A1E\" opacity=\".85\"/><circle cx=\"28\" cy=\"16.5\" r=\"2.6\" fill=\"#FFF6C8\" stroke=\"#E7D27A\" stroke-width=\".8\"/><circle cx=\"35\" cy=\"16\" r=\"2.6\" fill=\"#FFF6C8\" stroke=\"#E7D27A\" stroke-width=\".8\"/>","poisson":"<rect width=\"64\" height=\"44\" fill=\"#DDEFF5\"/><ellipse cx=\"32\" cy=\"27\" rx=\"24\" ry=\"10\" fill=\"#FFFFFF\"/><ellipse cx=\"32\" cy=\"27\" rx=\"19\" ry=\"7\" fill=\"#F1F5F8\"/><path d=\"M14 26c4-7 15-9 23-6 3 1 5 3 7 5 2-2 5-4 8-4-1 2-2 4-2 5s1 3 2 5c-3 0-6-2-8-4-2 2-4 4-7 5-8 3-19 1-23-6z\" fill=\"#8FA7B6\"/><path d=\"M22 22.5l3 7M27 21.5l3 8M32 21.5l3 8M37 22.5l2.6 6.6\" stroke=\"#5E7787\" stroke-width=\"1.2\" stroke-linecap=\"round\"/><circle cx=\"18.5\" cy=\"25\" r=\"1.3\" fill=\"#1F2D36\"/><circle cx=\"44\" cy=\"31.5\" r=\"4\" fill=\"#F7D64A\"/><circle cx=\"44\" cy=\"31.5\" r=\"2.8\" fill=\"#FBEA97\"/><path d=\"M44 28.7v5.6M41.2 31.5h5.6\" stroke=\"#F7D64A\" stroke-width=\".7\"/>","viande":"<rect width=\"64\" height=\"44\" fill=\"#F6E0D8\"/><ellipse cx=\"32\" cy=\"35.5\" rx=\"21\" ry=\"3.4\" fill=\"#E8C4B6\"/><path d=\"M15 22c0-6 7-10 15-10 9 0 18 3 19 10 1 6-4 12-15 12-12 0-19-5-19-12z\" fill=\"#E9B7A1\"/><path d=\"M17 22c0-4.8 6-8 13-8 8 0 16 2.6 16.8 8.2.7 5-3.6 9.8-13.3 9.8-10.4 0-16.5-4-16.5-10z\" fill=\"#8E3B2A\"/><path d=\"M22 17l14 13M28 15l15 13M20 23l9 8\" stroke=\"#5E2216\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><path d=\"M44 11c2 1 3 3 2.6 5M46 11.5c-2.4.2-3.8 1.4-4 3\" stroke=\"#4E8A3A\" stroke-width=\"1.4\" stroke-linecap=\"round\" fill=\"none\"/>","pates":"<rect width=\"64\" height=\"44\" fill=\"#FFF0CF\"/><ellipse cx=\"32\" cy=\"37\" rx=\"19\" ry=\"2.6\" fill=\"#EAD7A8\"/><path d=\"M12 21h40c0 9-8 15-20 15S12 30 12 21z\" fill=\"#FFFFFF\"/><path d=\"M12 21h40\" stroke=\"#E8E2D2\" stroke-width=\"1.2\"/><path d=\"M15 21c2-6 6-9 11-9 4-2 10-2 13 1 5 0 9 4 10 8z\" fill=\"#F2C14E\"/><path d=\"M18 19c3-3 6-3 9-1s6 2 9-1 7-2 10 1M20 15.5c3-1.5 6-1 8 .5s5 1.5 8-.5\" stroke=\"#D99E22\" stroke-width=\"1.1\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M25 14c2-3 9-4 13-1 2 2 0 5-5 5s-9-1-8-4z\" fill=\"#D6402F\"/><path d=\"M33 11.6c1.6-1.6 4-1.8 5.2-1-1 1.4-3.2 2-5.2 1z\" fill=\"#3E8E36\"/>","riz":"<rect width=\"64\" height=\"44\" fill=\"#EEF1E4\"/><ellipse cx=\"32\" cy=\"37\" rx=\"18\" ry=\"2.6\" fill=\"#D9DCC9\"/><path d=\"M13 22h38c0 8-8 14-19 14s-19-6-19-14z\" fill=\"#3F6FC7\"/><path d=\"M15.5 27h33\" stroke=\"#7FA3E6\" stroke-width=\"1.6\"/><path d=\"M14 22c0-7 8-11 18-11s18 4 18 11z\" fill=\"#FFFFFF\"/><g fill=\"#E6E6DC\"><ellipse cx=\"22\" cy=\"18\" rx=\"1.4\" ry=\".7\"/><ellipse cx=\"28\" cy=\"15\" rx=\"1.4\" ry=\".7\" transform=\"rotate(30 28 15)\"/><ellipse cx=\"35\" cy=\"16\" rx=\"1.4\" ry=\".7\"/><ellipse cx=\"41\" cy=\"19\" rx=\"1.4\" ry=\".7\" transform=\"rotate(-30 41 19)\"/><ellipse cx=\"31\" cy=\"19.5\" rx=\"1.4\" ry=\".7\"/><ellipse cx=\"25\" cy=\"20.5\" rx=\"1.4\" ry=\".7\" transform=\"rotate(20 25 20.5)\"/><ellipse cx=\"38\" cy=\"13.5\" rx=\"1.2\" ry=\".6\"/></g><path d=\"M40 9 54 4M42 11 55 7\" stroke=\"#B5783E\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>","soupe":"<rect width=\"64\" height=\"44\" fill=\"#FDEAD2\"/><ellipse cx=\"32\" cy=\"37\" rx=\"19\" ry=\"2.6\" fill=\"#EBCDA6\"/><path d=\"M12 22h40c0 9-8 15-20 15S12 31 12 22z\" fill=\"#D9672E\"/><path d=\"M14 27.5c6 2 30 2 36 0\" stroke=\"#F09A5E\" stroke-width=\"1.4\" fill=\"none\"/><ellipse cx=\"32\" cy=\"22\" rx=\"20\" ry=\"4.6\" fill=\"#B9521F\"/><ellipse cx=\"32\" cy=\"22\" rx=\"18\" ry=\"3.6\" fill=\"#F2A23A\"/><g fill=\"#E07B22\"><circle cx=\"25\" cy=\"22\" r=\"1.2\"/><circle cx=\"36\" cy=\"21\" r=\"1\"/><circle cx=\"31\" cy=\"23.2\" r=\"1\"/></g><g fill=\"#5FA046\"><circle cx=\"28\" cy=\"21\" r=\".8\"/><circle cx=\"39\" cy=\"22.6\" r=\".8\"/></g><path d=\"M25 15c-2-2 2-4 0-7M32 15c-2-2 2-4 0-7M39 15c-2-2 2-4 0-7\" stroke=\"#C9A98A\" stroke-width=\"1.4\" stroke-linecap=\"round\" fill=\"none\"/>","salade":"<rect width=\"64\" height=\"44\" fill=\"#E4F3DC\"/><ellipse cx=\"32\" cy=\"37\" rx=\"19\" ry=\"2.6\" fill=\"#C9DFBC\"/><path d=\"M12 22h40c0 9-8 15-20 15S12 31 12 22z\" fill=\"#FFFFFF\"/><path d=\"M12 22h40\" stroke=\"#E2E6DE\" stroke-width=\"1.2\"/><path d=\"M14 22c-1-5 4-8 8-6 1-4 7-5 10-2 3-3 9-2 10 2 4-1 8 2 7 6z\" fill=\"#5FAE45\"/><path d=\"M18 21c1-3 4-4 6-3M30 19c1-3 4-4 7-3M40 20c1-2 3-3 5-2\" stroke=\"#3E8E36\" stroke-width=\"1.2\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"24\" cy=\"18\" r=\"3\" fill=\"#E5402F\"/><circle cx=\"38\" cy=\"17\" r=\"3\" fill=\"#E5402F\"/><circle cx=\"23.2\" cy=\"17.2\" r=\".8\" fill=\"#FF9C8C\"/><circle cx=\"31\" cy=\"20\" r=\"2.6\" fill=\"#CFE6A9\" stroke=\"#6AA84F\" stroke-width=\".9\"/><circle cx=\"44\" cy=\"20.5\" r=\"2.2\" fill=\"#CFE6A9\" stroke=\"#6AA84F\" stroke-width=\".9\"/>","legumes":"<rect width=\"64\" height=\"44\" fill=\"#E9F3DE\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#CFE0BC\"/><path d=\"M15 34 21 14l6 20z\" fill=\"#F08A24\"/><path d=\"M18 26h4M19.5 21h3\" stroke=\"#C96A12\" stroke-width=\"1\" stroke-linecap=\"round\"/><path d=\"M21 14c-2-4-1-6 0-7M21 14c1-3 3-5 5-5M21 14c-2-2-4-3-6-2\" stroke=\"#4E9A3A\" stroke-width=\"1.6\" stroke-linecap=\"round\" fill=\"none\"/><ellipse cx=\"34\" cy=\"25\" rx=\"6.5\" ry=\"10\" fill=\"#6B3A8E\" transform=\"rotate(-18 34 25)\"/><path d=\"M36 15.4c2-1 4-.6 5 1-1.4.4-2.4 1.6-2.6 3-1.2-1.6-2.4-2.4-2.4-4z\" fill=\"#4E9A3A\"/><ellipse cx=\"31.6\" cy=\"23\" rx=\"1.4\" ry=\"4\" fill=\"#9A6BC0\" transform=\"rotate(-18 31.6 23)\"/><circle cx=\"46\" cy=\"29\" r=\"6\" fill=\"#E5402F\"/><path d=\"M43.5 23.6c1.4.8 3.4.8 5 0-1-.6-1.6-1.6-2.5-2-1 .5-1.6 1.4-2.5 2z\" fill=\"#4E9A3A\"/><ellipse cx=\"44\" cy=\"27\" rx=\"1.4\" ry=\"1\" fill=\"#FF9C8C\"/>","crepe":"<rect width=\"64\" height=\"44\" fill=\"#FFF1D4\"/><ellipse cx=\"32\" cy=\"34\" rx=\"23\" ry=\"5\" fill=\"#FFFFFF\"/><path d=\"M14 31 32 11l18 20z\" fill=\"#EDBA6C\"/><path d=\"M14 31 32 11l18 20c-6 2-30 2-36 0z\" fill=\"#E7AE5A\"/><path d=\"M32 11 26 31M32 11l7 20\" stroke=\"#D29545\" stroke-width=\".9\" fill=\"none\"/><g fill=\"#C98336\" opacity=\".7\"><circle cx=\"24\" cy=\"25\" r=\"1.3\"/><circle cx=\"33\" cy=\"20\" r=\"1.1\"/><circle cx=\"40\" cy=\"27\" r=\"1.4\"/><circle cx=\"29\" cy=\"28\" r=\"1\"/></g><path d=\"M20 29c3-1 5 1 8-1s6 1 9-1 5 1 8 0\" stroke=\"#7A3E16\" stroke-width=\"1.4\" stroke-linecap=\"round\" fill=\"none\"/>","boisson":"<rect width=\"64\" height=\"44\" fill=\"#E3EDFA\"/><ellipse cx=\"32\" cy=\"37.5\" rx=\"12\" ry=\"2.2\" fill=\"#C8D6EA\"/><path d=\"M22 11h20l-3 26H25z\" fill=\"#FFFFFF\" fill-opacity=\".75\" stroke=\"#B8C7DC\" stroke-width=\"1\"/><path d=\"M23.2 17h17.6l-2.3 19.4H25.5z\" fill=\"#A8693A\"/><path d=\"M23.2 17h17.6l-.4 3.4H23.6z\" fill=\"#F4E3CC\"/><rect x=\"27\" y=\"22\" width=\"5\" height=\"5\" rx=\"1\" fill=\"#FFFFFF\" fill-opacity=\".55\" transform=\"rotate(12 29.5 24.5)\"/><rect x=\"33\" y=\"25\" width=\"4.4\" height=\"4.4\" rx=\"1\" fill=\"#FFFFFF\" fill-opacity=\".5\" transform=\"rotate(-10 35 27)\"/><path d=\"M35 6 37.5 30\" stroke=\"#E5402F\" stroke-width=\"2\" stroke-linecap=\"round\"/>","biscuit":"<rect width=\"64\" height=\"44\" fill=\"#F4E8D6\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#E2CFB2\"/><circle cx=\"25\" cy=\"24\" r=\"10\" fill=\"#D49A55\"/><circle cx=\"40\" cy=\"25\" r=\"10\" fill=\"#E0AA66\"/><path d=\"M33 31c3-1 6-1 8-4\" stroke=\"#C48A47\" stroke-width=\"1\" fill=\"none\"/><g fill=\"#5A2E17\"><circle cx=\"21\" cy=\"20\" r=\"1.6\"/><circle cx=\"27\" cy=\"27\" r=\"1.5\"/><circle cx=\"24\" cy=\"24\" r=\"1.2\"/><circle cx=\"29\" cy=\"20\" r=\"1.2\"/><circle cx=\"37\" cy=\"21\" r=\"1.6\"/><circle cx=\"43\" cy=\"27\" r=\"1.6\"/><circle cx=\"40\" cy=\"25\" r=\"1.1\"/><circle cx=\"45\" cy=\"21.5\" r=\"1.2\"/><circle cx=\"36\" cy=\"28\" r=\"1.2\"/></g>","sauce":"<rect width=\"64\" height=\"44\" fill=\"#FCE7DA\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"18\" ry=\"2.8\" fill=\"#EBCBB7\"/><path d=\"M16 20h32l-2.6 13c-.4 2-2 3-4 3H22.6c-2 0-3.6-1-4-3z\" fill=\"#FFFFFF\"/><path d=\"M17.2 26h29.6\" stroke=\"#ECE6DE\" stroke-width=\"1.2\"/><ellipse cx=\"32\" cy=\"20\" rx=\"16\" ry=\"4\" fill=\"#E9E2D8\"/><ellipse cx=\"32\" cy=\"20\" rx=\"14\" ry=\"3\" fill=\"#E45E2C\"/><path d=\"M26 19.2c2-1 5-1.2 7-.4\" stroke=\"#F79A6A\" stroke-width=\"1\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M38 19 49 6\" stroke=\"#B9BEC6\" stroke-width=\"2.2\" stroke-linecap=\"round\"/><ellipse cx=\"37\" cy=\"20\" rx=\"3\" ry=\"1.6\" fill=\"#B9BEC6\" transform=\"rotate(-50 37 20)\"/>","pizza":"<rect width=\"64\" height=\"44\" fill=\"#FFE8D4\"/><ellipse cx=\"32\" cy=\"36\" rx=\"20\" ry=\"3\" fill=\"#EFCBAE\"/><path d=\"M12 12c13-4 27-4 40 0L32 36z\" fill=\"#F6C443\"/><path d=\"M12 12c13-4 27-4 40 0l-1.6 3c-12-3.6-25-3.6-36.8 0z\" fill=\"#C9822F\"/><g fill=\"#C8352B\"><circle cx=\"25\" cy=\"17\" r=\"2.6\"/><circle cx=\"38\" cy=\"17.5\" r=\"2.6\"/><circle cx=\"31\" cy=\"24\" r=\"2.4\"/><circle cx=\"33\" cy=\"30\" r=\"1.6\"/></g><g fill=\"#3E8E36\"><ellipse cx=\"30\" cy=\"16\" rx=\"1.6\" ry=\".9\" transform=\"rotate(20 30 16)\"/><ellipse cx=\"36\" cy=\"23\" rx=\"1.6\" ry=\".9\" transform=\"rotate(-30 36 23)\"/></g>","tajine":"<rect width=\"64\" height=\"44\" fill=\"#F6E2D2\"/><ellipse cx=\"32\" cy=\"36\" rx=\"23\" ry=\"3\" fill=\"#E5C3A8\"/><ellipse cx=\"32\" cy=\"31\" rx=\"22\" ry=\"5\" fill=\"#9E4A22\"/><ellipse cx=\"32\" cy=\"29.6\" rx=\"22\" ry=\"4.6\" fill=\"#C2622F\"/><path d=\"M15 29c4-10 10-19 17-21 7 2 13 11 17 21-10 3-24 3-34 0z\" fill=\"#C9693A\"/><path d=\"M15 29c10 3 24 3 34 0\" stroke=\"#F0C48A\" stroke-width=\"1.6\" fill=\"none\"/><path d=\"M22 22c6 1.6 14 1.6 20 0M27 15c3.4.8 6.6.8 10 0\" stroke=\"#F0C48A\" stroke-width=\"1.2\" fill=\"none\"/><circle cx=\"32\" cy=\"7.5\" r=\"2.6\" fill=\"#9E4A22\"/>","fromage":"<rect width=\"64\" height=\"44\" fill=\"#FFF5D4\"/><ellipse cx=\"32\" cy=\"36\" rx=\"21\" ry=\"3\" fill=\"#EADCA8\"/><path d=\"M13 22 44 12l7 6v15H13z\" fill=\"#F7C93A\"/><path d=\"M13 22 44 12l7 6-38 4z\" fill=\"#FCE07A\"/><path d=\"M13 22h38\" stroke=\"#E2B12C\" stroke-width=\"1\"/><g fill=\"#E2B12C\"><ellipse cx=\"20\" cy=\"27\" rx=\"2\" ry=\"2.4\"/><ellipse cx=\"31\" cy=\"29.5\" rx=\"2.6\" ry=\"2.2\"/><ellipse cx=\"42\" cy=\"26.5\" rx=\"1.8\" ry=\"2\"/><ellipse cx=\"26\" cy=\"25\" rx=\"1.2\" ry=\"1.2\"/><ellipse cx=\"36\" cy=\"18.5\" rx=\"1.6\" ry=\".9\"/><ellipse cx=\"27\" cy=\"20\" rx=\"1.3\" ry=\".7\"/></g>","fruits":"<rect width=\"64\" height=\"44\" fill=\"#FDE8E3\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EFCBC2\"/><path d=\"M14 30c6 5 22 5 32-4 1.4-1.2 2.6-.4 2 1-5 10-26 12-35 6z\" fill=\"#F3CB3A\"/><path d=\"M14 30c6 5 22 5 32-4\" stroke=\"#D9A91E\" stroke-width=\"1\" fill=\"none\"/><path d=\"M46.6 26 49 24\" stroke=\"#6B4A1E\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><path d=\"M27 14c-5-2-11 1-11 7 0 6 4 10 7 10 1.4 0 2.6-.6 4-.6s2.6.6 4 .6c3 0 7-4 7-10 0-6-6-9-11-7z\" fill=\"#E03B33\"/><path d=\"M27 14c0-3 1-5 2-6\" stroke=\"#6B4A1E\" stroke-width=\"1.4\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M28.5 11c2-2.4 5-2.6 7-1.6-2 1.8-4.6 2.4-7 1.6z\" fill=\"#4E9A3A\"/><ellipse cx=\"21.6\" cy=\"19\" rx=\"1.8\" ry=\"3\" fill=\"#FF8C83\" opacity=\".8\"/>","flan":"<rect width=\"64\" height=\"44\" fill=\"#FFF0D9\"/><ellipse cx=\"32\" cy=\"33\" rx=\"22\" ry=\"5\" fill=\"#FFFFFF\"/><ellipse cx=\"32\" cy=\"33\" rx=\"18\" ry=\"3.6\" fill=\"#B5651D\" opacity=\".85\"/><path d=\"M19 32 22 16h20l3 16z\" fill=\"#F7D57A\"/><path d=\"M19 32c6 2 20 2 26 0\" stroke=\"#E7BC52\" stroke-width=\"1\" fill=\"none\"/><ellipse cx=\"32\" cy=\"16\" rx=\"10\" ry=\"2.6\" fill=\"#9C4E12\"/><path d=\"M22.4 16.6c.2 3 1.2 4 1.2 6M28 18c0 2 .8 3 .8 4.6M37 18c0 2.4 1 3 1 5M41.4 16.8c0 2.6.8 3.6.8 5\" stroke=\"#9C4E12\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>","barre":"<rect width=\"64\" height=\"44\" fill=\"#F3E7D3\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#E0CDAF\"/><g transform=\"rotate(-12 32 24)\"><rect x=\"12\" y=\"17\" width=\"40\" height=\"11\" rx=\"2.5\" fill=\"#C99A5B\"/><g fill=\"#E8C68C\"><ellipse cx=\"17\" cy=\"21\" rx=\"2\" ry=\"1.2\"/><ellipse cx=\"24\" cy=\"24\" rx=\"2.2\" ry=\"1.1\"/><ellipse cx=\"31\" cy=\"20.5\" rx=\"1.8\" ry=\"1.1\"/><ellipse cx=\"38\" cy=\"24.5\" rx=\"2\" ry=\"1.2\"/><ellipse cx=\"45\" cy=\"21\" rx=\"2.1\" ry=\"1.1\"/></g><g fill=\"#7A4A22\"><circle cx=\"20\" cy=\"25\" r=\"1\"/><circle cx=\"34\" cy=\"25.5\" r=\"1\"/><circle cx=\"42\" cy=\"19.5\" r=\"1\"/><circle cx=\"28\" cy=\"19\" r=\".9\"/></g><path d=\"M13 17h38v3.5c-3 1.5-5-1-7 .5s-4 2-6 0-4-1-6 .5-4 1-6-.5-4-1-6 .5-5 .5-7-1z\" fill=\"#5A2E17\"/></g>","energie":"<rect width=\"64\" height=\"44\" fill=\"#F1E6DA\"/><ellipse cx=\"32\" cy=\"33\" rx=\"23\" ry=\"6\" fill=\"#FFFFFF\"/><circle cx=\"22\" cy=\"27\" r=\"7\" fill=\"#B07A45\"/><circle cx=\"36\" cy=\"28\" r=\"7\" fill=\"#9C6838\"/><circle cx=\"29\" cy=\"19.5\" r=\"7\" fill=\"#C08852\"/><circle cx=\"44\" cy=\"21\" r=\"6\" fill=\"#B07A45\"/><g fill=\"#F5EBDD\"><circle cx=\"20\" cy=\"25\" r=\".9\"/><circle cx=\"24\" cy=\"29\" r=\".8\"/><circle cx=\"34\" cy=\"26\" r=\".8\"/><circle cx=\"38\" cy=\"30\" r=\".9\"/><circle cx=\"27\" cy=\"17\" r=\".8\"/><circle cx=\"31\" cy=\"21\" r=\".9\"/><circle cx=\"43\" cy=\"19\" r=\".8\"/><circle cx=\"46\" cy=\"23\" r=\".8\"/></g><g fill=\"#5A2E17\"><circle cx=\"23\" cy=\"26\" r=\".7\"/><circle cx=\"35\" cy=\"29\" r=\".7\"/><circle cx=\"30\" cy=\"18\" r=\".7\"/></g>","yaourt":"<rect width=\"64\" height=\"44\" fill=\"#E8F0FA\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#CBD8EA\"/><path d=\"M17 18h30l-3 17H20z\" fill=\"#FFFFFF\"/><path d=\"M17 18h30l-.6 3.4H17.6z\" fill=\"#E9EEF6\"/><ellipse cx=\"32\" cy=\"18\" rx=\"15\" ry=\"3.6\" fill=\"#FFFDF7\"/><path d=\"M22 17.5c3-1.6 6 1 9-.4s6-1.8 9 .2\" stroke=\"#8A5A2E\" stroke-width=\"1.6\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"36\" cy=\"14.5\" r=\"2.4\" fill=\"#D83A55\"/><circle cx=\"31\" cy=\"14.2\" r=\"2.2\" fill=\"#3C3A8E\"/><circle cx=\"28\" cy=\"16\" r=\"1.6\" fill=\"#D83A55\"/><path d=\"M41 13 51 5\" stroke=\"#B9BEC6\" stroke-width=\"2\" stroke-linecap=\"round\"/>","glace":"<rect width=\"64\" height=\"44\" fill=\"#FDE6EE\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#F1C6D6\"/><path d=\"M24 19h16l-8 18z\" fill=\"#E3A961\"/><path d=\"M26 22l9 6M28 27l5 3M38 22l-10 7M36 27l-5 4\" stroke=\"#C98840\" stroke-width=\".9\"/><circle cx=\"27\" cy=\"16\" r=\"6\" fill=\"#F6A6BE\"/><circle cx=\"37\" cy=\"16\" r=\"6\" fill=\"#FFF3D9\"/><circle cx=\"32\" cy=\"10\" r=\"6\" fill=\"#6B3A22\"/><path d=\"M26 21c1.4 0 1.4 2.4 2.8 2.4S30 21 31.4 21\" fill=\"#F6A6BE\"/><circle cx=\"34\" cy=\"7.5\" r=\"1.4\" fill=\"#D83A55\"/>","popcorn":"<rect width=\"64\" height=\"44\" fill=\"#FFF0D6\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EED8B4\"/><path d=\"M19 16h26l-3 20H22z\" fill=\"#FFFFFF\"/><path d=\"M22 16l2 20M28 16l.6 20M36 16l-.6 20M42 16l-2 20\" stroke=\"#E5402F\" stroke-width=\"2.6\"/><g fill=\"#FFF8E6\" stroke=\"#EBD7A6\" stroke-width=\".6\"><circle cx=\"21\" cy=\"15\" r=\"3.4\"/><circle cx=\"27\" cy=\"12.5\" r=\"3.6\"/><circle cx=\"33\" cy=\"11\" r=\"3.8\"/><circle cx=\"39\" cy=\"12.5\" r=\"3.6\"/><circle cx=\"44\" cy=\"15\" r=\"3.2\"/><circle cx=\"30\" cy=\"16\" r=\"3\"/><circle cx=\"37\" cy=\"16\" r=\"3\"/><circle cx=\"24\" cy=\"9\" r=\"2.8\"/><circle cx=\"41\" cy=\"8.4\" r=\"2.6\"/></g><g fill=\"#F2C14E\"><circle cx=\"27\" cy=\"12\" r=\"1\"/><circle cx=\"39\" cy=\"12\" r=\"1\"/><circle cx=\"33\" cy=\"10\" r=\".9\"/></g>","sushi":"<rect width=\"64\" height=\"44\" fill=\"#E6F1EC\"/><rect x=\"10\" y=\"29\" width=\"44\" height=\"6\" rx=\"2\" fill=\"#3B3B3B\"/><circle cx=\"19\" cy=\"23\" r=\"6.5\" fill=\"#1F3B2A\"/><circle cx=\"19\" cy=\"23\" r=\"5.2\" fill=\"#FFFFFF\"/><circle cx=\"19\" cy=\"23\" r=\"2.2\" fill=\"#F07A55\"/><circle cx=\"18\" cy=\"24.5\" r=\".9\" fill=\"#7CC36A\"/><circle cx=\"33\" cy=\"23\" r=\"6.5\" fill=\"#1F3B2A\"/><circle cx=\"33\" cy=\"23\" r=\"5.2\" fill=\"#FFFFFF\"/><circle cx=\"33\" cy=\"23\" r=\"2.2\" fill=\"#F07A55\"/><circle cx=\"34.2\" cy=\"24.4\" r=\".9\" fill=\"#F2C14E\"/><ellipse cx=\"47\" cy=\"25\" rx=\"6.5\" ry=\"3.4\" fill=\"#FFFFFF\"/><path d=\"M40.5 23c2-3 11-3 13 0l-1 2c-3-1.6-8-1.6-11 0z\" fill=\"#F07A55\"/><path d=\"M43 21.6l1 3M46 21l.6 3.4M49 21.4l.4 3\" stroke=\"#FFC2A8\" stroke-width=\".8\"/><path d=\"M8 12 30 18M10 9 31 16\" stroke=\"#B5783E\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>","nougat":"<rect width=\"64\" height=\"44\" fill=\"#FBF1DE\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#E9D9B7\"/><path d=\"M12 20l14-6 24 6-14 7z\" fill=\"#FFF7E4\"/><path d=\"M12 20l24 7v8L12 28z\" fill=\"#F4E6C6\"/><path d=\"M36 27l14-7v8l-14 7z\" fill=\"#E9D5A7\"/><g fill=\"#9BC46A\"><ellipse cx=\"18\" cy=\"24\" rx=\"1.4\" ry=\"1\"/><ellipse cx=\"27\" cy=\"29\" rx=\"1.4\" ry=\"1\"/><ellipse cx=\"22\" cy=\"22\" rx=\"1\" ry=\".8\"/></g><g fill=\"#C08A4E\"><ellipse cx=\"24\" cy=\"26\" rx=\"1.6\" ry=\"1\"/><ellipse cx=\"32\" cy=\"30\" rx=\"1.4\" ry=\"1\"/><ellipse cx=\"16\" cy=\"26\" rx=\"1.2\" ry=\".9\"/><ellipse cx=\"42\" cy=\"27\" rx=\"1.4\" ry=\"1\"/><ellipse cx=\"47\" cy=\"24\" rx=\"1.2\" ry=\".9\"/></g><g fill=\"#EADBB8\"><ellipse cx=\"25\" cy=\"18\" rx=\"1.4\" ry=\".8\"/><ellipse cx=\"36\" cy=\"19\" rx=\"1.4\" ry=\".8\"/></g>","burger":"<rect width=\"64\" height=\"44\" fill=\"#FDEBD6\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EED3B2\"/><path d=\"M15 19c0-7 8-10 17-10s17 3 17 10z\" fill=\"#E09A45\"/><g fill=\"#FFF4D6\"><ellipse cx=\"24\" cy=\"13\" rx=\"1.2\" ry=\".7\"/><ellipse cx=\"31\" cy=\"11.4\" rx=\"1.2\" ry=\".7\"/><ellipse cx=\"38\" cy=\"13\" rx=\"1.2\" ry=\".7\"/><ellipse cx=\"34\" cy=\"15.4\" rx=\"1.2\" ry=\".7\"/></g><path d=\"M14 20c4 2 6-1 9 1s6-1 9 1 6-1 9 1 6-1 9 0v1H14z\" fill=\"#5FAE45\"/><rect x=\"14\" y=\"21.4\" width=\"36\" height=\"3\" rx=\"1\" fill=\"#E5402F\"/><path d=\"M15 24.6h34l-2 3.4-4-2-4 2.6-3-2.6-4 2.6-3-2.6-4 2.6-3-2.6-4 2.6z\" fill=\"#F7C93A\"/><rect x=\"14\" y=\"26.4\" width=\"36\" height=\"5\" rx=\"2.5\" fill=\"#6B3420\"/><path d=\"M15 31.4h34c0 3-3 4.6-6 4.6H21c-3 0-6-1.6-6-4.6z\" fill=\"#D88A3C\"/>","wrap":"<rect width=\"64\" height=\"44\" fill=\"#FFF0DA\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EED8B6\"/><g transform=\"rotate(-20 32 24)\"><path d=\"M14 18h30c4 0 6 3 6 7s-2 7-6 7H14c3-4 3-10 0-14z\" fill=\"#F2D19A\"/><ellipse cx=\"14\" cy=\"25\" rx=\"3.6\" ry=\"7\" fill=\"#E7BC7A\"/><ellipse cx=\"14\" cy=\"25\" rx=\"2.6\" ry=\"5.6\" fill=\"#F7E3BC\"/><circle cx=\"13.4\" cy=\"22.6\" r=\"1.4\" fill=\"#5FAE45\"/><circle cx=\"14.8\" cy=\"26\" r=\"1.4\" fill=\"#E5402F\"/><circle cx=\"13\" cy=\"27.6\" r=\"1.1\" fill=\"#B76A3A\"/><path d=\"M22 20c2 3 2 7 0 10M32 19c2 3.4 2 8 0 11.6\" stroke=\"#DDB377\" stroke-width=\"1\" fill=\"none\"/><g fill=\"#C98A4E\" opacity=\".6\"><circle cx=\"27\" cy=\"23\" r=\".9\"/><circle cx=\"38\" cy=\"27\" r=\".9\"/><circle cx=\"43\" cy=\"22\" r=\".8\"/></g></g>","frites":"<rect width=\"64\" height=\"44\" fill=\"#FFEED2\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EED6B0\"/><g fill=\"#F6C443\" stroke=\"#E0A62A\" stroke-width=\".5\"><rect x=\"20\" y=\"6\" width=\"3.4\" height=\"18\" rx=\"1\" transform=\"rotate(-12 21 15)\"/><rect x=\"25\" y=\"4\" width=\"3.4\" height=\"20\" rx=\"1\" transform=\"rotate(-4 26 14)\"/><rect x=\"30\" y=\"5\" width=\"3.4\" height=\"19\" rx=\"1\" transform=\"rotate(3 31 14)\"/><rect x=\"35\" y=\"6\" width=\"3.4\" height=\"18\" rx=\"1\" transform=\"rotate(9 36 15)\"/><rect x=\"40\" y=\"8\" width=\"3.4\" height=\"16\" rx=\"1\" transform=\"rotate(16 41 16)\"/><rect x=\"27.6\" y=\"8\" width=\"3.2\" height=\"16\" rx=\"1\" transform=\"rotate(-8 29 16)\"/><rect x=\"33\" y=\"8.6\" width=\"3.2\" height=\"16\" rx=\"1\" transform=\"rotate(12 34 16)\"/></g><path d=\"M18 18h28l-3 18H21z\" fill=\"#E5402F\"/><path d=\"M18 18h28c-2 4-6 6-14 6s-12-2-14-6z\" fill=\"#C8352B\"/><path d=\"M28 30c2-2.6 6-2.6 8 0-1 2-7 2-8 0z\" fill=\"#FFFFFF\" opacity=\".85\"/>","puree":"<rect width=\"64\" height=\"44\" fill=\"#FFF6DD\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"19\" ry=\"2.6\" fill=\"#EADCB0\"/><path d=\"M12 22h40c0 9-8 15-20 15S12 31 12 22z\" fill=\"#5F8FD6\"/><path d=\"M12 22h40\" stroke=\"#A9C4EE\" stroke-width=\"1.2\"/><path d=\"M13 22c1-6 7-9 12-8 3-3 10-3 13 0 5-1 11 2 12 8z\" fill=\"#FBE7A6\"/><path d=\"M19 19c3-2 6-2 8 0s6 2 9-.6 6-1.4 8 .6\" stroke=\"#E6CA72\" stroke-width=\"1.2\" stroke-linecap=\"round\" fill=\"none\"/><rect x=\"29\" y=\"12.4\" width=\"6\" height=\"4\" rx=\"1\" fill=\"#FFE27A\"/><circle cx=\"24\" cy=\"18\" r=\".8\" fill=\"#4E9A3A\"/><circle cx=\"39\" cy=\"17\" r=\".8\" fill=\"#4E9A3A\"/>","nuggets":"<rect width=\"64\" height=\"44\" fill=\"#FDEBD3\"/><ellipse cx=\"32\" cy=\"31\" rx=\"23\" ry=\"7\" fill=\"#FFFFFF\"/><ellipse cx=\"32\" cy=\"31\" rx=\"18\" ry=\"5\" fill=\"#F2F2EE\"/><path d=\"M15 27c0-4 3-6 6-6 4-1 7 1 7 4 1 3-1 6-6 6-4 1-7-1-7-4z\" fill=\"#D9933E\"/><path d=\"M27 22c0-4 4-6 7-5 4-1 7 2 6 5 1 4-3 6-7 5-4 1-7-1-6-5z\" fill=\"#E3A24C\"/><path d=\"M35 29c0-3 3-5 6-5 4 0 6 2 6 5s-3 5-6 5c-4 0-6-2-6-5z\" fill=\"#D18A36\"/><g fill=\"#B26A22\"><circle cx=\"19\" cy=\"25\" r=\".7\"/><circle cx=\"23\" cy=\"28\" r=\".7\"/><circle cx=\"31\" cy=\"20\" r=\".7\"/><circle cx=\"36\" cy=\"23\" r=\".7\"/><circle cx=\"39\" cy=\"28\" r=\".7\"/><circle cx=\"44\" cy=\"30\" r=\".7\"/></g><path d=\"M44 19c3-1 6 0 7 2-2 1-5 1-7-2z\" fill=\"#E5402F\"/>","quiche":"<rect width=\"64\" height=\"44\" fill=\"#FFF2D8\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EEDAB6\"/><ellipse cx=\"32\" cy=\"27\" rx=\"21\" ry=\"8\" fill=\"#C68A4F\"/><ellipse cx=\"32\" cy=\"25\" rx=\"21\" ry=\"8\" fill=\"#E3AF6E\"/><path d=\"M11 25c1-1 2 1 3 0s2 1 3 0M47 25c1-1 2 1 3 0\" stroke=\"#C68A4F\" stroke-width=\"1\"/><ellipse cx=\"32\" cy=\"24.6\" rx=\"17.6\" ry=\"6\" fill=\"#F6D57A\"/><g fill=\"#4E8A3A\"><ellipse cx=\"25\" cy=\"23\" rx=\"2.6\" ry=\"1.4\"/><ellipse cx=\"34\" cy=\"26\" rx=\"2.4\" ry=\"1.3\"/><ellipse cx=\"39\" cy=\"22\" rx=\"2.2\" ry=\"1.2\"/><ellipse cx=\"29\" cy=\"27.4\" rx=\"1.8\" ry=\"1\"/></g><g fill=\"#E8A23C\" opacity=\".8\"><circle cx=\"30\" cy=\"22\" r=\"1\"/><circle cx=\"42\" cy=\"25\" r=\"1\"/><circle cx=\"22\" cy=\"26\" r=\".9\"/></g>","mugcake":"<rect width=\"64\" height=\"44\" fill=\"#F6E7E1\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#E6CBBF\"/><path d=\"M18 17h22v16c0 2-2 3.6-4 3.6H22c-2 0-4-1.6-4-3.6z\" fill=\"#E5402F\"/><path d=\"M40 21h3c3 0 4.6 2 4.6 4.6S46 30 43 30h-3\" stroke=\"#E5402F\" stroke-width=\"2.6\" fill=\"none\"/><path d=\"M17 17c0-5 5-8 12-8s12 3 12 8c0 1.4-1 2-2 2H19c-1 0-2-.6-2-2z\" fill=\"#6B3A22\"/><path d=\"M20 15c3-2 6-1.4 9-2.6\" stroke=\"#8C5434\" stroke-width=\"1.4\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M22 17.6c0 2 1 2.6 1 4.4M33 18c0 2 1 3 1 4.4\" stroke=\"#6B3A22\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><circle cx=\"31\" cy=\"10\" r=\"1.2\" fill=\"#FFF3D9\"/><rect x=\"21\" y=\"24\" width=\"14\" height=\"2\" rx=\"1\" fill=\"#FFFFFF\" opacity=\".7\"/>","brownie":"<rect width=\"64\" height=\"44\" fill=\"#EFE2D6\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#DECBB8\"/><path d=\"M13 21l16-7 22 6-16 8z\" fill=\"#5A2E17\"/><path d=\"M13 21l22 7v8L13 29z\" fill=\"#6E3A1E\"/><path d=\"M35 28l16-8v8l-16 8z\" fill=\"#4A240F\"/><path d=\"M16 21.4l13-5.6 18 5\" stroke=\"#3A1B0A\" stroke-width=\".8\" fill=\"none\"/><g fill=\"#E8D2B0\"><ellipse cx=\"24\" cy=\"18\" rx=\"1.6\" ry=\".9\"/><ellipse cx=\"34\" cy=\"20\" rx=\"1.6\" ry=\".9\"/><ellipse cx=\"41\" cy=\"20.6\" rx=\"1.4\" ry=\".8\"/><ellipse cx=\"29\" cy=\"22.6\" rx=\"1.4\" ry=\".8\"/></g><g fill=\"#8C5434\"><circle cx=\"18\" cy=\"26\" r=\".9\"/><circle cx=\"27\" cy=\"31\" r=\".9\"/><circle cx=\"23\" cy=\"27\" r=\".8\"/></g>","muffin":"<rect width=\"64\" height=\"44\" fill=\"#FDEBD9\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EED0B6\"/><path d=\"M20 22h24l-3 14H23z\" fill=\"#D9672E\"/><path d=\"M23 22l1.4 14M28 22l.6 14M33 22v14M38 22l-.6 14M42 22l-1.4 14\" stroke=\"#B9521F\" stroke-width=\"1\"/><path d=\"M17 22c-1-7 5-12 15-12s16 5 15 12c-4 2-26 2-30 0z\" fill=\"#B87A3F\"/><g fill=\"#4A240F\"><circle cx=\"24\" cy=\"16\" r=\"1.4\"/><circle cx=\"31\" cy=\"13.4\" r=\"1.4\"/><circle cx=\"38\" cy=\"16\" r=\"1.4\"/><circle cx=\"28\" cy=\"19\" r=\"1.2\"/><circle cx=\"35\" cy=\"19.6\" r=\"1.2\"/><circle cx=\"42\" cy=\"19\" r=\"1.1\"/><circle cx=\"21\" cy=\"20\" r=\"1\"/></g><path d=\"M23 14c2-2 5-3 8-3\" stroke=\"#D59A5C\" stroke-width=\"1.4\" stroke-linecap=\"round\" fill=\"none\"/>","cheesecake":"<rect width=\"64\" height=\"44\" fill=\"#FBE4E8\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EFC7CF\"/><path d=\"M12 26 46 16l6 4-34 10z\" fill=\"#FFF7E2\"/><path d=\"M12 26l6 4v5l-6-4z\" fill=\"#F4E3BE\"/><path d=\"M18 30l34-10v5L18 35z\" fill=\"#FBEFD3\"/><path d=\"M12 31l6 4v3l-6-4zM18 35l34-10v3L18 38z\" fill=\"#B8783E\"/><path d=\"M12 26 46 16l6 4-34 10z\" fill=\"#D83A55\" opacity=\".92\"/><path d=\"M22 28.6c0 2 1 2.6 1 4.4M33 25.4c0 2 1 3 1 4.4M44 22.2c0 1.6.8 2.4.8 3.8\" stroke=\"#B51E38\" stroke-width=\"1.8\" stroke-linecap=\"round\"/><circle cx=\"40\" cy=\"16\" r=\"2.8\" fill=\"#C51F3B\"/><circle cx=\"33\" cy=\"18.6\" r=\"2.4\" fill=\"#3C3A8E\"/><circle cx=\"39\" cy=\"15\" r=\".8\" fill=\"#FF9AAA\"/>","club":"<rect width=\"64\" height=\"44\" fill=\"#FFF0D8\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EEDAB6\"/><path d=\"M10 33 32 9l22 24z\" fill=\"#F7E3BC\"/><path d=\"M10 33 32 9l22 24\" stroke=\"#C98A4E\" stroke-width=\"2\" fill=\"none\"/><path d=\"M15 28h34\" stroke=\"#5FAE45\" stroke-width=\"2.6\"/><path d=\"M18 24.6h28\" stroke=\"#F2909A\" stroke-width=\"2.6\"/><path d=\"M21 21h22\" stroke=\"#F7C93A\" stroke-width=\"2.4\"/><path d=\"M24 17.4h16\" stroke=\"#E5402F\" stroke-width=\"2.2\"/><path d=\"M12.6 31.2h38.8\" stroke=\"#E9C88E\" stroke-width=\"2\"/><path d=\"M32 5v12\" stroke=\"#B9BEC6\" stroke-width=\"1.2\"/><circle cx=\"32\" cy=\"5\" r=\"1.6\" fill=\"#E5402F\"/>","tartine":"<rect width=\"64\" height=\"44\" fill=\"#EEF5E2\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#D6E3C2\"/><path d=\"M12 30V17c-2-1-2.4-3.6-1-5 1.6-2 6-3 21-3s19.4 1 21 3c1.4 1.4 1 4-1 5v13z\" fill=\"#C98A4E\" transform=\"rotate(-6 32 22)\"/><path d=\"M15 28V17.4c-1.4-.8-1.6-2.4-.8-3.4 1.2-1.4 5-2.2 17.8-2.2s16.6.8 17.8 2.2c.8 1 .6 2.6-.8 3.4V28z\" fill=\"#F2D19A\" transform=\"rotate(-6 32 22)\"/><ellipse cx=\"25\" cy=\"21\" rx=\"7\" ry=\"5\" fill=\"#9CC75B\"/><ellipse cx=\"25\" cy=\"21\" rx=\"5\" ry=\"3.4\" fill=\"#C9E28A\"/><ellipse cx=\"39\" cy=\"20\" rx=\"6.4\" ry=\"4.6\" fill=\"#FFFFFF\"/><circle cx=\"39.6\" cy=\"19.6\" r=\"2.6\" fill=\"#F6B42A\"/><g fill=\"#E5402F\"><circle cx=\"31\" cy=\"25\" r=\"1.1\"/><circle cx=\"20\" cy=\"26\" r=\".9\"/></g><g fill=\"#2A2A2A\"><circle cx=\"28\" cy=\"18\" r=\".4\"/><circle cx=\"44\" cy=\"22\" r=\".4\"/></g>","omelette":"<rect width=\"64\" height=\"44\" fill=\"#FFF6D6\"/><ellipse cx=\"32\" cy=\"31\" rx=\"23\" ry=\"7\" fill=\"#FFFFFF\"/><path d=\"M12 28c0-8 9-13 20-13s20 5 20 13c-6 3-34 3-40 0z\" fill=\"#F7CF4A\"/><path d=\"M12 28c6 3 34 3 40 0\" stroke=\"#E2AE2C\" stroke-width=\"1.2\" fill=\"none\"/><g fill=\"#E9B23A\"><ellipse cx=\"24\" cy=\"20\" rx=\"2\" ry=\"1\"/><ellipse cx=\"38\" cy=\"19\" rx=\"2.2\" ry=\"1.1\"/><ellipse cx=\"32\" cy=\"24\" rx=\"1.6\" ry=\".8\"/></g><g fill=\"#4E9A3A\"><circle cx=\"20\" cy=\"24\" r=\".9\"/><circle cx=\"29\" cy=\"19\" r=\".8\"/><circle cx=\"43\" cy=\"24\" r=\".9\"/><circle cx=\"35\" cy=\"26\" r=\".7\"/></g><g fill=\"#E5402F\"><circle cx=\"26\" cy=\"25.6\" r=\"1\"/><circle cx=\"40\" cy=\"22\" r=\"1\"/></g>","avocat":"<rect width=\"64\" height=\"44\" fill=\"#E6F2DC\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#CDE0BC\"/><path d=\"M19 30c-4-6-2-16 3-20 3-2 7-2 9 1 5 5 5 15 1 19-3 4-10 4-13 0z\" fill=\"#3E6B2A\"/><path d=\"M20.5 29c-3-5-1.6-13 2.6-16.6 2.4-1.8 5.6-1.8 7.4.8 4 4.4 4 12.6.8 16-2.6 3.4-8.4 3.4-10.8-.2z\" fill=\"#C9E28A\"/><circle cx=\"26\" cy=\"23\" r=\"4.4\" fill=\"#8A5A2E\"/><circle cx=\"24.6\" cy=\"21.6\" r=\"1.2\" fill=\"#B07A45\"/><path d=\"M35 32c-1-5 1-12 6-14 4-1 7 2 8 6 1 5-2 9-6 10-4 1-7 0-8-2z\" fill=\"#3E6B2A\"/><path d=\"M36.6 31c-.8-4 1-10 5-11.6 3.2-.8 5.8 1.6 6.4 4.8.8 4-1.6 7.2-4.8 8-3.2.8-6 0-6.6-1.2z\" fill=\"#B3D46E\"/>","saucisse":"<rect width=\"64\" height=\"44\" fill=\"#F7E2DA\"/><ellipse cx=\"32\" cy=\"31\" rx=\"23\" ry=\"7\" fill=\"#FFFFFF\"/><ellipse cx=\"32\" cy=\"31\" rx=\"18\" ry=\"5\" fill=\"#F2F2EE\"/><path d=\"M14 26c4-5 14-6 18-2\" stroke=\"#9C3B23\" stroke-width=\"7\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M15 24.5c4-4 12-5 16-2\" stroke=\"#C25B39\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M30 30c5-4 14-4 19 0\" stroke=\"#A8442A\" stroke-width=\"7\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M31.6 28.4c4-3 11-3 15.6 0\" stroke=\"#CF6A45\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M19 25l2 3M24 23l1.4 3.4M35 28l1 3.4M41 27.4v3.6\" stroke=\"#6E2414\" stroke-width=\"1\" stroke-linecap=\"round\"/><circle cx=\"47\" cy=\"20\" r=\"3\" fill=\"#F7C93A\"/>","semoule":"<rect width=\"64\" height=\"44\" fill=\"#FFF3D8\"/><ellipse cx=\"32\" cy=\"31\" rx=\"23\" ry=\"7\" fill=\"#FFFFFF\"/><path d=\"M13 29c1-8 9-14 19-14s18 6 19 14c-6 3-32 3-38 0z\" fill=\"#F3D88E\"/><g fill=\"#E8C66A\"><circle cx=\"20\" cy=\"25\" r=\".6\"/><circle cx=\"25\" cy=\"21\" r=\".6\"/><circle cx=\"31\" cy=\"19\" r=\".6\"/><circle cx=\"37\" cy=\"21\" r=\".6\"/><circle cx=\"43\" cy=\"25\" r=\".6\"/><circle cx=\"28\" cy=\"25\" r=\".6\"/><circle cx=\"35\" cy=\"26\" r=\".6\"/></g><g fill=\"#4E9A3A\"><circle cx=\"22\" cy=\"27\" r=\"1\"/><circle cx=\"33\" cy=\"22\" r=\"1\"/><circle cx=\"40\" cy=\"27\" r=\"1\"/><circle cx=\"27\" cy=\"23\" r=\".8\"/></g><g fill=\"#E5402F\"><rect x=\"29\" y=\"26\" width=\"2.4\" height=\"2.4\" rx=\".5\"/><rect x=\"38\" y=\"22\" width=\"2.2\" height=\"2.2\" rx=\".5\"/><rect x=\"24\" y=\"27.4\" width=\"2\" height=\"2\" rx=\".5\"/></g><path d=\"M44 18c2-3 6-3 7-1-2 2-5 2-7 1z\" fill=\"#F7E07A\"/>","legumineuse":"<rect width=\"64\" height=\"44\" fill=\"#F6E6D6\"/><ellipse cx=\"32\" cy=\"37\" rx=\"19\" ry=\"2.6\" fill=\"#E6CDB2\"/><path d=\"M12 22h40c0 9-8 15-20 15S12 31 12 22z\" fill=\"#FFFFFF\"/><path d=\"M12 22h40\" stroke=\"#E8E2D8\" stroke-width=\"1.2\"/><path d=\"M14 22c2-5 9-7 18-7s16 2 18 7z\" fill=\"#B85A2E\"/><g fill=\"#E8B24A\"><circle cx=\"20\" cy=\"20.6\" r=\"1.6\"/><circle cx=\"26\" cy=\"18.6\" r=\"1.6\"/><circle cx=\"32\" cy=\"18\" r=\"1.6\"/><circle cx=\"38\" cy=\"18.6\" r=\"1.6\"/><circle cx=\"44\" cy=\"20.6\" r=\"1.6\"/><circle cx=\"23\" cy=\"21.4\" r=\"1.4\"/><circle cx=\"29\" cy=\"20.8\" r=\"1.4\"/><circle cx=\"35\" cy=\"20.8\" r=\"1.4\"/><circle cx=\"41\" cy=\"21.4\" r=\"1.4\"/></g><g fill=\"#F5D58A\"><circle cx=\"19.6\" cy=\"20\" r=\".5\"/><circle cx=\"31.6\" cy=\"17.4\" r=\".5\"/><circle cx=\"43.6\" cy=\"20\" r=\".5\"/></g><path d=\"M30 14c1-2 3-2.6 4.6-2\" stroke=\"#4E9A3A\" stroke-width=\"1.4\" stroke-linecap=\"round\"/>","rouleaux":"<rect width=\"64\" height=\"44\" fill=\"#FFF0D4\"/><ellipse cx=\"32\" cy=\"31\" rx=\"23\" ry=\"7\" fill=\"#FFFFFF\"/><ellipse cx=\"32\" cy=\"31\" rx=\"18\" ry=\"5\" fill=\"#F2F2EE\"/><g transform=\"rotate(-18 32 26)\"><rect x=\"12\" y=\"20\" width=\"22\" height=\"7\" rx=\"3.5\" fill=\"#E09A45\"/><rect x=\"30\" y=\"24\" width=\"22\" height=\"7\" rx=\"3.5\" fill=\"#D28A36\"/><path d=\"M16 20.6l2 6M21 20.4l2 6.2M26 20.4l2 6.2M34 24.6l2 6M39 24.4l2 6.2M44 24.4l2 6.2\" stroke=\"#B9702A\" stroke-width=\".9\"/><ellipse cx=\"12.4\" cy=\"23.5\" rx=\"2\" ry=\"3.4\" fill=\"#F7E3BC\"/><circle cx=\"12.4\" cy=\"23.5\" r=\"1.2\" fill=\"#F2909A\"/></g><path d=\"M44 16c2-1 5-1 6 1-2 1.4-4 1-6-1z\" fill=\"#5FAE45\"/>","pouletroti":"<rect width=\"64\" height=\"44\" fill=\"#FCE6D2\"/><ellipse cx=\"32\" cy=\"31\" rx=\"24\" ry=\"7\" fill=\"#FFFFFF\"/><path d=\"M14 26c0-8 8-13 18-13s18 5 18 13c0 4-8 7-18 7s-18-3-18-7z\" fill=\"#C46A2B\"/><path d=\"M18 21c3-4 8-6 14-6\" stroke=\"#E79B5C\" stroke-width=\"2.4\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M11 20c-2-3 0-6 3-5 2 0 3 2 4 4l-2 4c-2 0-4-1-5-3zM53 20c2-3 0-6-3-5-2 0-3 2-4 4l2 4c2 0 4-1 5-3z\" fill=\"#B85E22\"/><circle cx=\"10.6\" cy=\"16\" r=\"2\" fill=\"#FFF8EE\"/><circle cx=\"53.4\" cy=\"16\" r=\"2\" fill=\"#FFF8EE\"/><g fill=\"#7E3A12\" opacity=\".5\"><circle cx=\"26\" cy=\"24\" r=\".8\"/><circle cx=\"36\" cy=\"22\" r=\".8\"/><circle cx=\"31\" cy=\"28\" r=\".8\"/><circle cx=\"42\" cy=\"26\" r=\".7\"/></g><g fill=\"#4E8A3A\"><ellipse cx=\"16\" cy=\"32\" rx=\"3\" ry=\"1.4\"/><ellipse cx=\"47\" cy=\"32\" rx=\"3\" ry=\"1.4\"/></g><circle cx=\"44\" cy=\"33\" r=\"2\" fill=\"#F7D64A\"/>","brochette":"<rect width=\"64\" height=\"44\" fill=\"#F8E4D4\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#E9C9B0\"/><path d=\"M8 34 56 10\" stroke=\"#C99A5B\" stroke-width=\"1.6\" stroke-linecap=\"round\"/><circle cx=\"19\" cy=\"28.5\" r=\"5.4\" fill=\"#A0522D\"/><circle cx=\"31\" cy=\"22.5\" r=\"5.4\" fill=\"#9A4B26\"/><circle cx=\"43\" cy=\"16.5\" r=\"5.4\" fill=\"#A0522D\"/><path d=\"M16 26c2-1.4 4-1.6 6-.6M28 20c2-1.4 4-1.6 6-.6M40 14c2-1.4 4-1.6 6-.6\" stroke=\"#D88A55\" stroke-width=\"1.2\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M15 31c2 1 6 1 8-1M27 25c2 1 6 1 8-1M39 19c2 1 6 1 8-1\" stroke=\"#5E2A12\" stroke-width=\"1.6\" stroke-linecap=\"round\" fill=\"none\"/><g fill=\"#F7F1E0\"><circle cx=\"21\" cy=\"27\" r=\".6\"/><circle cx=\"33\" cy=\"21\" r=\".6\"/><circle cx=\"45\" cy=\"15\" r=\".6\"/><circle cx=\"29\" cy=\"24\" r=\".6\"/></g>","wok":"<rect width=\"64\" height=\"44\" fill=\"#FBE9D6\"/><ellipse cx=\"32\" cy=\"37\" rx=\"19\" ry=\"2.6\" fill=\"#EBD0B0\"/><path d=\"M12 22h40c0 9-8 15-20 15S12 31 12 22z\" fill=\"#2F3237\"/><path d=\"M12 22h40\" stroke=\"#55595F\" stroke-width=\"1.2\"/><path d=\"M14 22c2-5 9-8 18-8s16 3 18 8z\" fill=\"#FFFFFF\"/><g fill=\"#B5541C\"><path d=\"M18 19c1-2 4-3 6-2 1 1 0 3-2 3.6-2 .4-4 0-4-1.6z\"/><path d=\"M27 16.6c1-2 4-2.4 6-1.6 1.4.8.6 3-1.6 3.6-2 .4-4.4-.2-4.4-2z\"/><path d=\"M36 18c1-2 4-2.6 6-1.6 1.4 1 .6 3-1.6 3.6-2 .4-4.4-.2-4.4-2z\"/><path d=\"M24 20.6c1-1.4 3-2 5-1.4 1 .8.4 2.2-1.2 2.6-1.6.2-3.6-.2-3.8-1.2z\"/></g><g fill=\"#F5E6C4\"><circle cx=\"21\" cy=\"18\" r=\".5\"/><circle cx=\"30\" cy=\"16\" r=\".5\"/><circle cx=\"39\" cy=\"17.6\" r=\".5\"/></g><g fill=\"#5FAE45\"><rect x=\"33\" y=\"20\" width=\"3\" height=\"1\" rx=\".5\"/><rect x=\"22\" y=\"17\" width=\"2.6\" height=\"1\" rx=\".5\"/></g><path d=\"M40 10 54 3M42 12 55 6\" stroke=\"#B5783E\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>","gratin":"<rect width=\"64\" height=\"44\" fill=\"#FDEBD6\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#EED0B0\"/><rect x=\"10\" y=\"18\" width=\"44\" height=\"16\" rx=\"5\" fill=\"#2F6FB7\"/><rect x=\"7\" y=\"21\" width=\"6\" height=\"4\" rx=\"2\" fill=\"#2F6FB7\"/><rect x=\"51\" y=\"21\" width=\"6\" height=\"4\" rx=\"2\" fill=\"#2F6FB7\"/><rect x=\"13\" y=\"18\" width=\"38\" height=\"10\" rx=\"3\" fill=\"#F2C14E\"/><g fill=\"#C9822F\"><ellipse cx=\"19\" cy=\"21\" rx=\"3\" ry=\"1.6\"/><ellipse cx=\"28\" cy=\"23\" rx=\"3.4\" ry=\"1.8\"/><ellipse cx=\"38\" cy=\"21\" rx=\"3\" ry=\"1.6\"/><ellipse cx=\"45\" cy=\"24\" rx=\"2.6\" ry=\"1.4\"/><ellipse cx=\"33\" cy=\"26\" rx=\"2.4\" ry=\"1.2\"/></g><path d=\"M10 28h44\" stroke=\"#5C93D1\" stroke-width=\"1.2\"/><g fill=\"#4E9A3A\"><circle cx=\"23\" cy=\"25\" r=\".7\"/><circle cx=\"41\" cy=\"23\" r=\".7\"/></g>","fruitssecs":"<rect width=\"64\" height=\"44\" fill=\"#F4E6D4\"/><ellipse cx=\"32\" cy=\"37\" rx=\"19\" ry=\"2.6\" fill=\"#E3CDB0\"/><path d=\"M12 22h40c0 9-8 15-20 15S12 31 12 22z\" fill=\"#FFFFFF\"/><path d=\"M12 22h40\" stroke=\"#E8E2D8\" stroke-width=\"1.2\"/><g fill=\"#B87A3F\"><ellipse cx=\"18\" cy=\"19.6\" rx=\"3\" ry=\"1.8\" transform=\"rotate(-20 18 19.6)\"/><ellipse cx=\"27\" cy=\"17.6\" rx=\"3\" ry=\"1.8\" transform=\"rotate(15 27 17.6)\"/><ellipse cx=\"45\" cy=\"19.6\" rx=\"3\" ry=\"1.8\" transform=\"rotate(25 45 19.6)\"/></g><g fill=\"#D9A866\"><circle cx=\"35\" cy=\"17\" r=\"2.6\"/><circle cx=\"23\" cy=\"21\" r=\"2.2\"/><circle cx=\"40\" cy=\"21\" r=\"2.2\"/></g><g fill=\"#8A5A2E\"><path d=\"M30 19c1-2 4-2 5 0-1 1.6-4 1.6-5 0z\"/><path d=\"M15 21.6c1-1.6 3-1.6 4 0-1 1.4-3 1.4-4 0z\"/></g><g fill=\"#9BC46A\"><ellipse cx=\"31\" cy=\"21.6\" rx=\"1.8\" ry=\"1.1\"/><ellipse cx=\"47\" cy=\"21.6\" rx=\"1.4\" ry=\".9\"/></g>","mousse":"<rect width=\"64\" height=\"44\" fill=\"#F3E6E0\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#E2CDC2\"/><path d=\"M20 10h24l-2 24c0 1.4-1 2.4-2.4 2.4H24.4c-1.4 0-2.4-1-2.4-2.4z\" fill=\"#FFFFFF\" fill-opacity=\".7\" stroke=\"#C9C4C8\" stroke-width=\"1\"/><path d=\"M21 26h22l-1 8c0 1-1 2-2 2H24c-1 0-2-1-2-2z\" fill=\"#5A2E17\"/><path d=\"M21.4 20h21.2l-.5 6H21.9z\" fill=\"#8C5434\"/><path d=\"M21.8 14h20.4l-.4 6H22.2z\" fill=\"#C79A72\"/><path d=\"M22 14c3-3 6-4 10-4s7 1 10 4z\" fill=\"#FFF8EE\"/><circle cx=\"32\" cy=\"9\" r=\"2\" fill=\"#D83A55\"/><g fill=\"#3A1B0A\"><circle cx=\"27\" cy=\"12.6\" r=\".5\"/><circle cx=\"36\" cy=\"12\" r=\".5\"/></g>","the":"<rect width=\"64\" height=\"44\" fill=\"#E3F2EA\"/><ellipse cx=\"32\" cy=\"36.5\" rx=\"21\" ry=\"3\" fill=\"#C4DFD0\"/><path d=\"M18 34c-2-6 0-14 8-16h12c8 2 10 10 8 16z\" fill=\"#C0C6CE\"/><path d=\"M20 30h24\" stroke=\"#9AA2AD\" stroke-width=\"1.4\"/><path d=\"M26 18c0-3 3-5 6-5s6 2 6 5z\" fill=\"#D5DAE0\"/><circle cx=\"32\" cy=\"11\" r=\"2\" fill=\"#9AA2AD\"/><path d=\"M46 24c4 0 6-2 8-6 1-2 0-3-1.6-2-2 1.6-3 3.6-6 4.4\" stroke=\"#AEB5BF\" stroke-width=\"2.4\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M18 22c-4 0-6 2-6 5s2 5 6 5\" stroke=\"#AEB5BF\" stroke-width=\"2.4\" fill=\"none\"/><path d=\"M30 22c2-2 5-2 6 0-1 2-5 2-6 0z\" fill=\"#4E9A3A\"/><path d=\"M28 25c2-1.6 4-1.6 5 0-1 1.6-4 1.6-5 0z\" fill=\"#5FAE45\"/>"};
  /* Vignette illustrée pour les recettes sans miniature : choisie d'après le nom, puis le type, puis les deux premiers ingrédients */
  // Niveau 1 : plats précis (l'emportent sur les ingrédients). Niveau 2 : ingrédients ou familles génériques.
  var VG_RULES = [
    ['sushi', /sushi|maki|cake de sushi/], ['pizza', /pizza/], ['pancakes', /pancake/],
    ['crepe', /crepe|msemen|baghrir|beghrir|harcha|rghaif/],
    ['mugcake', /mug ?cake/], ['cheesecake', /cheesecake/], ['brownie', /brownie/], ['muffin', /muffin|cupcake/],
    ['gateau', /gateau|cake|\btartes?\b|fondant|genoise|madeleine|savarin|bundt/],
    ['biscuit', /biscuit|cookie|sables?\b|ghriba|fekkas|galettes? (au |aux )?(chocolat|flocons|avoine)/],
    ['barre', /barres?\b|corn ?flakes|crousti|granola|muesli|cereale/],
    ['energie', /\bboul+es?\b|energy ball|bouchees?/], ['nougat', /nougat/], ['popcorn', /pop[ -]?corn|mais souffle/],
    ['glace', /\bglaces?\b|sorbet|esquimau/], ['yaourt', /yaourt|yogourt|skyr/],
    ['mousse', /mousse|tiramisu|verrine/], ['flan', /flan|panna ?cotta|pudding|creme (caramel|brulee|dessert|vanille|patissiere)|riz au lait|mhalabia|mahalabia/], ['riz', /\briz\b|risotto|paella|biryani/],
    ['sauce', /mayonnaise|\bmayo\b|vinaigrette|pesto|ketchup|tartinade/],
    ['the', /\bthe (a la|marocain|vert|glace)|tisane|infusion/],
    ['boisson', /boisson|\bcafe\b|\bjus\b|smoothie|milkshake|latte|limonade|cocktail|chocolat chaud/],
    ['soupe', /soupe|harira|veloute|bouillon|chorba|potage|bissara/], ['tajine', /tajine|tagine/], ['salade', /salade/],
    ['quiche', /quiche/], ['gratin', /gratin|lasagne|moussaka/],
    ['burger', /burger/], ['wrap', /\bwraps?\b|tacos|shawarma|fajita|burrito|durum/], ['club', /club|sandwich/],
    ['tartine', /tartine|toast|bruschetta|pain perdu/], ['rouleaux', /rouleau|\bnems?\b|samoussa|briouat|pastilla|\bbricks?\b|cigare/],
    ['nuggets', /nugget|tenders?\b|\bpanee?s?\b/], ['brochette', /brochette|yakitori|tsukune|boulette|kebab|kefta/],
    ['pouletroti', /poulet roti|poulet au four|poulet entier/],
    ['wok', /\bwok\b|caramelise|soja|teriyaki|gingembre|nouille|chinois|indien|curry|\bsaute\b/],
    ['omelette', /omelette|galettes? (de )?pop[ -]?corn/], ['frites', /frites|potatoes|wedges/], ['puree', /puree|ecrase/],
    ['semoule', /semoule|couscous|boulgour/], ['legumineuse', /loubia|lentille|haricot|pois chiche|feves|houmous/],
    ['avocat', /guacamole|avocat/], ['saucisse', /saucisse|merguez|mortadelle|charcuterie|salami|jambon/],
    ['fruitssecs', /noisette|amande|\bnoix\b|cacahuete|pistache|fruits secs|dattes?/]
  ];
  var VG_RULES2 = [
    ['sauce', /sauce|mayonnaise|\bmayo\b|vinaigrette|\bdips?\b|pesto|ketchup|tartinade/],
    ['pates', /\bpates\b|spaghetti|macaroni|penne|tagliatelle|vermicelle/],
    ['poisson', /poisson|\bthon\b|sardine|saumon|crevette|calamar|cabillaud|merlu|fruits de mer/],
    ['poulet', /poulet|chicken|dinde|volaille|\bwings?\b/],
    ['viande', /viande|\bboeuf|kofta|agneau|steak|hache|\bveau\b|mouton/],
    ['oeuf', /\boeufs?\b|chakchouka|shakshuka/],
    ['pain', /\bpain|baguette|brioche|bagel|croque|panini/],
    ['fromage', /fromage|mozzarella|\bfeta\b|cheddar|raclette|ricotta/],
    ['chocolat', /chocolat|truffe|nutella|cacao/],
    ['legumes', /aubergine|courgette|pommes? de terre|patate|potato|brocoli|\bchou|carotte|epinard|poivron|legume|champignon|tomate/],
    ['fruits', /banane|\bpommes?\b|fraise|\bfruits?\b|mangue|ananas|orange|citron/]
  ];
  var VG_TYPE = { soupes: 'soupe', tajines: 'tajine', salades: 'salade', sauces: 'sauce', gateaux: 'gateau' };
  function vgNorm(t) { return String(t || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function vgFind(t) {   // niveau 1 puis niveau 2 ; dans un niveau, le mot-clé qui apparaît le plus tôt l'emporte
    t = vgNorm(t);
    var tiers = [VG_RULES, VG_RULES2];
    for (var k = 0; k < tiers.length; k++) {
      var best = '', at = Infinity;
      for (var i = 0; i < tiers[k].length; i++) { var m = tiers[k][i][1].exec(t); if (m && m.index < at) { at = m.index; best = tiers[k][i][0]; } }
      if (best) return best;
    }
    return '';
  }
  function vignetteOf(r) {
    if (isTip(r)) return '';
    return vgFind(r.name) || VG_TYPE[r.type] || vgFind((r.ing || []).slice(0, 2).join(' · '));
  }
  // Remplit une case miniature : image YouTube, sinon vignette illustrée, sinon icône du type
  function fillThumb(th, r) {
    var ts = photoSrc(r) || thumbSrc(r.url);
    var art = function () {
      th.textContent = ''; var vg = vignetteOf(r);
      if (vg) { th.className = 'th vg'; th.setAttribute('data-vg', vg); th.innerHTML = '<svg viewBox="7 4 50 34.4" aria-hidden="true" focusable="false">' + VG[vg] + '</svg>'; }
      else { th.className = 'th ph'; th.appendChild(icon(r.type)); }
    };
    if (ts) { var im = thumbImg(ts, null); im.onerror = art; th.appendChild(im); } else art();
    return th;
  }
  /* Photos personnelles : réduites dans l'appli, rangées dans photos/ du dépôt, affichées avant tout le reste */
  var photoCache = Object.create(null);   // photo tout juste envoyée : affichée depuis la mémoire, sans attendre GitHub
  function photoSrc(r) { return r.photo ? (photoCache[r.photo] || 'https://raw.githubusercontent.com/' + cfg.repo + '/' + BRANCH + '/' + r.photo) : ''; }
  function shrinkPhoto(file) {
    return new Promise(function (ok, ko) {
      if (!file || !/^image\//.test(file.type || '')) return ko(new Error('type'));
      if (file.size > 40e6) return ko(new Error('taille'));
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 720 / Math.max(W, H, 1));
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
        var g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        var d = c.toDataURL('image/jpeg', 0.72); ok({ url: d, b64: d.slice(d.indexOf(',') + 1) });
      };
      im.onerror = function () { URL.revokeObjectURL(u); ko(new Error('lecture')); };
      im.src = u;
    });
  }
  function photoError(e) {
    var m = e && e.message;
    if (m === 'type' || m === 'lecture') return 'Ce fichier n’est pas une photo lisible (essayez une photo JPEG ou PNG).';
    if (m === 'taille') return 'Cette photo est trop lourde.';
    return writeError(e);
  }
  function uploadPhoto(id, shot) {
    var path = 'photos/' + id + '-' + Date.now().toString(36) + '.jpg';
    return api('/repos/' + cfg.repo + '/contents/' + path, { method: 'PUT', body: JSON.stringify({ message: 'Photo : ' + id, content: shot.b64, branch: BRANCH }) })
      .then(function () { photoCache[path] = shot.url; return path; });
  }
  function dropPhotoFile(path) {   // nettoyage de l'ancienne photo : au mieux, sans bloquer
    if (!cleanPhoto(path)) return;
    api('/repos/' + cfg.repo + '/contents/' + path + '?ref=' + BRANCH).then(function (j) {
      return api('/repos/' + cfg.repo + '/contents/' + path, { method: 'DELETE', body: JSON.stringify({ message: 'Retire la photo ' + path, sha: j.sha, branch: BRANCH }) });
    }).catch(function () {});
  }
  function photoInput(onPick) {
    var inp = el('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
    inp.onchange = function () { var fl = inp.files && inp.files[0]; inp.value = ''; if (fl) onPick(fl); };
    return inp;
  }
  // Miniature d'une vidéo YouTube (image publique, sans clé ni compte). Autres sites : pas de miniature.
  function ytId(u) {
    var x; try { x = new URL(u); } catch (e) { return ''; }
    var h = x.hostname.toLowerCase().replace(/^(www|m|music)\./, ''), id = '', m;
    if (h === 'youtu.be') id = x.pathname.split('/')[1] || '';
    else if (h === 'youtube.com' || h === 'youtube-nocookie.com') {
      if (x.pathname === '/watch') id = x.searchParams.get('v') || '';
      else if ((m = /^\/(shorts|embed|live|v)\/([^/?#]+)/.exec(x.pathname))) id = m[2];
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
  }
  function thumbSrc(u) { var id = ytId(u); return id ? 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg' : ''; }
  function thumbImg(src, cls) {
    var im = el('img', cls); im.src = src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.referrerPolicy = 'no-referrer';
    return im;
  }
  // Clé de comparaison pour repérer un doublon : même vidéo YouTube quelle que soit l'écriture du lien ; sinon adresse sans paramètres de suivi.
  function dupKey(u) {
    var id = ytId(u); if (id) return 'yt:' + id;
    var x; try { x = new URL(u); } catch (e) { return ''; }
    if (!/^https?:$/.test(x.protocol)) return '';
    var keep = [];
    ['v', 'story_fbid', 'fbid', 'id', 'p'].forEach(function (k) { var val = x.searchParams.get(k); if (val) keep.push(k + '=' + val); });
    return x.hostname.toLowerCase().replace(/^(www|m|mobile|web)\./, '') + x.pathname.replace(/\/+$/, '') + (keep.length ? '?' + keep.join('&') : '');
  }
  function findDup(u, exceptId) {
    var k = dupKey(u); if (!k) return null;
    for (var i = 0; i < R.length; i++) if (R[i].id !== exceptId && R[i].url && dupKey(R[i].url) === k) return { rec: R[i] };
    for (var j = 0; j < dismissed.length; j++) if (dupKey(dismissed[j]) === k) return { dismissed: true };
    return null;
  }
  function pickUrl(v) {   // un texte partagé depuis une appli contient souvent du texte autour du lien
    v = (v || '').trim();
    var m = /https?:\/\/[^\s]+/i.exec(v);
    return m ? m[0] : v;
  }
  function autoName(u, iso) { return ('Recette ' + linkInfo(u).label + ' du ' + fmt(iso)).slice(0, 120); }
  // Titre de la vidéo : essai au mieux (YouTube direct, puis service oEmbed public). Jamais bloquant : en cas d'échec on renvoie ''.
  var titleCache = {};
  function getJson(u, ms) {
    return new Promise(function (resolve) {
      var done = false, ctl = (typeof AbortController === 'function') ? new AbortController() : null;
      var t = setTimeout(function () { if (!done) { done = true; if (ctl) ctl.abort(); resolve(null); } }, ms);
      var end = function (v) { if (!done) { done = true; clearTimeout(t); resolve(v); } };
      try {
        fetch(u, ctl ? { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' } : { credentials: 'omit' })
          .then(function (r) { return r.ok ? r.json() : null; }).then(end, function () { end(null); });
      } catch (e) { end(null); }
    });
  }
  /* API YouTube (clé de l'utilisateur, limitée au site de l'appli) : titre et description des vidéos */
  function ytApi(ids) {
    ids = ids.filter(function (x) { return /^[\w-]{11}$/.test(x); });
    var out = {}, chunks = [];
    for (var k = 0; k < ids.length; k += 50) chunks.push(ids.slice(k, k + 50));
    return chunks.reduce(function (pr, ch) {
      return pr.then(function () {
        var u = 'https://www.googleapis.com/youtube/v3/videos?part=snippet&maxResults=50&id=' + ch.join(',') + '&key=' + encodeURIComponent(cfg.yt);
        return fetch(u, { credentials: 'omit' }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) {
            if (!r.ok) { var e = new Error('yt'); e.status = r.status; e.reason = (((j.error || {}).errors || [])[0] || {}).reason || ''; throw e; }
            (j.items || []).forEach(function (it) {
              var sn = it.snippet || {};
              if (typeof it.id === 'string') out[it.id] = { title: cleanTitle(sn.title), desc: String(sn.description || '').slice(0, 5000) };
            });
          });
        }, function () { var e = new Error('yt'); e.status = 0; throw e; });
      });
    }, Promise.resolve()).then(function () { return out; });
  }
  function ytError(e) {
    var why = e && e.reason;
    if (e && e.status === 0) return 'Pas de connexion. Réessayez.';
    if (why === 'keyInvalid' || why === 'badRequest' || (e && e.status === 400)) return 'La clé YouTube est refusée : vérifiez-la dans Réglages.';
    if (why === 'quotaExceeded' || why === 'dailyLimitExceeded') return 'Quota YouTube du jour dépassé : réessayez demain.';
    if (why === 'accessNotConfigured') return 'L’API « YouTube Data API v3 » n’est pas activée sur votre projet Google Cloud.';
    if (e && e.status === 403) return 'Clé YouTube refusée pour ce site : vérifiez la restriction « Sites web » de la clé (revisionsdescartes.github.io/*).';
    return 'La lecture de YouTube a échoué' + (e && e.status ? ' (' + e.status + ')' : '') + '.';
  }
  // Repère dans une description la liste d'ingrédients et les étapes (règles simples ; Claude fait mieux ensuite)
  function parseDesc(text) {
    var L = String(text || '').replace(/\r/g, '').split('\n').map(function (x) { return x.trim(); });
    var ING = /^[^a-z0-9\u0600-\u06ff]*(ingr[ée]dients?|ingredientes|zutaten|ingrediënten|المكونات|المقادير|مقادير)\b[^a-z0-9]*?(\(.*\))?\s*[:：]?\s*$/i;
    var STP = /^[^a-z0-9\u0600-\u06ff]*(pr[ée]paration|instructions?|[ée]tapes?|steps?|method[e]?|m[ée]thode|directions|recette|zubereitung|طريقة التحضير|الطريقة)\b.*$/i;
    var STOP = /https?:\/\/|www\.|#\w|abonne|subscribe|follow|suivez|instagram|tiktok|facebook|music|musique|♪|©|merci d|thanks for|n'oubliez|don't forget|like/i;
    function clean(x) { return x.replace(/^([-–•*·▪►✔✅☑️🔸🔹▶️➡️]|\d{1,2}\s*[.)-]|\p{Extended_Pictographic}|\uFE0F)+\s*/u, '').trim(); }
    function block(from, isStep) {
      var out = [], blank = 0;
      for (var i = from; i < L.length && out.length < 60; i++) {
        var x = L[i];
        if (!x) { if (++blank >= 2 && out.length) break; continue; }
        if (STOP.test(x)) { if (out.length) break; continue; }
        if (!isStep && STP.test(x) && x.length < 50) break;
        if (isStep && ING.test(x)) break;
        blank = 0; var c = clean(x); if (c && c.length <= (isStep ? 600 : 200)) out.push(c);
      }
      return out;
    }
    var res = { ing: [], steps: [] }, iI = -1, iS = -1;
    for (var i = 0; i < L.length; i++) {
      if (iI < 0 && ING.test(L[i]) && L[i].length < 60) iI = i;
      else if (iS < 0 && iI >= 0 && STP.test(L[i]) && L[i].length < 50) iS = i;
    }
    if (iI >= 0) res.ing = block(iI + 1, false);
    else {   // pas de titre « Ingrédients » : suite d'au moins 3 lignes qui commencent par une quantité
      var run = [];
      for (var j = 0; j < L.length; j++) {
        if (/^([-•*·]\s*)?(\d+([.,/]\d+)?|½|¼|¾|une?|deux|trois|quelques|\d)\s*\S/i.test(L[j]) && L[j].length < 120 && !STOP.test(L[j])) run.push(clean(L[j]));
        else { if (run.length >= 3) break; run = []; }
      }
      if (run.length >= 3) res.ing = run;
    }
    if (iS >= 0) res.steps = block(iS + 1, true);
    if (res.ing.length < 2) res.ing = [];
    return res;
  }
  var DESC_NOTE = 'Repris de la description de la vidéo : à vérifier.';
  function cleanTitle(t) {
    t = (typeof t === 'string' ? t : '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (t.length < 3 || /^https?:\/\//i.test(t)) return '';
    return t.slice(0, 120);
  }
  function fetchTitle(u) {
    if (!u || !/^https?:\/\//i.test(u)) return Promise.resolve('');
    if (titleCache[u] !== undefined) return Promise.resolve(titleCache[u]);
    var enc = encodeURIComponent(u), tries = [];
    if (linkInfo(u).label === 'YouTube') tries.push('https://www.youtube.com/oembed?format=json&url=' + enc);
    tries.push('https://noembed.com/embed?url=' + enc);
    var i = 0;
    function next() {
      if (i >= tries.length) { titleCache[u] = ''; return Promise.resolve(''); }
      return getJson(tries[i++], 6000).then(function (j) {
        var t = j && !j.error ? cleanTitle(j.title) : '';
        if (t) { titleCache[u] = t; return t; }
        return next();
      });
    }
    return next();
  }
  function formScreen(rec, preset, pre, shared) {
    formActive = true;
    var editing = !!rec;
    var sel = rec ? rec.type : (preset && tById[preset] ? preset : '');
    var presetMeal = (!rec && preset && preset.indexOf('repas-') === 0 && mById[preset.slice(6)]) ? preset.slice(6) : '';
    var selMeals = rec ? rec.meals : (presetMeal ? [presetMeal] : []);
    var backHref = pre ? '#a-identifier' : shared ? '#accueil' : (editing ? '#' + rec.id : (presetMeal ? '#repas/' + presetMeal : (sel ? '#' + sel : '#accueil')));
    var backLabel = pre ? 'Liens à identifier' : shared ? 'Types de plats' : (editing ? 'Retour à la recette' : (presetMeal ? mById[presetMeal].label : (sel ? tById[sel].label : 'Types de plats')));
    view.appendChild(back(backHref, backLabel));
    view.appendChild(el('h1', null, editing ? 'Modifier la recette' : (pre ? 'Classer ce lien' : (shared ? 'Ajouter ce lien' : 'Nouvelle recette'))));
    if (pre) view.appendChild(el('p', 'sub', 'Ouvrez le lien pour voir la recette, puis renseignez son nom et son type.'));
    if (shared) view.appendChild(el('p', 'sub', 'Lien reçu par partage. Vérifiez le nom proposé, puis enregistrez : le type est facultatif.'));
    if (!canEdit()) {
      var nb = el('div', 'emptybox');
      nb.appendChild(el('p', null, 'La modification n’est pas activée sur cet appareil.'));
      nb.appendChild(link('#reglages', null, 'Ouvrir les réglages'));
      view.appendChild(nb);
      return;
    }
    var f = el('form', 'form'); f.noValidate = true;
    var topSave = el('button', 'btn topsave', editing ? 'Enregistrer les modifications' : 'Enregistrer la recette'); topSave.type = 'submit';   // même bouton qu'en bas, pour les longs formulaires
    f.appendChild(topSave);
    var topErr = el('p', 'perr'); f.appendChild(topErr);   // reprend le message d'erreur du bas, visible depuis le bouton du haut

    var inUrl = textInput('f-url', rec ? rec.url : (pre ? pre.url : (shared ? shared.url : '')), 500, 'https://…'); inUrl.type = 'url'; inUrl.autocapitalize = 'off'; inUrl.setAttribute('inputmode', 'url');
    inUrl.addEventListener('change', function () { inUrl.value = pickUrl(inUrl.value); });
    inUrl.addEventListener('input', function () {
      if (statusTouched || editing) return;
      var want = inUrl.value.trim() ? 'essayer' : '';
      var r2 = f.querySelector('input[name="status"][value="' + want + '"]'); if (r2) r2.checked = true;
    });
    var urlField = field('f-url', 'Lien de la recette (YouTube, Facebook ou autre)', inUrl,
      (editing || pre) ? '' : 'Vous pouvez coller seulement un lien : le nom et le type sont alors facultatifs, et la recette ira dans « À classer ».');
    var pasteMsg = el('p', 'perr'); pasteMsg.setAttribute('role', 'alert');
    if (!editing && !pre) {
      var pasteBtn = el('button', 'btn ghost pastebtn', 'Coller le lien copié'); pasteBtn.type = 'button';
      pasteBtn.onclick = function () {
        pasteMsg.textContent = '';
        var rd = (navigator.clipboard && navigator.clipboard.readText) ? navigator.clipboard.readText() : Promise.reject(new Error('nope'));
        rd.then(function (txt) {
          var u = /https?:\/\/[^\s]+/i.exec(txt || '');
          if (!u) { pasteMsg.textContent = 'Aucun lien trouvé dans ce qui est copié. Copiez d’abord le lien de la vidéo.'; return; }
          inUrl.value = pickUrl(u[0].replace(/[)\].,;!?]+$/, ''));
          inUrl.dispatchEvent(new Event('input')); proposeTitle();
        }, function () { pasteMsg.textContent = 'Impossible de lire ce qui est copié. Appuyez longuement dans le champ du lien, puis choisissez « Coller ».'; });
      };
      urlField.insertBefore(pasteBtn, inUrl);
    }
    urlField.appendChild(pasteMsg);
    // Alerte doublon : prévient sans bloquer l'enregistrement
    var dupBox = el('p', 'callout dupwarn'); dupBox.hidden = true; dupBox.setAttribute('role', 'status'); urlField.appendChild(dupBox);
    function checkDup() {
      var u = pickUrl(inUrl.value), d = /^https?:\/\//i.test(u) ? findDup(u, rec ? rec.id : null) : null;
      dupBox.textContent = '';
      if (d && d.rec) {
        dupBox.appendChild(document.createTextNode('Ce lien est déjà dans le carnet : « ' + d.rec.name + ' ». '));
        dupBox.appendChild(link('#' + d.rec.id, null, 'Voir la fiche'));
      } else if (d && d.dismissed && !pre) dupBox.textContent = 'Vous avez déjà retiré ce lien du carnet. Vous pouvez quand même l’enregistrer.';
      dupBox.hidden = !dupBox.textContent;
    }
    inUrl.addEventListener('input', checkDup); inUrl.addEventListener('change', checkDup);
    inUrl.addEventListener('paste', function () { setTimeout(checkDup, 0); });
    checkDup();
    f.appendChild(urlField);

    var inName = textInput('f-name', rec ? rec.name : (shared ? shared.name : ''), 120, 'Ex. : Poulet rôti au citron'); inName.autocomplete = 'off';
    f.appendChild(field('f-name', (editing || pre) ? 'Nom du plat' : 'Nom du plat (facultatif si vous collez un lien)', inName,
      editing ? '' : 'Pour une vidéo, le titre est proposé automatiquement ; vous pouvez le modifier.'));
    // Nom = titre de la vidéo, tant que vous n'avez rien saisi vous-même.
    var nameTouched = false, autoFilled = '', basePh = inName.placeholder, titleSeq = 0;
    inName.addEventListener('input', function () { nameTouched = true; });
    function proposeTitle() {
      if (editing) return;
      var u = pickUrl(inUrl.value), seq = ++titleSeq;
      if (!/^https?:\/\//i.test(u)) { inName.placeholder = basePh; return; }
      if (nameTouched || (inName.value.trim() && inName.value !== autoFilled)) return;   // nom saisi ou fourni par l'appli de partage : on le garde
      inName.placeholder = 'Recherche du titre…';
      fetchTitle(u).then(function (t) {
        if (seq !== titleSeq) return;
        inName.placeholder = basePh;
        if (!t || nameTouched || !document.body.contains(inName)) return;
        if (inName.value.trim() && inName.value !== autoFilled) return;
        inName.value = t; autoFilled = t;
      });
    }
    inUrl.addEventListener('change', proposeTitle);
    inUrl.addEventListener('paste', function () { setTimeout(function () { inUrl.value = pickUrl(inUrl.value); proposeTitle(); proposeDesc(); }, 0); });
    setTimeout(proposeTitle, 0);
    // Description YouTube : récupérée avec la clé de l'appareil, ingrédients et étapes proposés s'ils sont vides
    var fetchedDesc = '', descIng = '', descSteps = '', descSeq = 0;
    var descMsg = el('p', 'help descmsg'); descMsg.setAttribute('aria-live', 'polite');
    function proposeDesc() {
      var u = pickUrl(inUrl.value), yid = ytId(u), seq = ++descSeq;
      if (!cfg.yt || !yid || (rec && rec.desc && rec.url === u)) return;
      descMsg.textContent = 'Lecture de la description de la vidéo…';
      ytApi([yid]).then(function (m) {
        if (seq !== descSeq || !document.body.contains(inUrl)) return;
        var v = m[yid]; descMsg.textContent = '';
        if (!v) { descMsg.textContent = 'Vidéo introuvable sur YouTube (privée ou supprimée ?).'; return; }
        fetchedDesc = v.desc;
        if (v.title && !nameTouched && (!inName.value.trim() || inName.value === autoFilled)) { inName.value = v.title; autoFilled = v.title; }
        var pd = parseDesc(v.desc), did = [];
        if (pd.ing.length && !taIng.value.trim()) { taIng.value = pd.ing.join('\n'); descIng = taIng.value; did.push(plural(pd.ing.length, 'ingrédient', 'ingrédients')); }
        if (pd.steps.length && !taSteps.value.trim()) { taSteps.value = pd.steps.join('\n'); descSteps = taSteps.value; did.push(plural(pd.steps.length, 'étape', 'étapes')); }
        descMsg.textContent = did.length ? did.join(' et ') + ' repris de la description de la vidéo : vérifiez-les.'
          : (v.desc ? 'La description ne contient pas de liste d’ingrédients reconnaissable ; elle sera gardée pour que Claude la lise.' : 'Cette vidéo n’a pas de description.');
      }, function (e) { if (seq === descSeq) descMsg.textContent = ytError(e); });
    }
    inUrl.addEventListener('change', proposeDesc);
    setTimeout(proposeDesc, 0);

    var ft = el('fieldset', 'field');
    ft.appendChild(el('legend', 'lbl', (editing || pre) ? 'Type de plat' : 'Type de plat (facultatif si vous collez un lien)'));
    var grid = el('div', 'chipgrid');
    TS().forEach(function (t) {
      var lab = el('label', 'chip themed ' + tcls(t.id));
      var inp = el('input'); inp.type = 'radio'; inp.name = 'type'; inp.value = t.id; if (sel === t.id) inp.checked = true;
      var cb = el('span', 'cb'); cb.appendChild(icon(t.id)); cb.appendChild(el('span', null, soft(t.label)));
      lab.appendChild(inp); lab.appendChild(cb); grid.appendChild(lab);
    });
    ft.appendChild(grid); f.appendChild(ft);

    var fm = el('fieldset', 'field');
    fm.appendChild(el('legend', 'lbl', 'Repas (facultatif)'));
    var mg = el('div', 'chipgrid');
    MEALS.forEach(function (m) {
      var lab = el('label', 'chip themed t-' + m.id);
      var inp = el('input'); inp.type = 'checkbox'; inp.name = 'meal'; inp.value = m.id; if (selMeals.indexOf(m.id) >= 0) inp.checked = true;
      var cb = el('span', 'cb'); cb.appendChild(icon(m.id)); cb.appendChild(el('span', null, m.label));
      lab.appendChild(inp); lab.appendChild(cb); mg.appendChild(lab);
    });
    var mhelp = el('p', 'help');
    fm.appendChild(mg); fm.appendChild(mhelp); f.appendChild(fm);
    var autoId = AUTO_MEAL.soupes, autoBox = mg.querySelector('input[value="' + autoId + '"]'), autoUser = autoBox.checked;
    function syncMeals() {
      var chk = f.querySelector('input[name="type"]:checked'), isAuto = !!(chk && AUTO_MEAL[chk.value] === autoId);
      if (isAuto && !autoBox.disabled) { autoUser = autoBox.checked; autoBox.checked = true; autoBox.disabled = true; }
      else if (!isAuto && autoBox.disabled) { autoBox.disabled = false; autoBox.checked = autoUser; }
      mhelp.textContent = isAuto ? 'Les soupes sont toujours au dîner. Cochez aussi Déjeuner si besoin.' : 'Cochez les deux si la recette convient au déjeuner et au dîner.';
    }
    grid.addEventListener('change', syncMeals); syncMeals();

    var fs2 = el('fieldset', 'field');
    fs2.appendChild(el('legend', 'lbl', 'Statut (facultatif)'));
    var sg = el('div', 'chipgrid');
    var statusTouched = !!rec;
    [{ id: '', label: 'Aucun', cls: 't-aclasser' }].concat(STATUSES).forEach(function (st) {
      var lab = el('label', 'chip themed ' + st.cls);
      var inp = el('input'); inp.type = 'radio'; inp.name = 'status'; inp.value = st.id;
      inp.checked = (rec ? rec.status : ((pre || shared) ? 'essayer' : '')) === st.id;
      var cb = el('span', 'cb'); cb.appendChild(el('span', null, (st.mark && st.mark !== st.label ? st.mark + ' ' : '') + st.label));
      lab.appendChild(inp); lab.appendChild(cb); sg.appendChild(lab);
    });
    sg.addEventListener('change', function () { statusTouched = true; });
    fs2.appendChild(sg); fs2.appendChild(el('p', 'help', 'Sans choix de votre part, un lien collé passe automatiquement en « À essayer ».'));
    f.appendChild(fs2);

    var inCook = textInput('f-cook', rec && rec.cook, 60, 'Ex. : Four, poêle, sans cuisson');
    var fCook = field('f-cook', 'Cuisson ou méthode (facultatif)', inCook); f.appendChild(fCook);
    var inServ = textInput('f-serv', rec && rec.servings, 60, 'Ex. : 4 personnes');
    var fServ = field('f-serv', 'Nombre de personnes (facultatif)', inServ); f.appendChild(fServ);
    var taIng = textArea('f-ing', rec && rec.ing.join('\n'), '2 œufs\n150 g de farine\n1 pincée de sel');
    var fIng = field('f-ing', 'Ingrédients', taIng, 'Un ingrédient par ligne.'); f.appendChild(fIng); fIng.appendChild(descMsg);
    var taSteps = textArea('f-steps', rec && rec.steps.join('\n'), 'Mélanger les ingrédients secs.\nAjouter les œufs.\nCuire 20 minutes à 180 °C.');
    var fSteps = field('f-steps', 'Étapes de la recette', taSteps, 'Une étape par ligne. Les numéros sont ajoutés automatiquement.'); f.appendChild(fSteps);
    // Une astuce n'est pas un plat : ni repas, ni cuisson, ni nombre de personnes ; le matériel remplace les ingrédients.
    function syncKind() {
      var chk = f.querySelector('input[name="type"]:checked'), tipKind = !!(chk && TIPTYPES[chk.value]);
      fm.hidden = tipKind; fCook.hidden = tipKind; fServ.hidden = tipKind;
      fIng.querySelector('.lbl').textContent = tipKind ? 'Matériel (facultatif)' : 'Ingrédients';
      fIng.querySelector('.help').textContent = tipKind ? 'Un élément par ligne.' : 'Un ingrédient par ligne.';
      taIng.placeholder = tipKind ? 'Vinaigre blanc\nChiffon microfibre' : '2 œufs\n150 g de farine\n1 pincée de sel';
      fSteps.querySelector('.lbl').textContent = tipKind ? 'Étapes ou description de l’astuce' : 'Étapes de la recette';
      taSteps.placeholder = tipKind ? 'Verser le vinaigre sur le calcaire.\nLaisser agir 30 minutes.\nRincer.' : 'Mélanger les ingrédients secs.\nAjouter les œufs.\nCuire 20 minutes à 180 °C.';
    }
    var nameLbl = f.querySelector('label[for="f-name"]'), nameLbl0 = nameLbl.textContent, fTips = null, saveBtn = null;
    function syncKind2() {
      var chk = f.querySelector('input[name="type"]:checked'), tipKind = !!(chk && TIPTYPES[chk.value]);
      nameLbl.textContent = tipKind ? nameLbl0.replace('Nom du plat', 'Titre de l’astuce') : nameLbl0;
      if (fTips) fTips.hidden = tipKind;
      var lbl = editing ? 'Enregistrer les modifications' : (tipKind ? 'Enregistrer l’astuce' : 'Enregistrer la recette');
      topSave.textContent = lbl; if (saveBtn) saveBtn.textContent = lbl;
    }
    grid.addEventListener('change', syncKind); grid.addEventListener('change', syncKind2); syncKind();
    var taTips = textArea('f-tips', rec && rec.tips.join('\n'), 'Laisser reposer la pâte 5 minutes.');
    taTips.style.minHeight = '5rem';
    fTips = field('f-tips', 'Astuces (facultatif)', taTips, 'Une astuce par ligne.'); f.appendChild(fTips);
    // Photo (facultatif) : choisie ici, envoyée au moment d'enregistrer
    var newShot = null, dropPhoto = false;
    var pbox = el('div', 'field fphoto'), pprev = el('div', 'fphoto-prev'), pmsg = el('p', 'help');
    var pchoose = el('button', 'btn small ghost', ''); pchoose.type = 'button';
    var pdel = el('button', 'btn small ghost', 'Retirer la photo'); pdel.type = 'button';
    var drawPhoto = function () {
      pprev.textContent = '';
      var src = newShot ? newShot.url : (!dropPhoto && rec && rec.photo ? photoSrc(rec) : '');
      if (src) { var pi = el('img'); pi.alt = 'Aperçu de la photo'; pi.src = src; pprev.appendChild(pi); }
      pprev.hidden = !src; pdel.hidden = !src;
      pchoose.textContent = src ? 'Changer la photo' : '📷 Ajouter une photo';
    };
    var fpin = photoInput(function (fl) {
      pmsg.textContent = 'Préparation…';
      shrinkPhoto(fl).then(function (shot) { newShot = shot; dropPhoto = false; pmsg.textContent = ''; drawPhoto(); }, function (e) { pmsg.textContent = photoError(e); });
    });
    pchoose.onclick = function () { fpin.click(); };
    pdel.onclick = function () { newShot = null; dropPhoto = true; drawPhoto(); };
    var pbtns = el('div', 'photorow'); pbtns.appendChild(pchoose); pbtns.appendChild(pdel); pbtns.appendChild(fpin);
    var plab = el('span', 'lbl', 'Photo (facultatif)');
    pbox.appendChild(plab); pbox.appendChild(pprev); pbox.appendChild(pbtns); pbox.appendChild(pmsg);
    if (canEdit()) f.appendChild(pbox);
    drawPhoto();

    var err = el('p', 'err'); err.setAttribute('role', 'alert');
    var status = el('p', 'status'); status.setAttribute('aria-live', 'polite');
    f.appendChild(err); f.appendChild(status);
    try { new MutationObserver(function () { topErr.textContent = err.textContent; }).observe(err, { childList: true, characterData: true, subtree: true }); } catch (x) {}

    var actions = el('div', 'actions');
    var save = el('button', 'btn', editing ? 'Enregistrer les modifications' : 'Enregistrer la recette'); save.type = 'submit';
    saveBtn = save; syncKind2();
    var cancel = link(backHref, 'btn ghost', 'Annuler');
    actions.appendChild(save); actions.appendChild(cancel); f.appendChild(actions);

    if (editing) f.appendChild(removeControl(rec, err, status));

    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      err.textContent = '';
      var name = inName.value.trim();
      var checked = f.querySelector('input[name="type"]:checked');
      var type = checked ? checked.value : '';
      var url = pickUrl(inUrl.value);
      if (url) {
        var tryUrl = /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : 'https://' + url;
        url = cleanUrl(tryUrl);
        if (!url) { err.textContent = 'Ce lien n’est pas valide. Il doit commencer par http ou https.'; inUrl.focus(); return; }
      }
      var viaLink = !editing && !pre && !!url;   // lien collé : nom et type deviennent facultatifs
      var today = new Date().toISOString().slice(0, 10);
      if (!name && viaLink) name = autoName(url, today);
      if (!type && viaLink) type = 'aclasser';
      if (!name) { err.textContent = (editing || pre) ? 'Indiquez le nom du plat.' : 'Indiquez le nom du plat, ou collez un lien.'; inName.focus(); return; }
      if (!type) { err.textContent = 'Choisissez un type de plat.'; var first = f.querySelector('input[name="type"]'); if (first) first.focus(); return; }
      var ing = lines(taIng.value, 60, false), steps = lines(taSteps.value, 60, true), tips = lines(taTips.value, 20, false);
      var id = rec ? rec.id : newId();
      var ingChanged = rec && ing.join('\n') !== rec.ing.join('\n');
      var stepsChanged = rec && steps.join('\n') !== rec.steps.join('\n');
      var reset = rec && ingChanged && rec.lvl !== 'complete';   // liste modifiée à la main : l'ancienne mention de fiabilité ne vaut plus
      var out = {
        id: id, name: name, type: type, cook: TIPTYPES[type] ? '' : inCook.value.trim(), servings: TIPTYPES[type] ? '' : inServ.value.trim(),
        ing: ing, steps: steps, tips: tips, url: url,
        src: rec ? rec.src : (pre ? pre.src : 'Ajoutée'), btn: rec ? rec.btn : (pre ? pre.btn : (url ? linkInfo(url).btn : 'Ouvrir le lien ↗')),
        date: rec && rec.date ? rec.date : (pre && pre.date ? pre.date : today),
        lvl: rec ? (reset ? 'user' : rec.lvl) : 'user',
        probable: rec && !reset ? rec.probable : [], ingNote: rec && !reset ? rec.ingNote : '',
        stepsNote: rec && !stepsChanged ? rec.stepsNote : '',
        sum: rec && !ingChanged ? rec.sum : ing.slice(0, 4).join(', '),
        ts: rec ? rec.ts : Date.now(),
        status: cleanStatus((f.querySelector('input[name="status"]:checked') || {}).value),
        desc: fetchedDesc || undefined,
        meals: TIPTYPES[type] ? [] : cleanMeals(Array.prototype.map.call(f.querySelectorAll('input[name="meal"]:checked:not(:disabled)'), function (x) { return x.value; }))
      };
      if (descIng && taIng.value === descIng && ing.length && (!rec || !rec.ing.length)) { out.lvl = 'partial'; out.ingNote = DESC_NOTE; }   // liste reprise telle quelle de la description
      save.disabled = true; topSave.disabled = true; status.textContent = newShot ? 'Envoi de la photo…' : 'Enregistrement…';
      var oldPhoto = rec ? rec.photo : '';
      (newShot ? uploadPhoto(id, newShot) : Promise.resolve(dropPhoto ? '' : undefined)).then(function (ph) {
        status.textContent = 'Enregistrement…';
        return commit({ id: id, rec: out, dismiss: pre ? pre.key : undefined, photo: ph, desc: fetchedDesc || undefined }, (rec ? 'Modifie : ' : 'Ajoute : ') + name).then(function () { return ph; });
      }).then(function (ph) {
        if (ph !== undefined && oldPhoto && oldPhoto !== ph) dropPhotoFile(oldPhoto);
        if (pre) { flash = '« ' + name + ' » enregistrée.'; location.hash = '#a-identifier'; } else location.hash = '#' + id;
      }, function (e) {
        save.disabled = false; topSave.disabled = false; status.textContent = ''; err.textContent = writeError(e);
        try { err.scrollIntoView({ block: 'center' }); } catch (x) {}   // l'erreur est en bas : on l'amène à l'écran même si le clic venait du haut
      });
    });
    view.appendChild(f);
  }

  /* Réglages : dépôt de données et jeton */
  function settingsScreen() {
    formActive = true;
    view.appendChild(back('#accueil', 'Types de plats'));
    view.appendChild(el('h1', null, 'Réglages'));
    view.appendChild(el('p', 'qintro', 'Tout le monde peut lire le carnet. Pour le modifier depuis cet appareil, collez ici un jeton GitHub limité au dépôt du carnet. Le jeton reste sur cet appareil.'));
    var f = el('form', 'form'); f.noValidate = true;
    var inRepo = textInput('c-repo', cfg.repo, 100, DEFAULT_REPO); inRepo.autocapitalize = 'off'; inRepo.autocomplete = 'off';
    f.appendChild(field('c-repo', 'Dépôt des données', inRepo, 'Format : propriétaire/nom'));
    var inTok = el('input'); inTok.type = 'password'; inTok.id = 'c-tok'; inTok.autocomplete = 'off'; inTok.autocapitalize = 'off';
    inTok.placeholder = cfg.token ? 'Jeton enregistré : laissez vide pour le garder' : 'github_pat_…';
    f.appendChild(field('c-tok', 'Jeton GitHub', inTok, 'Ne le partagez avec personne.'));

    var how = el('details', 'qgroup');
    var hs = el('summary'); hs.appendChild(el('span', null, 'Comment créer le jeton')); how.appendChild(hs);
    var ol = el('ol', 'tips howto');
    ['Sur github.com : votre photo de profil, Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new token.',
     'Resource owner : le propriétaire du dépôt du carnet. Expiration : 1 an au maximum.',
     'Repository access : « Only select repositories », puis le dépôt du carnet uniquement.',
     'Repository permissions : Contents → « Read and write ». Aucune autre permission.',
     'Generate token, copiez-le tout de suite (il ne sera plus affiché) et collez-le ci-dessus.'
    ].forEach(function (x) { ol.appendChild(el('li', null, x)); });
    how.appendChild(ol); f.appendChild(how);

    var inYt = el('input'); inYt.type = 'password'; inYt.id = 'c-yt'; inYt.autocomplete = 'off'; inYt.autocapitalize = 'off'; inYt.spellcheck = false;
    inYt.placeholder = cfg.yt ? 'Clé enregistrée : laissez vide pour la garder' : 'AIza…';
    f.appendChild(field('c-yt', 'Clé YouTube (facultatif)', inYt, 'Pour reprendre les ingrédients des descriptions de vidéos. Elle reste sur cet appareil.'));
    var howY = el('details', 'qgroup');
    var hsY = el('summary'); hsY.appendChild(el('span', null, 'Comment créer la clé YouTube')); howY.appendChild(hsY);
    var olY = el('ol', 'tips howto');
    ['Sur console.cloud.google.com, connecté à votre compte Google : créez un projet (par exemple « Carnet de recettes »).',
     'Menu « API et services » > « Bibliothèque » : cherchez « YouTube Data API v3 » et activez-la. C’est gratuit, aucune carte bancaire n’est demandée.',
     '« API et services » > « Identifiants » > « Créer des identifiants » > « Clé API ».',
     'Modifiez la clé : « Restrictions relatives aux applications » → « Sites web », ajoutez https://revisionsdescartes.github.io/* ; « Restrictions relatives aux API » → « YouTube Data API v3 » seulement.',
     'Copiez la clé (elle commence par AIza) et collez-la ci-dessus, puis « Enregistrer et tester ».'
    ].forEach(function (x) { olY.appendChild(el('li', null, x)); });
    howY.appendChild(olY); f.appendChild(howY);

    var msg = el('p', 'status'); msg.setAttribute('aria-live', 'polite');
    var err = el('p', 'err'); err.setAttribute('role', 'alert');
    var msgY = el('p', 'status ytmsg'); msgY.setAttribute('aria-live', 'polite');
    f.appendChild(err); f.appendChild(msg); f.appendChild(msgY);
    var actions = el('div', 'actions');
    var save = el('button', 'btn', 'Enregistrer et tester'); save.type = 'submit';
    actions.appendChild(save);
    if (cfg.token) {
      var forget = el('button', 'btn danger', 'Oublier le jeton'); forget.type = 'button';
      forget.onclick = function () { cfg.token = ''; saveCfg(); lastSync = 0; route(true); };
      actions.appendChild(forget);
    }
    if (cfg.yt) {
      var forgetY = el('button', 'btn danger', 'Oublier la clé YouTube'); forgetY.type = 'button';
      forgetY.onclick = function () { delete cfg.yt; saveCfg(); route(true); };
      actions.appendChild(forgetY);
    }
    f.appendChild(actions);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault(); err.textContent = ''; msg.textContent = '';
      var repo = inRepo.value.trim();
      if (!REPO_RE.test(repo)) { err.textContent = 'Le dépôt doit s’écrire propriétaire/nom.'; inRepo.focus(); return; }
      var tok = inTok.value.trim(), yk = inYt.value.trim();
      if (yk && !/^[A-Za-z0-9_-]{20,60}$/.test(yk)) { err.textContent = 'Cette clé YouTube n’a pas le bon format (elle commence en général par AIza).'; inYt.focus(); return; }
      cfg.repo = repo; if (tok) cfg.token = tok; if (yk) cfg.yt = yk; saveCfg();
      if (yk) {   // test de la clé sur une vidéo du carnet
        var anyYt = R.map(function (r) { return ytId(r.url); }).filter(Boolean)[0] || 'dQw4w9WgXcQ';
        ytApi([anyYt]).then(function () { msgY.textContent = 'Clé YouTube valide.'; }, function (e) { msgY.textContent = ytError(e); });
      }
      save.disabled = true; msg.textContent = 'Test de la connexion…';
      api('/repos/' + cfg.repo).then(function (j) {
        save.disabled = false; msg.textContent = '';
        if (j && j.permissions && j.permissions.push) {
          msg.textContent = 'Connexion réussie : vous pouvez modifier le carnet depuis cet appareil.';
        } else if (cfg.token) {
          err.textContent = 'Le dépôt est accessible, mais ce jeton ne peut pas y écrire. Vérifiez la permission Contents : Read and write.';
        } else {
          msg.textContent = 'Dépôt accessible en lecture. Ajoutez un jeton pour pouvoir modifier.';
        }
        refreshData(true);
      }, function (e) {
        save.disabled = false; msg.textContent = '';
        err.textContent = e.status === 401 ? 'Jeton refusé ou expiré.'
          : e.status === 404 ? 'Dépôt introuvable. Vérifiez son nom et que le jeton y a accès.'
          : !e.status ? 'Pas de connexion. Réessayez.' : 'Échec du test (' + e.status + ').';
      });
    });
    view.appendChild(f);

    var bk = el('section', 'sheet'); bk.setAttribute('aria-labelledby', 'h-bk');
    var bh = el('h2', null, 'Sauvegarde'); bh.id = 'h-bk'; bk.appendChild(bh);
    var nIn = R.length;
    var last = lsGet('carnet:backup'), lastTxt = last && /^\d{4}-\d{2}-\d{2}$/.test(last) ? fmt(last) : '';
    bk.appendChild(el('p', 'note', 'Télécharge une copie de vos ' + nIn + ' recettes (fichier recettes.json). Dernière sauvegarde sur cet appareil : ' + (lastTxt || 'aucune') + '.'));
    var bb = el('button', 'btn', 'Télécharger une sauvegarde'); bb.type = 'button';
    var bm = el('p', 'status'); bm.setAttribute('aria-live', 'polite');
    bb.onclick = function () {
      var today = new Date().toISOString().slice(0, 10);
      var txt = JSON.stringify({ recipes: R, typeOrder: order, dismissed: dismissed }, null, 1) + '\n';
      try {
        var url = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
        var a = el('a'); a.href = url; a.download = 'carnet-recettes-' + today + '.json'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        lsSet('carnet:backup', today);
        bm.textContent = 'Sauvegarde téléchargée (' + R.length + ' recettes). Cherchez « carnet-recettes-' + today + '.json » dans vos téléchargements.';
      } catch (e) { bm.textContent = 'Le téléchargement a échoué sur cet appareil.'; }
    };
    bk.appendChild(bb); bk.appendChild(bm);
    bk.appendChild(el('p', 'help', 'Pour restaurer : remplacez le fichier recettes.json du dépôt GitHub par cette copie, ou demandez-moi dans Claude. GitHub garde aussi l’historique des versions du fichier.'));
    view.appendChild(bk);
    if (canEdit()) view.appendChild(fillSection());
    view.appendChild(el('p', 'help buildno', 'Version ' + BUILD));
  }

  /* Fiches depuis les vidéos : l'appli prépare les liens et la consigne pour NotebookLM, puis lit sa réponse */
  var FILL_LOT = 10;
  function fillTodo() { return R.filter(function (r) { return !r.ing.length && !isTip(r) && !!ytId(r.url); }); }
  function fillPrompt(lot) {
    return 'Pour chacune des vidéos listées ci-dessous, rédige une fiche recette en français à partir de la transcription de la source qui lui correspond. Le titre de la source peut être dans une autre langue ou légèrement différent : associe-les par le sens. Ignore les vidéos de la liste qui n’ont pas de source.\n' +
      'Respecte exactement ce format, en texte simple, sans gras, sans tableau, sans rien écrire avant ni après :\n\n' +
      '### CODE\nCUISSON: durée totale si elle est dite, sinon rien\nPORTIONS: nombre si il est dit, sinon rien\nFIABILITE: complète ou partielle\nINGREDIENTS:\n- un ingrédient par ligne, avec sa quantité si elle est dite\nETAPES:\n1. une étape par ligne\nASTUCES:\n- facultatif\n\n' +
      'Règles :\n- CODE est le code donné devant chaque vidéo (il commence par r-), recopié tel quel.\n- N’invente aucune quantité : si la vidéo ne la donne pas, écris l’ingrédient seul.\n- FIABILITE vaut « complète » seulement si les quantités principales sont données dans la vidéo.\n- Traduis en français si la vidéo est dans une autre langue.\n- Si aucune source ne correspond ou si la transcription est vide, écris la ligne ### CODE puis INTROUVABLE.\n\nVidéos :\n' +
      lot.map(function (r) { return r.id + ' = ' + r.name + ' (https://www.youtube.com/watch?v=' + ytId(r.url) + ')'; }).join('\n') + '\n';
  }
  function parseFill(txt) {
    var out = [], cur = null, sec = '';
    var empty = /^(rien|vide|aucun|aucune|non précisé|non précisée|non indiqué|non indiquée|n\/a|-|—)?\.?$/i;
    function clean(x) { return x.replace(/\*\*|__|`/g, '').replace(/\s*\[\d+(?:\s*[-,–]\s*\d+)*\]/g, '').trim(); }
    function item(x) { return x.replace(/^(\d+\s*[.)]\s*|[-•*·]\s+)/, '').trim(); }
    String(txt || '').slice(0, 200000).split(/\r?\n/).forEach(function (raw) {
      var l = clean(raw); if (!l) return;
      var h = /^[#=\s]*\b(r-[a-z0-9]{6,20})\b\s*$/.exec(l) || /^#{2,}\s*(r-[a-z0-9]{6,20})\b/.exec(l);
      if (h) { cur = { id: h[1], ing: [], steps: [], tips: [], cook: '', servings: '', lvl: 'partial', missing: false }; out.push(cur); sec = ''; return; }
      if (!cur) return;
      if (/^introuvable\b/i.test(l)) { cur.missing = true; return; }
      var m = /^(cuisson|portions?|fiabilit[ée]|ingr[ée]dients?|[ée]tapes?|astuces?)\s*:\s*(.*)$/i.exec(l);
      if (m) {
        var k = m[1].toLowerCase().charAt(0), v = m[2].trim(); if (empty.test(v)) v = '';
        if (k === 'c') { cur.cook = v.slice(0, 60); sec = ''; }
        else if (k === 'p') { cur.servings = v.slice(0, 60); sec = ''; }
        else if (k === 'f') { cur.lvl = /compl/i.test(v) ? 'complete' : 'partial'; sec = ''; }
        else { sec = k === 'i' ? 'ing' : k === 'a' ? 'tips' : 'steps'; if (v) cur[sec].push(item(v)); }
        return;
      }
      if (sec) { var it = item(l); if (it && !empty.test(it) && !/^facultatif$/i.test(it)) cur[sec].push(it.slice(0, sec === 'ing' ? 400 : 600)); }
    });
    out.forEach(function (c) { c.ing = c.ing.slice(0, 60); c.steps = c.steps.slice(0, 60); c.tips = c.tips.slice(0, 20); });
    return out;
  }
  function fillSection() {
    var sec = el('section', 'sheet fill'); sec.setAttribute('aria-labelledby', 'h-fill');
    var h = el('h2', null, 'Fiches depuis les vidéos'); h.id = 'h-fill'; sec.appendChild(h);
    var body = el('div'); sec.appendChild(body);
    function copyBtn(label, getText, done) {
      var b = el('button', 'btn', label); b.type = 'button';
      var st = el('p', 'status'); st.setAttribute('aria-live', 'polite');
      var ta = el('textarea', 'filltxt'); ta.readOnly = true; ta.rows = 4; ta.hidden = true; ta.setAttribute('aria-label', label);
      b.onclick = function () {
        var t = getText();
        var fb = function () { ta.hidden = false; ta.value = t; try { ta.focus(); ta.select(); } catch (e) {} st.textContent = 'Copie automatique impossible : sélectionnez le texte ci-dessous et copiez-le.'; };
        try { navigator.clipboard.writeText(t).then(function () { st.textContent = done; }, fb); } catch (e) { fb(); }
      };
      var w = el('div', 'fillstep'); w.appendChild(b); w.appendChild(st); w.appendChild(ta); return w;
    }
    function draw(msg) {
      body.textContent = '';
      var todo = fillTodo(), lot = todo.slice(0, FILL_LOT);
      if (msg) { var ok = el('p', 'status', msg); ok.setAttribute('role', 'status'); body.appendChild(ok); }
      if (!todo.length) { body.appendChild(el('p', 'note', 'Toutes les recettes YouTube ont déjà leurs ingrédients.')); return; }
      body.appendChild(el('p', 'note', plural(todo.length, 'recette YouTube n’a', 'recettes YouTube n’ont') + ' pas encore d’ingrédients.'));
      body.appendChild(ytBatch(todo));
      var nlm = el('details', 'fillsee nlm'); nlm.appendChild(el('summary', null, 'Autre méthode : NotebookLM, par lots de ' + FILL_LOT));
      body.appendChild(nlm);
      var ol = el('ol', 'fillsteps');
      var l1 = el('li'); l1.appendChild(el('p', null, 'Dans NotebookLM, créez un carnet et ajoutez ces ' + lot.length + ' liens comme sources (« YouTube » ou « Site web »).'));
      l1.appendChild(el('p', 'help', 'Sur tablette ou téléphone, NotebookLM n’accepte qu’un lien à la fois : copiez-les un par un. Le bouton passe à « Copié ✓ » pour vous repérer.'));
      var one = el('ul', 'fillrows filllinks');
      lot.forEach(function (r, k) {
        var li = el('li', 'filllink'), b = el('button', 'btn small', 'Copier ' + (k + 1)); b.type = 'button';
        var u = 'https://www.youtube.com/watch?v=' + ytId(r.url);
        b.setAttribute('aria-label', 'Copier le lien ' + (k + 1) + ' : ' + r.name);
        var inp = el('input', 'filltxt'); inp.type = 'text'; inp.readOnly = true; inp.value = u; inp.hidden = true; inp.setAttribute('aria-label', 'Lien ' + (k + 1));
        b.onclick = function () {
          var fb = function () { inp.hidden = false; try { inp.focus(); inp.select(); } catch (e) {} };
          try { navigator.clipboard.writeText(u).then(function () { b.textContent = 'Copié ✓'; b.classList.add('done'); }, fb); } catch (e) { fb(); }
        };
        li.appendChild(b); li.appendChild(el('span', 'fillname', r.name)); li.appendChild(inp); one.appendChild(li);
      });
      l1.appendChild(one);
      var all = el('details', 'fillsee'); all.appendChild(el('summary', null, 'Sur ordinateur : copier les ' + lot.length + ' liens d’un coup'));
      all.appendChild(copyBtn('Copier les ' + lot.length + ' liens', function () { return lot.map(function (r) { return 'https://www.youtube.com/watch?v=' + ytId(r.url); }).join('\n') + '\n'; }, 'Liens copiés (un par ligne).'));
      l1.appendChild(all);
      var l2 = el('li'); l2.appendChild(el('p', null, 'Collez cette consigne dans la discussion de NotebookLM.'));
      l2.appendChild(copyBtn('Copier la consigne', function () { return fillPrompt(lot); }, 'Consigne copiée.'));
      var l3 = el('li'); l3.appendChild(el('p', null, 'Copiez la réponse de NotebookLM et collez-la ici.'));
      var ta = el('textarea', 'filltxt'); ta.rows = 6; ta.id = 'fill-in'; ta.setAttribute('aria-label', 'Réponse de NotebookLM'); ta.placeholder = '### r-…';
      var an = el('button', 'btn', 'Analyser la réponse'); an.type = 'button';
      var err = el('p', 'err'); err.setAttribute('role', 'alert');
      var prev = el('div', 'fillprev');
      l3.appendChild(ta); l3.appendChild(an); l3.appendChild(err); l3.appendChild(prev);
      ol.appendChild(l1); ol.appendChild(l2); ol.appendChild(l3); nlm.appendChild(ol);
      an.onclick = function () {
        err.textContent = ''; prev.textContent = '';
        var found = parseFill(ta.value), seen = Object.create(null), rows = [], unknown = 0;
        found.forEach(function (c) { var r = byId[c.id]; if (!r || seen[c.id]) { unknown++; return; } seen[c.id] = 1; rows.push({ c: c, r: r }); });
        if (!rows.length) { err.textContent = 'Aucune fiche reconnue. La réponse doit contenir des lignes « ### r-… » comme demandé dans la consigne.'; return; }
        var ul = el('ul', 'fillrows'), boxes = [];
        rows.forEach(function (x) {
          var li = el('li'), lab = el('label', 'fillrow'), cb = el('input'); cb.type = 'checkbox';
          var usable = !x.c.missing && x.c.ing.length > 0;
          cb.checked = usable && !x.r.ing.length; cb.disabled = !usable;
          var tx = el('span', 'dtx'); tx.appendChild(el('span', 'tn2', x.r.name));
          tx.appendChild(el('span', 'td2', !usable ? (x.c.missing ? 'Vidéo introuvable ou sans transcription' : 'Aucun ingrédient dans la réponse')
            : plural(x.c.ing.length, 'ingrédient', 'ingrédients') + ' · ' + plural(x.c.steps.length, 'étape', 'étapes') + ' · ' + (x.c.lvl === 'complete' ? 'liste complète' : 'liste partielle') + (x.r.ing.length ? ' · remplacerait la liste actuelle' : '')));
          lab.appendChild(cb); lab.appendChild(tx); li.appendChild(lab);
          if (usable) { var dt = el('details', 'fillsee'); dt.appendChild(el('summary', null, 'Voir')); var pre = el('p', 'fillpre', x.c.ing.join('\n') + (x.c.steps.length ? '\n\n' + x.c.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') : '')); dt.appendChild(pre); li.appendChild(dt); }
          ul.appendChild(li); boxes.push({ cb: cb, x: x });
        });
        prev.appendChild(ul);
        if (unknown) prev.appendChild(el('p', 'help', plural(unknown, 'bloc ignoré', 'blocs ignorés') + ' (code inconnu ou en double).'));
        var go = el('button', 'btn primary', ''); go.type = 'button';
        var sync = function () { var n = boxes.filter(function (b) { return b.cb.checked; }).length; go.textContent = 'Enregistrer ' + plural(n, 'fiche', 'fiches'); go.disabled = !n; };
        boxes.forEach(function (b) { b.cb.onchange = sync; }); sync();
        go.onclick = function () {
          var items = boxes.filter(function (b) { return b.cb.checked; }).map(function (b) { return b.x.c; });
          go.disabled = true; err.textContent = ''; go.textContent = 'Enregistrement…';
          commit({ fill: items }, 'Remplit ' + plural(items.length, 'fiche', 'fiches') + ' depuis les vidéos').then(function () {
            draw(plural(items.length, 'fiche enregistrée', 'fiches enregistrées') + '.'); try { sec.scrollIntoView({ block: 'start' }); } catch (e) {}
          }, function (e) { sync(); err.textContent = writeError(e); });
        };
        prev.appendChild(go);
      };
    }
    // Toutes les recettes YouTube sans ingrédients en une fois, avec la clé de l'appareil
    function ytBatch(todo) {
      var box = el('div', 'ytbatch');
      if (!cfg.yt) { box.appendChild(el('p', 'help', 'Avec une clé YouTube (plus haut dans Réglages), l’appli reprend les ingrédients des descriptions de vidéos en une fois.')); return box; }
      var go = el('button', 'btn', 'Lire les descriptions YouTube (' + todo.length + ')'); go.type = 'button';
      var st = el('p', 'status'); st.setAttribute('aria-live', 'polite');
      var er = el('p', 'err'); er.setAttribute('role', 'alert');
      var pv = el('div', 'fillprev');
      box.appendChild(go); box.appendChild(st); box.appendChild(er); box.appendChild(pv);
      go.onclick = function () {
        go.disabled = true; er.textContent = ''; pv.textContent = ''; st.textContent = 'Lecture de ' + plural(todo.length, 'description', 'descriptions') + '…';
        ytApi(todo.map(function (r) { return ytId(r.url); })).then(function (m) {
          go.disabled = false; st.textContent = '';
          var descs = {}, rows = [], none = 0, gone = 0;
          todo.forEach(function (r) {
            var v = m[ytId(r.url)];
            if (!v) { gone++; return; }
            if (v.desc) descs[r.id] = v.desc;
            var pd = parseDesc(v.desc);
            if (pd.ing.length) rows.push({ r: r, c: { id: r.id, ing: pd.ing, steps: pd.steps, tips: [], lvl: 'partial', note: DESC_NOTE } });
            else none++;
          });
          var nd = Object.keys(descs).length;
          pv.appendChild(el('p', 'note', plural(rows.length, 'fiche trouvée', 'fiches trouvées') + ' dans les descriptions'
            + (none ? ' · ' + plural(none, 'vidéo sans liste reconnaissable', 'vidéos sans liste reconnaissable') : '')
            + (gone ? ' · ' + plural(gone, 'vidéo introuvable', 'vidéos introuvables') : '') + '.'));
          var ul = el('ul', 'fillrows'), boxes = [];
          rows.forEach(function (x) {
            var li = el('li'), lab = el('label', 'fillrow'), cb = el('input'); cb.type = 'checkbox'; cb.checked = true;
            var tx = el('span', 'dtx'); tx.appendChild(el('span', 'tn2', x.r.name));
            tx.appendChild(el('span', 'td2', plural(x.c.ing.length, 'ingrédient', 'ingrédients') + ' · ' + plural(x.c.steps.length, 'étape', 'étapes')));
            lab.appendChild(cb); lab.appendChild(tx); li.appendChild(lab);
            var dt = el('details', 'fillsee'); dt.appendChild(el('summary', null, 'Voir'));
            dt.appendChild(el('p', 'fillpre', x.c.ing.join('\n') + (x.c.steps.length ? '\n\n' + x.c.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n') : '')));
            li.appendChild(dt); ul.appendChild(li); boxes.push({ cb: cb, x: x });
          });
          if (rows.length) pv.appendChild(ul);
          if (nd) pv.appendChild(el('p', 'help', 'Les ' + plural(nd, 'description est gardée', 'descriptions sont gardées') + ' avec les recettes : Claude pourra les relire pour compléter les autres fiches.'));
          if (!nd && !rows.length) return;
          var sv = el('button', 'btn primary', ''); sv.type = 'button';
          var sync = function () { var n = boxes.filter(function (b) { return b.cb.checked; }).length; sv.textContent = n ? 'Enregistrer ' + plural(n, 'fiche', 'fiches') : 'Enregistrer les descriptions'; };
          boxes.forEach(function (b) { b.cb.onchange = sync; }); sync();
          sv.onclick = function () {
            var items = boxes.filter(function (b) { return b.cb.checked; }).map(function (b) { return b.x.c; });
            sv.disabled = true; er.textContent = ''; sv.textContent = 'Enregistrement…';
            commit({ fill: items, descs: descs }, 'Descriptions YouTube' + (items.length ? ' et ' + plural(items.length, 'fiche', 'fiches') : '')).then(function () {
              draw(items.length ? plural(items.length, 'fiche enregistrée', 'fiches enregistrées') + '.' : 'Descriptions enregistrées.'); try { sec.scrollIntoView({ block: 'start' }); } catch (e) {}
            }, function (e) { sv.disabled = false; sync(); er.textContent = writeError(e); });
          };
          pv.appendChild(sv);
        }, function (e) { go.disabled = false; st.textContent = ''; er.textContent = ytError(e); });
      };
      return box;
    }
    draw('');
    return sec;
  }

  function missingScreen() {
    view.appendChild(back('#accueil', 'Types de plats'));
    view.appendChild(el('h1', null, 'Recette introuvable'));
    view.appendChild(el('p', 'sub', 'Cette recette n’existe plus ou n’est pas encore chargée.'));
  }

  /* Liens à identifier */
  /* À traiter : toutes les « boîtes » au même endroit */
  function todoScreen() {
    searchQ = '';
    view.appendChild(back('#accueil', 'Types de plats'));
    view.appendChild(el('h1', null, 'À traiter'));
    view.appendChild(el('p', 'qintro', 'Tout ce qui attend d’être complété ou rangé.'));
    var c = todoCounts();
    var ul = el('ul', 'todos');
    [
      { href: '#a-identifier', title: 'Liens à identifier', n: c.links, unit: ['lien', 'liens'], desc: 'Liens partagés dont le nom n’est pas connu' },
      { href: '#aclasser', title: 'À classer', n: c.aclasser, unit: ['recette', 'recettes'], desc: 'Recettes sans type de plat précis' },
      { href: '#repas/sans', title: 'Sans repas', n: c.sans, unit: ['recette', 'recettes'], desc: 'Recettes ni au déjeuner ni au dîner' },
      { href: '#a-completer', title: 'À compléter', n: c.compl, unit: ['recette', 'recettes'], desc: 'Liste d’ingrédients absente ou incomplète' }
    ].forEach(function (x) {
      var li = el('li'), a = link(x.href, 'todo' + (x.n ? '' : ' zero'));
      var tx = el('span', 'dtx');
      tx.appendChild(el('span', 'tn2', x.title));
      tx.appendChild(el('span', 'td2', x.desc));
      a.appendChild(tx);
      a.appendChild(el('span', 'cnt', x.n ? String(x.n) : '✓'));
      a.appendChild(el('span', 'chev', '›'));
      var lab = x.n ? plural(x.n, x.unit[0], x.unit[1]) : 'rien à faire'; a.setAttribute('aria-label', x.title + ' : ' + lab);
      li.appendChild(a); ul.appendChild(li);
    });
    view.appendChild(ul);
  }
  function completeScreen() {
    searchQ = ''; cameFrom = '#a-completer';
    var items = R.filter(function (r) { return !!incompleteWhy(r); });
    view.appendChild(back('#a-traiter', 'À traiter'));
    view.appendChild(el('h1', null, 'À compléter'));
    view.appendChild(el('p', 'qintro', 'Recettes dont la liste d’ingrédients est absente ou incomplète. Un point à droite d’une ligne indique qu’elle est incomplète.'));
    if (!items.length) { var b = el('div', 'emptybox'); b.appendChild(el('p', null, 'Toutes les recettes ont leurs ingrédients.')); view.appendChild(b); return; }
    view.appendChild(rowList(items, true));
  }
  var flash = '', qOpen = Object.create(null), qBack = null, qToast = '', prevH = '';
  /* Position dans la liste « Liens à identifier » : mémorisée quand on ouvre un lien ou le formulaire, retrouvée au retour */
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  try {
    var q0 = JSON.parse(ssGet('carnet:q') || 'null');
    if (q0 && typeof q0.y === 'number' && q0.y >= 0 && q0.y < 1e6) {
      qBack = { y: Math.round(q0.y) };
      Object.keys(q0.open || {}).slice(0, 10).forEach(function (t) { if (q0.open[t] === true) qOpen[String(t).slice(0, 40)] = true; });
    }
  } catch (e) {}
  function rememberQ() {
    qBack = { y: Math.round(window.pageYOffset || 0) };
    var o = {}; Object.keys(qOpen).forEach(function (t) { if (qOpen[t]) o[t] = true; });
    ssSet('carnet:q', JSON.stringify({ y: qBack.y, open: o }));
  }
  var toastEl = null, toastT = 0;
  function showToast(msg) {
    if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl);
    toastEl = el('div', 'toast', msg); toastEl.setAttribute('role', 'status');
    document.body.appendChild(toastEl);
    clearTimeout(toastT); toastT = setTimeout(function () { if (toastEl && toastEl.parentNode) toastEl.parentNode.removeChild(toastEl); toastEl = null; }, 4500);
  }
  function queueToast() { if (qToast && (window.pageYOffset || 0) > 150) showToast(qToast); qToast = ''; }
  function queueScreen() {
    searchQ = '';
    view.appendChild(back('#a-traiter', 'À traiter'));
    view.appendChild(el('h1', null, 'Liens à identifier'));
    var left = pendingList();
    view.appendChild(el('p', 'qintro', 'Ces liens ont été partagés comme recettes, mais leur nom n’est pas connu. Le numéro permet de les citer dans le chat.' + (canEdit() ? ' Ouvrez un lien, puis classez-le en recette ou retirez-le de la liste.' : '')));
    if (flash) { var fmsg = flash + ' ' + plural(left.length, 'lien restant', 'liens restants') + '.'; var fl = el('p', 'status', fmsg); fl.setAttribute('role', 'status'); view.appendChild(fl); qToast = fmsg; flash = ''; }
    var errBox = el('p', 'err'); errBox.setAttribute('role', 'alert');
    function group(title, rows) {
      var d = el('details', 'qgroup');
      if (qOpen[title]) d.open = true;
      d.addEventListener('toggle', function () { qOpen[title] = d.open; });
      var s = el('summary'); s.appendChild(el('span', null, title)); s.appendChild(el('span', 'n', plural(rows.length, 'lien', 'liens'))); d.appendChild(s);
      var ul = el('ul', 'qlist');
      rows.forEach(function (r) {
        var li = el('li');
        li.appendChild(el('span', 'qid', r.id));
        var dd = el('span', 'qdate', fmt(r.date));
        if (r.note) dd.appendChild(el('small', null, r.note));
        li.appendChild(dd);
        var op = ext(r.url, null, 'Ouvrir ↗'); op.addEventListener('click', rememberQ); li.appendChild(op);
        if (canEdit()) {
          var act = el('div', 'qact');
          var cl = link('#classer/' + r.id, 'btn small', 'Classer'); cl.addEventListener('click', rememberQ);
          var rm = el('button', 'linkbtn dng', 'Retirer'); rm.type = 'button';
          rm.onclick = function () {
            act.textContent = '';
            act.appendChild(el('span', 'qask', 'Retirer ' + r.id + ' de la liste ?'));
            var yes = el('button', 'btn small danger', 'Oui'); yes.type = 'button';
            var no = el('button', 'btn small ghost', 'Non'); no.type = 'button';
            no.onclick = function () { act.textContent = ''; act.appendChild(cl); act.appendChild(rm); rm.focus(); };
            yes.onclick = function () {
              yes.disabled = true; no.disabled = true; errBox.textContent = '';
              commit({ dismiss: r.key }, 'Retire le lien ' + r.id).then(function () {
                flash = 'Lien ' + r.id + ' retiré.'; view.textContent = ''; view.className = ''; queueScreen(); queueToast();
              }, function (e) { yes.disabled = false; no.disabled = false; errBox.textContent = writeError(e); });
            };
            act.appendChild(yes); act.appendChild(no); yes.focus();
          };
          act.appendChild(cl); act.appendChild(rm); li.appendChild(act);
        }
        ul.appendChild(li);
      });
      d.appendChild(ul); return d;
    }
    view.appendChild(errBox);
    var groups = [], byG = Object.create(null);
    left.forEach(function (p) { if (!byG[p.grp]) { byG[p.grp] = []; groups.push(p.grp); } byG[p.grp].push(p); });
    if (!left.length) {
      var box = el('div', 'emptybox'); box.appendChild(el('p', null, 'Tous les liens ont été traités.')); view.appendChild(box);
    }
    groups.forEach(function (g) { view.appendChild(group(g, byG[g])); });
    view.appendChild(el('p', 'hint', 'Facebook demande parfois de se connecter pour ouvrir un reel.'));
  }

  /* Partage depuis une autre appli (Android : Partager > Carnet de recettes) */
  var sharedIn = null;
  function parseShare(sp) {
    var title = (sp.get('title') || '').trim(), text = (sp.get('text') || '').trim(), url = (sp.get('url') || '').trim();
    var re = /https?:\/\/[^\s]+/i, link = '';
    [url, text, title].forEach(function (x) { if (!link) { var m = re.exec(x); if (m) link = m[0].replace(/[)\].,;!?]+$/, ''); } });
    var name = title && !re.test(title) ? title : text.replace(re, '').replace(/\s+/g, ' ').replace(/^["«“'\s:–-]+|["»”'\s:–-]+$/g, '');
    if (name.length < 3 || name.length > 100) name = '';
    return { url: link, name: name };
  }
  try {
    var sp0 = new URLSearchParams(location.search);
    if (sp0.has('url') || sp0.has('text') || sp0.has('title')) {
      sharedIn = parseShare(sp0);
      history.replaceState(null, '', location.pathname + '#partage');
    }
  } catch (e) {}

  function rerender() {
    var h = location.hash || '';
    if (document.activeElement && document.activeElement.id === 'q') {   // saisie en cours : on ne rafraîchit que les résultats
      var res = view.querySelector('.results'), body = view.querySelector('.homebody');
      if (res && body) showResults(res, body);
      return;
    }
    if (formActive || reorder || view.querySelector('.pairpick') || (h === '#a-identifier' && view.querySelector('.qask'))) return;   // pas de rafraîchissement pendant une confirmation
    route(true);
  }
  function route(quiet) {
    var h = (location.hash || '').replace(/^#/, '');
    var restoreQ = (quiet !== true && h === 'a-identifier' && /^classer\//.test(prevH) && qBack) ? qBack.y : null;   // retour du formulaire « Classer » : même position dans la liste
    if (quiet !== true) { prevH = h; reordT = null; }   // changer d'écran quitte le mode « Réorganiser »
    formActive = false;
    clearBar();
    view.textContent = '';
    view.className = '';
    var rec;
    if (byId[h]) recipeScreen(byId[h]);
    else if (tById[h]) typeScreen(tById[h]);
    else if (h.indexOf('repas/') === 0 && (mById[h.slice(6)] || h.slice(6) === 'sans')) mealScreen(h.slice(6));
    else if (h === 'a-identifier') queueScreen();
    else if (h === 'partage') { var sh = sharedIn; sharedIn = null; formScreen(null, '', null, sh); }
    else if (h === 'a-traiter') todoScreen();
    else if (h === 'a-completer') completeScreen();
    else if (h.indexOf('classer/') === 0) { var pi = PBY[h.slice(8)]; var pend = pi && pendingList().indexOf(pi) >= 0; if (pend && canEdit()) formScreen(null, '', pi); else queueScreen(); }
    else if (h === 'reglages') settingsScreen();
    else if (h === 'ajouter' || h.indexOf('ajouter/') === 0) formScreen(null, h.slice(8));
    else if (h.indexOf('modifier/') === 0) {
      rec = byId[h.slice(9)];
      if (rec) formScreen(rec); else missingScreen();
    }
    else if (h === 'repas') home('repas');
    else if (h === 'accueil') home('types');
    else home(lsGet('carnet:view'));
    if (quiet === true) return;
    try { window.scrollTo(0, restoreQ || 0); } catch (e) {}
    queueToast();
    if (!firstRoute) {
      var t = view.querySelector('h1');
      if (t) { t.tabIndex = -1; try { t.focus({ preventScroll: true }); } catch (e) {} }
    }
    firstRoute = false;
  }

  window.addEventListener('hashchange', function () { reorder = false; route(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refreshData(false); });
  window.addEventListener('online', function () { refreshData(true); });
  route();
  refreshData(true);
})();
