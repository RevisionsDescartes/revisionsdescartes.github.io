/* Moteur de flashcards du circuit coach (un seul moteur pour toutes les seances).
   Donnees : un JSON par seance, indique par <div id="app" data-deck="xxx.json">.
   Format : {id, titre, controle, couleur, lang, test_total, tags:{code:libelle},
             cartes:[{id, r, v, ex?, terme?, court?, alt?[], tags?[], svg_r?, svg_v?}]}
     r = question (recto), v = reponse (verso), terme = mot court (rend la carte inversable),
     court = reponse courte attendue au clavier, alt = autres reponses acceptees.
   Progression : localStorage "fc2-<id>" sur l'appareil (export/import en fichier).
   Repetition espacee type SM-2 (4 boutons). Modes : Reviser, Apprendre, Ecrire, QCM, Association, Test.
   Fin d'une seance Reviser : score d'AUTO-EVALUATION envoye au registre (piece "autoeval", 13/12/2026).
   Fichier publie en ASCII (accents en \u), voir outils/ascii_html.py. */
(function () {
  "use strict";
  /* Echelle de notation du college (choix de Mamoun 01/12) : part de bonnes reponses -> couleur */
  var ECH = [[.9, "#1e7b3a", "#fff", "Vert +", "tr\u00e8s bonne ma\u00eetrise"], [.65, "#7cb342", "#16210a", "Vert", "ma\u00eetrise satisfaisante"], [.5, "#f5c518", "#2b2300", "Jaune", "ma\u00eetrise en cours d\u2019acquisition"], [.35, "#e8590c", "#fff", "Orange", "ma\u00eetrise fragile"], [0, "#c92a2a", "#fff", "Rouge", "ma\u00eetrise insuffisante"]];
  function echelle(r) { for (var i = 0; i < ECH.length; i++) if (r + 1e-9 >= ECH[i][0]) return ECH[i]; return ECH[ECH.length - 1]; }
  function sur20(r) { return String(Math.round(r * 200) / 10).replace(".", ","); }
  var app = document.getElementById("app");
  if (!app) return;
  var DECK = null, ST = null, KEY = "", VIEW = null;
  var DAY = 86400000;
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DAY); }
  function dayLabel(n) {
    var t = today();
    if (n <= t) return "aujourd\u2019hui";
    if (n === t + 1) return "demain";
    var d = new Date(n * DAY + new Date().getTimezoneOffset() * 60000 + 12 * 3600000);
    return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  }
  function ivlLabel(n) { if (n <= 0) return "tout de suite"; if (n < 31) return n + " j"; return Math.round(n / 30) + " mois"; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pick(a, n) { return shuffle(a).slice(0, n); }

  /* ---------- DOM ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
  var STOP = null;
  function clear() { if (STOP) { STOP(); STOP = null; } app.innerHTML = ""; VIEW = null; window.speechSynthesis && speechSynthesis.cancel(); }
  var ICON = {
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    review: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="14" height="14" rx="3"/><path d="M7 3h11a3 3 0 0 1 3 3v11"/><path d="M7 12l2.5 2.5L14 10"/></svg>',
    learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v6"/></svg>',
    write: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/></svg>',
    qcm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M11 6h10M11 18h10"/><circle cx="6" cy="12" r="2.5" fill="currentColor"/><path d="M11 12h10"/></svg>',
    match: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/><path d="M10 6.5h4a3 3 0 0 1 3 3V14"/></svg>',
    test: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6l1 2h3v16H5V5h3z"/><path d="M9 12l2 2 4-4M9 17h6"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>',
    fire: '<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 0 2 1 3 2 3-1-3 0-6 .5-9z" fill="#ff7a1a"/><path d="M12 13c.6 2 2.5 2.5 2.5 4.5a2.5 2.5 0 0 1-5 0c0-1.2.6-2 1.4-2.6 0 1 .5 1.4 1.1 1.4-.4-1.3-.3-2.3 0-3.3z" fill="#ffd43b"/></svg>'
  };
  function ico(n, cls) { return h("span", { class: "fx-ico " + (cls || ""), html: ICON[n], "aria-hidden": "true" }); }

  /* ---------- Etat ---------- */
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { s = null; }
    if (!s || typeof s !== "object") s = {};
    s.cards = s.cards || {}; s.days = s.days || []; s.best = s.best || {}; s.hist = s.hist || [];
    s.opts = s.opts || {}; if (!s.opts.dir) s.opts.dir = "rv"; if (s.opts.shuffle == null) s.opts.shuffle = true;
    if (!s.opts.filter) s.opts.filter = "all"; if (!s.opts.size) s.opts.size = 1;
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { } }
  function cs(card) { return ST.cards[card.id] || (ST.cards[card.id] = { reps: 0, ivl: 0, ease: 2.5, due: 0, lapses: 0, miss: 0, star: false }); }
  function studied() { var t = today(); if (ST.days.indexOf(t) < 0) { ST.days.push(t); if (ST.days.length > 400) ST.days.shift(); } }
  function streak() {
    var set = {}; ST.days.forEach(function (d) { set[d] = 1; });
    var t = today(), n = 0, d = set[t] ? t : t - 1;
    while (set[d]) { n++; d--; }
    return n;
  }
  function status(card) { var c = cs(card); if (!c.reps) return "new"; if (c.ivl >= 7) return "known"; return "learning"; }
  function isHard(card) { var c = cs(card); return c.lapses > 0 || c.miss > 0 || (c.reps > 0 && c.ease < 2.3); }
  function isDue(card) { var c = cs(card); return c.reps > 0 && c.due <= today(); }

  /* SM-2 simplifie : 1 A revoir, 2 Difficile, 3 Bien, 4 Facile */
  function preview(card, g) {
    var c = cs(card), ivl = c.ivl || 0, ease = c.ease || 2.5;
    if (g === 1) return { ivl: 0, ease: Math.max(1.3, ease - 0.2) };
    if (ivl === 0) return { ivl: g === 2 ? 1 : g === 3 ? 2 : 4, ease: g === 2 ? Math.max(1.3, ease - 0.15) : g === 4 ? ease + 0.15 : ease };
    var hard = Math.max(ivl + 1, Math.round(ivl * 1.2));
    var good = Math.max(hard + 1, Math.round(ivl * ease));
    var easy = Math.max(good + 1, Math.round(ivl * ease * 1.3));
    var n = g === 2 ? hard : g === 3 ? good : easy;
    return { ivl: Math.min(180, n), ease: g === 2 ? Math.max(1.3, ease - 0.15) : g === 4 ? ease + 0.15 : ease };
  }
  function grade(card, g) {
    var c = cs(card), p = preview(card, g);
    if (g === 1 && c.reps > 0 && c.ivl > 0) c.lapses++;
    c.ivl = p.ivl; c.ease = Math.round(p.ease * 100) / 100; c.reps++; c.last = g;
    c.due = today() + p.ivl; c.u = Date.now(); studied(); save(); dirty();
    if (window.CoachUsage) window.CoachUsage.add(g); /* journal d'usage (usage.js) */
  }
  function miss(card, wrong) { var c = cs(card); if (wrong) c.miss = (c.miss || 0) + 1; else if (c.miss > 0 && Math.random() < 0.5) c.miss--; c.u = Date.now(); studied(); save(); dirty(); }

  /* ---------- Cartes : sens, questions, reponses ---------- */
  function canRev(card) { return !!card.terme; }
  function dirFor(card) {
    var d = ST.opts.dir;
    if (d === "mix") d = canRev(card) && Math.random() < 0.5 ? "vr" : "rv";
    if (d === "vr" && !canRev(card)) d = "rv";
    return d;
  }
  function qText(card, d) { return d === "vr" ? card.v : card.r; }
  function qLabel(d) { return d === "vr" ? "Quel est le mot ?" : "Question"; }
  function aText(card, d) { return d === "vr" ? card.terme : card.v; }
  function shortA(card, d) { return d === "vr" ? card.terme : (card.court || card.v); }
  function typed(card, d) {
    if (d === "vr") return [card.terme].concat(card.alt_terme || []);
    if (card.court) return [card.court].concat(card.alt || []);
    if (card.v.length <= 32) return [card.v].concat(card.alt || []);
    return null;
  }
  function filtered() {
    var f = ST.opts.filter, all = DECK.cartes;
    if (f === "star") return all.filter(function (c) { return cs(c).star; });
    if (f === "hard") return all.filter(isHard);
    if (f.indexOf("tag:") === 0) { var t = f.slice(4); return all.filter(function (c) { return (c.tags || []).indexOf(t) >= 0; }); }
    return all.slice();
  }
  function ordered(list) { return ST.opts.shuffle ? shuffle(list) : list.slice(); }

  /* Comparaison tolerante (accents, majuscules, ponctuation, articles, petites fautes) */
  var SUP = { "\u00b2": "^2", "\u00b3": "^3", "\u2074": "^4", "\u2075": "^5", "\u2076": "^6" };
  function norm(s) {
    s = String(s || "").toLowerCase().replace(/[\u00b2\u00b3\u2074\u2075\u2076]/g, function (m) { return SUP[m]; });
    s = s.normalize ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : s;
    s = s.replace(/\u0153/g, "oe").replace(/\u00e6/g, "ae").replace(/[\u00d7*]/g, "x").replace(/[\u2212\u2013]/g, "-");
    s = s.replace(/(\d)\.(\d)/g, "$1,$2").replace(/[\u2019'`]/g, " ");
    s = s.replace(/[^a-z0-9,^\/+\-x]+/g, " ").trim();
    s = s.replace(/^(le|la|les|l|un|une|des|du|de|d)\s+/, "");
    return s.replace(/\s+/g, "");
  }
  function lev(a, b) {
    if (a === b) return 0; var m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    var p = [], q, i, j; for (j = 0; j <= n; j++) p[j] = j;
    for (i = 1; i <= m; i++) { q = [i]; for (j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
    return p[n];
  }
  /* -> "ok" | "typo" | "no" */
  function check(input, answers) {
    var x = norm(input); if (!x) return "no";
    var best = "no";
    answers.forEach(function (a) {
      var y = norm(a); if (!y) return;
      if (x === y) { best = "ok"; return; }
      if (/\d/.test(y)) return;
      var tol = y.length < 4 ? 0 : Math.max(1, Math.floor(y.length / 5));
      if (lev(x, y) <= tol && best !== "ok") best = "typo";
    });
    return best;
  }

  /* ---------- Audio ---------- */
  function speak(txt) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(String(txt).replace(/\//g, " sur ").replace(/\u2192/g, ", puis "));
    u.lang = DECK.lang || "fr-FR"; u.rate = 0.92; speechSynthesis.speak(u);
  }

  /* ---------- Elements communs ---------- */
  function topbar(title, right) {
    return h("div", { class: "fx-top" },
      h("button", { class: "fx-iconbtn", type: "button", "aria-label": "Retour au menu des cartes", onclick: home }, ico("back")),
      h("div", { class: "fx-title" }, title), right || h("span"));
  }
  function progress(done, total, label) {
    return h("div", { class: "fx-prog" },
      h("div", { class: "fx-bar" }, h("span", { style: "width:" + (total ? Math.round(100 * done / total) : 0) + "%" })),
      h("span", { class: "fx-count" }, label || (done + " / " + total)));
  }
  function starBtn(card, onchange) {
    var b = h("button", { class: "fx-star" + (cs(card).star ? " on" : ""), type: "button", "aria-label": "Marquer d\u2019une \u00e9toile", "aria-pressed": cs(card).star ? "true" : "false", html: ICON.star });
    b.addEventListener("click", function (e) {
      e.stopPropagation(); var c = cs(card); c.star = !c.star; c.u = Date.now(); save(); dirty();
      b.classList.toggle("on", c.star); b.setAttribute("aria-pressed", c.star ? "true" : "false"); onchange && onchange();
    });
    return b;
  }
  function soundBtn(getText) {
    return h("button", { class: "fx-iconbtn sm", type: "button", "aria-label": "\u00c9couter", html: ICON.sound, onclick: function (e) { e.stopPropagation(); speak(getText()); } });
  }
  function face(label, text, svg, ex, cls) {
    return h("div", { class: "fx-face " + cls },
      h("div", { class: "fx-lab" }, label),
      svg ? h("div", { class: "fx-svg", html: svg }) : null,
      h("div", { class: "fx-txt" + (text.length > 90 ? " long" : "") }, text),
      ex ? h("div", { class: "fx-ex" }, h("b", null, "Exemple : "), ex) : null);
  }

  /* ---------- Accueil ---------- */
  function home() {
    clear();
    document.documentElement.style.setProperty("--fx-size", ST.opts.size);
    var all = DECK.cartes, t = today();
    var nNew = 0, nLearn = 0, nKnown = 0, nDue = 0, next = null;
    all.forEach(function (c) {
      var s = status(c); if (s === "new") nNew++; else if (s === "known") nKnown++; else nLearn++;
      if (isDue(c)) nDue++;
      var st = cs(c); if (st.reps > 0 && st.due > t && (next === null || st.due < next)) next = st.due;
    });
    var toDo = nDue + nNew;
    var stars = all.filter(function (c) { return cs(c).star; }).length, hard = all.filter(isHard).length;

    var tiles = h("div", { class: "fx-stats" },
      stat(nDue, "\u00e0 r\u00e9viser", "due"), stat(nNew, "nouvelles", "new"), stat(nLearn, "en cours", "learn"), stat(nKnown, "sues", "known"));
    function stat(n, l, c) { return h("div", { class: "fx-stat " + c }, h("b", null, n), h("span", null, l)); }

    var bar = h("div", { class: "fx-mix", role: "img", "aria-label": nKnown + " sues, " + nLearn + " en cours, " + nNew + " nouvelles" },
      h("span", { class: "known", style: "flex:" + nKnown }), h("span", { class: "learn", style: "flex:" + nLearn }), h("span", { class: "new", style: "flex:" + nNew }));

    var st = streak();
    var meta = h("div", { class: "fx-meta" },
      h("div", { class: "fx-streak" }, ico("fire", "fire"), h("div", null, h("b", null, st + (st > 1 ? " jours" : " jour")), h("span", null, "de r\u00e9vision d\u2019affil\u00e9e"))),
      h("div", { class: "fx-next" }, h("b", null, toDo ? "Maintenant" : next !== null ? dayLabel(next) : "\u2014"), h("span", null, "prochaine r\u00e9vision")));

    var main = h("button", { class: "fx-main", type: "button", onclick: function () { review(false); } },
      ico("review"), h("div", null, h("b", null, toDo ? "R\u00e9viser " + toDo + " carte" + (toDo > 1 ? "s" : "") : "R\u00e9vision du jour termin\u00e9e"),
        h("span", null, toDo ? "R\u00e9p\u00e9tition espac\u00e9e : chaque carte revient au bon moment" : "Tu peux r\u00e9viser en avance ou jouer avec un autre mode")));

    function mode(icon, name, desc, fn, color) {
      return h("button", { class: "fx-mode", type: "button", style: "--m:" + color, onclick: fn }, ico(icon), h("b", null, name), h("span", null, desc));
    }
    var modes = h("div", { class: "fx-modes" },
      mode("learn", "Apprendre", "QCM puis \u00e9crire, jusqu\u2019\u00e0 tout ma\u00eetriser", learn, "#7048e8"),
      mode("write", "\u00c9crire", "Taper la r\u00e9ponse (accents tol\u00e9r\u00e9s)", writeMode, "#1c7ed6"),
      mode("qcm", "QCM", "Choisir parmi 4 r\u00e9ponses", qcmMode, "#0ca678"),
      mode("match", "Association", "Relier les paires, contre la montre", matchMode, "#f08c00"),
      mode("test", "Test", (DECK.test_total || 10) + " questions not\u00e9es, bilan au parent", testMode, "#e64980"),
      mode("list", "Toutes les cartes", "Parcourir, chercher, mettre des \u00e9toiles", browse, "#495057"));

    /* Options */
    function seg(name, value, opts, onpick) {
      return h("div", { class: "fx-seg", role: "radiogroup", "aria-label": name }, opts.map(function (o) {
        return h("button", { type: "button", role: "radio", "aria-checked": o[0] === value ? "true" : "false", class: o[0] === value ? "on" : "", onclick: function () { onpick(o[0]); } }, o[1]);
      }));
    }
    var nRev = all.filter(canRev).length;
    var filters = [["all", "Toutes (" + all.length + ")"], ["star", "\u2605 \u00c9toil\u00e9es (" + stars + ")"], ["hard", "Difficiles (" + hard + ")"]];
    Object.keys(DECK.tags || {}).forEach(function (k) {
      var n = all.filter(function (c) { return (c.tags || []).indexOf(k) >= 0; }).length;
      if (n) filters.push(["tag:" + k, DECK.tags[k] + " (" + n + ")"]);
    });
    var opts = h("details", { class: "fx-opts", open: ST.opts.open ? true : null, ontoggle: function (e) { ST.opts.open = e.target.open; save(); } },
      h("summary", null, "R\u00e9glages : sens, m\u00e9lange, filtre, taille"),
      h("div", { class: "fx-optrow" }, h("label", null, "Sens des cartes"),
        seg("Sens", ST.opts.dir, [["rv", "Question \u2192 r\u00e9ponse"], ["vr", "R\u00e9ponse \u2192 mot"], ["mix", "M\u00e9lang\u00e9"]], function (v) { ST.opts.dir = v; save(); home(); }),
        h("small", null, nRev + " carte" + (nRev > 1 ? "s" : "") + " sur " + all.length + " peuvent s\u2019inverser (les autres restent dans le sens normal).")),
      h("div", { class: "fx-optrow" }, h("label", null, "Ordre"),
        seg("Ordre", ST.opts.shuffle ? "1" : "0", [["1", "M\u00e9lang\u00e9"], ["0", "Dans l\u2019ordre"]], function (v) { ST.opts.shuffle = v === "1"; save(); home(); })),
      h("div", { class: "fx-optrow" }, h("label", null, "Cartes \u00e0 travailler"),
        h("div", { class: "fx-chips" }, filters.map(function (f) {
          return h("button", { type: "button", class: ST.opts.filter === f[0] ? "on" : "", "aria-pressed": ST.opts.filter === f[0] ? "true" : "false", onclick: function () { ST.opts.filter = f[0]; save(); home(); } }, f[1]);
        })),
        h("small", null, "Le filtre s\u2019applique \u00e0 tous les modes sauf le Test.")),
      h("div", { class: "fx-optrow" }, h("label", null, "Taille du texte"),
        seg("Taille", String(ST.opts.size), [["0.9", "A"], ["1", "A+"], ["1.15", "A++"]], function (v) { ST.opts.size = Number(v); save(); home(); })));

    /* Prevision 7 jours */
    var fc = []; for (var i = 0; i < 7; i++) fc.push(0);
    all.forEach(function (c) { var s = cs(c); if (s.reps > 0) { var k = Math.max(0, s.due - t); if (k < 7) fc[k]++; } });
    var mx = Math.max.apply(null, fc.concat([1]));
    var jours = ["Auj.", "Dem."]; for (i = 2; i < 7; i++) jours.push(new Date(Date.now() + i * DAY).toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", ""));
    var forecast = h("div", { class: "fx-fore" }, h("div", { class: "fx-h3" }, "Cartes \u00e0 revoir sur 7 jours"),
      h("div", { class: "fx-cols" }, fc.map(function (n, k) {
        return h("div", { class: "fx-col" }, h("span", { class: "n" }, n || ""), h("i", { style: "height:" + Math.round(4 + 56 * n / mx) + "px" }), h("small", null, jours[k]));
      })));

    var hist = ST.hist.slice(-3).reverse();
    var histEl = hist.length ? h("div", { class: "fx-hist" }, h("div", { class: "fx-h3" }, "Derniers tests"),
      hist.map(function (x) { return h("div", null, h("span", null, new Date(x.t).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })), h("b", null, x.s + " / " + x.n)); })) : null;

    var file = h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: importFile });
    var tools = h("div", { class: "fx-tools" },
      h("button", { type: "button", onclick: exportFile }, "Exporter ma progression"),
      h("button", { type: "button", onclick: function () { file.click(); } }, "Importer"),
      h("button", { type: "button", onclick: function () { if (confirm("Effacer toute la progression de ces cartes sur cet appareil ?")) { localStorage.removeItem(KEY); ST = load(); home(); } } }, "Tout remettre \u00e0 z\u00e9ro"), file);

    add(app, [tiles, bar, meta, main, modes, opts, syncPanel(), h("div", { class: "fx-two" }, forecast, histEl), tools,
      h("p", { class: "fx-note" }, "Ta progression est enregistr\u00e9e sur cet appareil, puis envoy\u00e9e sur le site apr\u00e8s chaque s\u00e9ance (relev\u00e9e chaque soir). Clavier : Espace pour retourner, 1 2 3 4 pour noter, E pour l\u2019\u00e9toile, L pour \u00e9couter.")]);
  }

  /* ---------- Synchronisation entre appareils ----------
     Montant : un mail "[COACH] sync <paquet>" (Web3Forms) ; la releve de nuit fusionne et publie
       coach/progression/<paquet>.json (identifiants de cartes, intervalles, dates : ni prenom ni note).
     Descendant : la page lit ce JSON au chargement et garde, carte par carte, l'etat le plus recent.
     Immediat : code de transfert a copier-coller (meme contenu, encode). */
  var WEB3 = "259de897-beba-4c71-95c8-dcde527b79c1", ESSAI = /[?&]test=1\b/.test(location.search) || (function () { try { return localStorage.getItem("coach-parent") === "1"; } catch (e) { return false; } })();  /* appareil parent (04/12) = mode essai */
  function dirty() { ST.dirty = Date.now(); save(); }
  function snapshot() {
    var cartes = {};
    DECK.cartes.forEach(function (card) {
      var c = ST.cards[card.id]; if (!c || !c.u) return;
      cartes[card.id] = [c.reps | 0, c.ivl | 0, Math.round((c.ease || 2.5) * 100), c.due | 0, c.lapses | 0, c.miss | 0, c.star ? 1 : 0, c.u];
    });
    return { format: "coach-progression", v: 1, deck: DECK.id, maj: new Date().toISOString(), cartes: cartes, jours: ST.days.slice(-120) };
  }
  function valid(p) { return p && p.format === "coach-progression" && p.v === 1 && p.cartes && typeof p.cartes === "object"; }
  /* fusion : renvoie le nombre de cartes mises a jour (-1 si invalide) */
  function merge(p) {
    if (!valid(p) || p.deck !== DECK.id) return -1;
    var n = 0, ids = {}; DECK.cartes.forEach(function (c) { ids[c.id] = 1; });
    Object.keys(p.cartes).forEach(function (id) {
      var a = p.cartes[id]; if (!ids[id] || !Array.isArray(a) || a.length < 8) return;
      var loc = ST.cards[id];
      if (loc && (loc.u || 0) >= a[7]) return;
      ST.cards[id] = { reps: +a[0] || 0, ivl: +a[1] || 0, ease: (+a[2] || 250) / 100, due: +a[3] || 0, lapses: +a[4] || 0, miss: +a[5] || 0, star: !!a[6], u: +a[7] || 0, last: loc && loc.last };
      n++;
    });
    (p.jours || []).forEach(function (d) { d = d | 0; if (d > 0 && ST.days.indexOf(d) < 0) ST.days.push(d); });
    ST.days.sort(function (x, y) { return x - y; });
    save(); return n;
  }
  function code() { var j = JSON.stringify(snapshot()); return "FC2." + btoa(unescape(encodeURIComponent(j))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function decode(s) {
    s = String(s || "").replace(/\s+/g, ""); var m = s.match(/FC2\.([A-Za-z0-9_-]+)/); if (!m) return null;
    var b = m[1].replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "=";
    try { return JSON.parse(decodeURIComponent(escape(atob(b)))); } catch (e) { return null; }
  }
  function pushSync(force, cb) {
    if (!ST.dirty || (!force && ST.synced && ST.synced >= ST.dirty)) { cb && cb("rien"); return; }
    if (!force && ST.synced && Date.now() - ST.synced < 2 * 3600000) { cb && cb("plus tard"); return; }
    var snap = snapshot(); if (!Object.keys(snap.cartes).length) { cb && cb("rien"); return; }
    var body = ["Coach : sync1", "Paquet : " + DECK.id, "Envoye : " + new Date().toISOString(), "Etat : " + JSON.stringify(snap)].join("\n");
    var fd = new FormData();
    fd.append("access_key", WEB3); fd.append("subject", (ESSAI ? "[TEST] coach sync " : "[COACH] sync ") + DECK.id);
    fd.append("from_name", "Coach flashcards"); fd.append("message", body);
    var stamp = Date.now();
    function ok() { ST.synced = stamp; save(); cb && cb("ok"); }
    fetch("https://api.web3forms.com/submit", { method: "POST", body: fd, headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); ok(); })
      .catch(function () {
        fetch("https://api.web3forms.com/submit", { method: "POST", body: fd, mode: "no-cors" }).then(ok).catch(function () { cb && cb("erreur"); });
      });
  }
  function pullSync(cb) {
    if (ESSAI) { cb && cb(0); return; }
    var url = app.getAttribute("data-progression") || ("../../progression/" + DECK.id + ".json");
    fetch(url, { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (p) { var n = p ? merge(p) : 0; if (p && p.maj) { ST.pulled = p.maj; save(); } cb && cb(n); })
      .catch(function () { cb && cb(0); });
  }
  function syncPanel() {
    var out = h("textarea", { class: "fx-code", readonly: true, rows: 3, "aria-label": "Code de transfert" });
    var inp = h("textarea", { class: "fx-code", rows: 3, placeholder: "Colle ici le code (FC2.\u2026)", "aria-label": "Coller un code de transfert" });
    var msg = h("p", { class: "fx-muted", role: "status" });
    var when = function (t) { return new Date(t).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); };
    var last = (ST.synced ? "Derni\u00e8re sauvegarde envoy\u00e9e : " + when(ST.synced) + "." : "Aucune sauvegarde envoy\u00e9e depuis cet appareil.") +
      (ST.pulled ? " Progression du site du " + when(ST.pulled) + " r\u00e9cup\u00e9r\u00e9e." : "");
    return h("details", { class: "fx-opts fx-sync" },
      h("summary", null, "Continuer sur un autre appareil"),
      h("p", null, "Apr\u00e8s chaque s\u00e9ance, la progression part vers le site. Elle y est enregistr\u00e9e chaque soir : le lendemain, tous les appareils la retrouvent seuls. Pour continuer tout de suite, utilise le code de transfert."),
      h("p", { class: "fx-muted" }, last + (ESSAI ? " Mode essai (ou appareil parent) : rien n\u2019est envoy\u00e9 ni r\u00e9cup\u00e9r\u00e9." : "")),
      h("div", { class: "fx-row" },
        h("button", { type: "button", class: "fx-btn", onclick: function (e) {
          var b = e.currentTarget; b.disabled = true; b.textContent = "Envoi\u2026";
          pushSync(true, function (r) { b.disabled = false; b.textContent = "Sauvegarder maintenant"; msg.textContent = r === "ok" ? "Envoy\u00e9. Visible sur les autres appareils demain matin." : r === "rien" ? "Rien de nouveau \u00e0 envoyer." : "Envoi impossible (pas de connexion ?). R\u00e9essaie plus tard."; });
        } }, "Sauvegarder maintenant")),
      h("div", { class: "fx-h3" }, "1. Sur cet appareil : copier le code"),
      h("div", { class: "fx-row" }, h("button", { type: "button", class: "fx-btn", onclick: function () {
        out.value = code(); out.select();
        var done = function () { msg.textContent = "Code copi\u00e9. Envoie-le par WhatsApp ou par mail \u00e0 l\u2019autre appareil."; };
        if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(done, function () { msg.textContent = "S\u00e9lectionne le code et copie-le."; });
        else { try { document.execCommand("copy"); done(); } catch (e) { } }
      } }, "Copier mon code")), out,
      h("div", { class: "fx-h3" }, "2. Sur l\u2019autre appareil : coller le code"), inp,
      h("div", { class: "fx-row" }, h("button", { type: "button", class: "fx-btn main", onclick: function () {
        var p = decode(inp.value);
        if (!p) { msg.textContent = "Ce code n\u2019est pas valide."; return; }
        if (p.deck !== DECK.id) { msg.textContent = "Ce code est pour un autre paquet de cartes (" + p.deck + ")."; return; }
        var n = merge(p);
        msg.textContent = n > 0 ? n + " carte" + (n > 1 ? "s" : "") + " mise" + (n > 1 ? "s" : "") + " \u00e0 jour." : "D\u00e9j\u00e0 \u00e0 jour : rien de plus r\u00e9cent dans ce code.";
        if (n > 0) { dirty(); setTimeout(home, 1200); }
      } }, "Reprendre ma progression")), msg);
  }

  /* ---------- Export / import ---------- */
  function exportFile() {
    var blob = new Blob([JSON.stringify({ format: "coach-flashcards", version: 2, deck: DECK.id, exporte: new Date().toISOString(), etat: ST }, null, 1)], { type: "application/json" });
    var a = h("a", { href: URL.createObjectURL(blob), download: "progression-" + DECK.id + ".json" });
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function importFile(e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var d = JSON.parse(r.result);
        if (d.format !== "coach-flashcards" || !d.etat || !d.etat.cards) throw new Error("format");
        if (d.deck !== DECK.id && !confirm("Ce fichier vient d\u2019un autre paquet de cartes (" + d.deck + "). L\u2019importer quand m\u00eame ?")) return;
        ST = d.etat; save(); ST = load(); dirty(); home(); alert("Progression import\u00e9e.");
      } catch (err) { alert("Ce fichier n\u2019est pas une progression de flashcards."); }
    };
    r.readAsText(f);
  }

  /* ---------- Mode Reviser (repetition espacee) ---------- */
  function review(ahead) {
    if (window.CoachUsage && window.CoachUsage.mode) window.CoachUsage.mode(0); /* journal d'usage : mode utilise */
    var list = filtered();
    var due = list.filter(isDue), fresh = list.filter(function (c) { return !cs(c).reps; });
    var queue = ahead ? ordered(list) : ordered(due).concat(ordered(fresh));
    if (!queue.length) return reviewEmpty(list);
    var total = queue.length, done = 0, counts = [0, 0, 0, 0, 0], first = {}; /* first : 1re auto-evaluation de chaque carte dans cette seance */
    function next() {
      if (!queue.length) return finish();
      var card = queue[0], d = dirFor(card), flipped = false;
      clear();
      var front = face(qLabel(d), qText(card, d), d === "vr" ? null : card.svg_r, null, "front");
      var back = face("R\u00e9ponse", aText(card, d), d === "vr" ? card.svg_r : card.svg_v, card.ex, "back");
      var cardEl = h("div", { class: "fx-card", tabindex: "0", role: "button", "aria-label": "Carte, touche pour retourner" }, h("div", { class: "fx-inner" }, front, back));
      var tools = h("div", { class: "fx-cardtools" }, starBtn(card), soundBtn(function () { return flipped ? aText(card, d) : qText(card, d); }));
      var hint = h("p", { class: "fx-hint" }, "Touche la carte pour voir la r\u00e9ponse");
      var btns = h("div", { class: "fx-grades", hidden: true }, [1, 2, 3, 4].map(function (g) {
        var p = preview(card, g);
        return h("button", { type: "button", class: "g" + g, onclick: function () { rate(g); } },
          h("b", null, ["", "\u00c0 revoir", "Difficile", "Bien", "Facile"][g]), h("span", null, ivlLabel(p.ivl)));
      }));
      var showBtn = h("button", { type: "button", class: "fx-btn main", onclick: flip }, "Voir la r\u00e9ponse");
      function flip() {
        if (flipped) { cardEl.classList.toggle("flip"); return; }
        flipped = true; cardEl.classList.add("flip"); btns.hidden = false; showBtn.hidden = true;
        hint.textContent = "Glisse \u00e0 gauche : \u00e0 revoir \u00b7 \u00e0 droite : bien";
      }
      function rate(g) {
        counts[g]++; if (!first.hasOwnProperty(card.id)) first[card.id] = g; grade(card, g); queue.shift();
        if (g === 1) { queue.splice(Math.min(3, queue.length), 0, card); }
        else done++;
        next();
      }
      swipe(cardEl, function () { flip(); }, function (dir) { if (!flipped) return flip(); rate(dir < 0 ? 1 : 3); });
      VIEW = { key: function (k) {
        if (k === " " || k === "Enter") { flip(); return true; }
        if (flipped && /^[1-4]$/.test(k)) { rate(Number(k)); return true; }
        if (k === "e" || k === "s") { tools.firstChild.click(); return true; }
        if (k === "l" || k === "r") { tools.lastChild.click(); return true; }
      } };
      add(app, [topbar("R\u00e9viser" + (ahead ? " en avance" : "")), progress(done, total), tools, cardEl, hint, showBtn, btns]);
      cardEl.focus({ preventScroll: true });
    }
    function finish() {
      clear(); pushSync(false);
      var ok = counts[3] + counts[4];
      add(app, [topbar("R\u00e9vision termin\u00e9e"), h("div", { class: "fx-end" },
        h("div", { class: "fx-trophy" }, "\ud83c\udf89"), h("div", { class: "fx-big" }, total + " carte" + (total > 1 ? "s" : "") + " r\u00e9vis\u00e9e" + (total > 1 ? "s" : "")),
        h("div", { class: "fx-recap" }, rec(counts[1], "\u00e0 revoir", "g1"), rec(counts[2], "difficile", "g2"), rec(counts[3], "bien", "g3"), rec(counts[4], "facile", "g4")),
        h("p", null, ok >= total ? "Bravo, les cartes reviendront dans quelques jours." : "Les cartes difficiles reviendront plus t\u00f4t. C\u2019est normal, c\u2019est comme \u00e7a qu\u2019on retient."),
        h("p", { class: "fx-streakline" }, ico("fire", "fire"), " S\u00e9rie : " + streak() + " jour" + (streak() > 1 ? "s" : "")),
        autoEval(first),
        h("button", { type: "button", class: "fx-btn main", onclick: home }, "Retour au menu"))]);
    }
    function rec(n, l, c) { return h("div", { class: c }, h("b", null, n), h("span", null, l)); }
    next();
  }
  /* ---------- Auto-evaluation (13/12/2026, choix de Mamoun : option A) ----------
     A la fin d'une seance \u00ab Reviser \u00bb, chaque carte compte une fois, avec la PREMIERE reponse de l'enfant :
     Bien / Facile = sue, A revoir / Difficile = a revoir. Score = cartes sues / cartes de la seance, avec l'echelle
     habituelle, TOUJOURS presente comme une auto-evaluation (ce n'est pas une note corrigee).
     Envoi automatique au registre (piece "autoeval", total libre dans le Catalogue) si la seance compte au moins AUTO_MIN cartes. */
  var AUTO_MIN = 5;
  function autoEval(first) {
    var ids = Object.keys(first), n = ids.length;
    if (!n) return null;
    var byId = {}; DECK.cartes.forEach(function (c) { byId[c.id] = c; });
    var sues = ids.filter(function (id) { return first[id] >= 3; }).length;
    var revoir = ids.filter(function (id) { return first[id] < 3 && byId[id]; }).map(function (id) { return byId[id]; });
    var box = h("div", { class: "fx-auto" });
    box.style.cssText = "margin:16px auto 6px;max-width:420px;padding:12px 14px;border:2px dashed #868e96;border-radius:14px;text-align:center";
    if (n < AUTO_MIN) {
      add(box, [h("b", null, "Auto-\u00e9valuation : " + sues + " / " + n + " carte" + (n > 1 ? "s" : "") + " sue" + (sues > 1 ? "s" : "")),
        h("p", { class: "fx-muted" }, "S\u00e9ance trop courte (moins de " + AUTO_MIN + " cartes) : ce score n\u2019est pas envoy\u00e9.")]);
      return box;
    }
    var r = sues / n, nv = echelle(r);
    add(box, [h("div", { style: "font-size:.78rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;opacity:.8" }, "Auto-\u00e9valuation"),
      h("div", { class: "fx-big", style: "color:inherit" }, sues + " / " + n + " carte" + (n > 1 ? "s" : "") + " sue" + (sues > 1 ? "s" : "")),
      h("p", null, h("span", { style: "background:" + nv[1] + ";color:" + nv[2] + ";border-radius:999px;padding:3px 12px;font-weight:700" }, nv[3]), " " + nv[4] + " \u00b7 " + sur20(r) + "/20"),
      h("p", { class: "fx-muted" }, "C\u2019est toi qui as dit si tu savais chaque carte (1re r\u00e9ponse de la s\u00e9ance). Ce n\u2019est pas une note corrig\u00e9e : le quiz et le test v\u00e9rifient vraiment.")]);
    if (typeof window.envoyerBilan === "function" && DECK.controle) {
      window.envoyerBilan({ controle: DECK.controle, piece: "autoeval", score: sues, total: n,
        a_revoir: revoir.map(function (c) { return c.terme || c.r; }),
        details: { mode: "autoeval", paquet: DECK.id, notes: counts4(first), cartes: n, paquet_total: DECK.cartes.length },
        texte: "Auto-evaluation des flashcards (declaree par l'enfant, non corrigee) : " + sues + "/" + n + " cartes sues." }, box);
    }
    return box;
  }
  function counts4(first) { var c = [0, 0, 0, 0]; Object.keys(first).forEach(function (id) { var g = first[id]; if (g >= 1 && g <= 4) c[g - 1]++; }); return c; }

  function reviewEmpty(list) {
    clear();
    var next = null; list.forEach(function (c) { var s = cs(c); if (s.reps && (next === null || s.due < next)) next = s.due; });
    add(app, [topbar("R\u00e9viser"), h("div", { class: "fx-end" },
      h("div", { class: "fx-trophy" }, "\u2705"), h("div", { class: "fx-big" }, list.length ? "Rien \u00e0 r\u00e9viser pour l\u2019instant" : "Aucune carte dans ce filtre"),
      list.length ? h("p", null, "Prochaine r\u00e9vision : " + (next !== null ? dayLabel(next) : "\u2014") + ". R\u00e9viser trop t\u00f4t aide moins, mais c\u2019est possible.") : h("p", null, "Change le filtre dans les r\u00e9glages."),
      list.length ? h("button", { type: "button", class: "fx-btn main", onclick: function () { review(true); } }, "R\u00e9viser en avance (" + list.length + ")") : null,
      h("button", { type: "button", class: "fx-btn", onclick: home }, "Retour au menu"))]);
  }
  function swipe(el, onTap, onSwipe) {
    var x0 = null, y0 = 0, dx = 0, moved = false;
    el.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; x0 = e.clientX; y0 = e.clientY; dx = 0; moved = false; });
    el.addEventListener("pointermove", function (e) {
      if (x0 === null) return; dx = e.clientX - x0; var dy = e.clientY - y0;
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { moved = true; el.style.transform = "translateX(" + dx + "px) rotate(" + dx / 25 + "deg)"; el.dataset.sw = dx < -50 ? "l" : dx > 50 ? "r" : ""; }
    });
    function end() {
      if (x0 === null) return; x0 = null; el.style.transform = ""; el.dataset.sw = "";
      if (moved && Math.abs(dx) > 70) onSwipe(dx < 0 ? -1 : 1); else if (!moved) onTap();
    }
    el.addEventListener("pointerup", end); el.addEventListener("pointercancel", function () { x0 = null; el.style.transform = ""; el.dataset.sw = ""; });
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target === el) { e.preventDefault(); onTap(); } });
  }

  /* ---------- Questions (QCM / ecrire / vrai-faux) ---------- */
  function yesNo(card, d) { return /^(oui|non)$/.test(norm(shortA(card, d))); }
  function choices(card, d, n) {
    var right = shortA(card, d), pool = [];
    if (yesNo(card, d)) return ["Oui", "Non"];
    DECK.cartes.forEach(function (c) {
      if (c === card) return; if (d === "vr" && !c.terme) return;
      var a = shortA(c, d); if (a && !yesNo(c, d) && norm(a) !== norm(right) && pool.indexOf(a) < 0) pool.push(a);
    });
    var same = pool.filter(function (a) { return Math.abs(a.length - right.length) < 40; });
    var picked = pick(same.length >= n - 1 ? same : pool, n - 1);
    return shuffle(picked.concat([right]));
  }
  /* Affiche une question QCM ; cb(juste) */
  function askQcm(box, card, d, cb) {
    var right = shortA(card, d), opts = choices(card, d, 4), locked = false;
    var grid = h("div", { class: "fx-choices" }, opts.map(function (o, i) {
      return h("button", { type: "button", "data-ok": norm(o) === norm(right) ? "1" : "", onclick: function (e) { answer(e.currentTarget); } }, h("i", null, String(i + 1)), h("span", null, o));
    }));
    function answer(btn) {
      if (locked) return; locked = true;
      var ok = btn.dataset.ok === "1";
      Array.prototype.forEach.call(grid.children, function (b) { if (b.dataset.ok === "1") b.classList.add("right"); });
      if (!ok) btn.classList.add("wrong");
      feedback(box, ok, ok ? null : right, card, function () { cb(ok); });
    }
    add(box, [qBlock(card, d), grid]);
    return { key: function (k) { if (/^[1-4]$/.test(k) && grid.children[Number(k) - 1]) { answer(grid.children[Number(k) - 1]); return true; } } };
  }
  function askWrite(box, card, d, cb) {
    var answers = typed(card, d), locked = false;
    var inp = h("input", { class: "fx-input", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", "aria-label": "Ta r\u00e9ponse", placeholder: "\u00c9cris ta r\u00e9ponse\u2026" });
    var form = h("form", { class: "fx-write", onsubmit: function (e) { e.preventDefault(); submit(); } }, inp,
      h("button", { class: "fx-btn main", type: "submit" }, answers ? "Valider" : "Comparer"),
      h("button", { class: "fx-link", type: "button", onclick: function () { inp.value = ""; submit(true); } }, "Je ne sais pas"));
    function submit(giveUp) {
      if (locked) return; locked = true; inp.disabled = true;
      if (!answers) { /* reponse longue : on compare soi-meme */
        var sa = h("div", { class: "fx-self" }, h("div", { class: "fx-solution" }, h("small", null, "R\u00e9ponse attendue"), aText(card, d)),
          card.ex ? h("div", { class: "fx-ex2" }, "Exemple : " + card.ex) : null,
          giveUp ? h("button", { type: "button", class: "fx-btn main", onclick: function () { cb(false); } }, "Suivant") :
            h("div", { class: "fx-row" }, h("button", { type: "button", class: "fx-btn bad", onclick: function () { cb(false); } }, "J\u2019avais faux"), h("button", { type: "button", class: "fx-btn good", onclick: function () { cb(true); } }, "J\u2019avais juste")));
        add(box, sa); return;
      }
      var r = giveUp ? "no" : check(inp.value, answers);
      var fb = feedback(box, r !== "no", r === "no" ? answers[0] : null, card, function () { cb(r !== "no" || override); }, r === "typo" ? answers[0] : null);
      var override = false;
      if (r === "no" && !giveUp && inp.value.trim()) {
        fb.insertBefore(h("button", { type: "button", class: "fx-link", onclick: function (e) { override = true; e.currentTarget.textContent = "Compt\u00e9 juste \u2713"; e.currentTarget.disabled = true; } }, "J\u2019avais juste (autre formulation)"), fb.lastChild);
      }
    }
    add(box, [qBlock(card, d), form]);
    setTimeout(function () { inp.focus(); }, 50);
    return { key: function () { } };
  }
  function qBlock(card, d) {
    var q = qText(card, d);
    return h("div", { class: "fx-q" }, h("div", { class: "fx-qtop" }, h("span", { class: "fx-lab" }, qLabel(d)), h("span", { class: "fx-qtools" }, starBtn(card), soundBtn(function () { return q; }))),
      d !== "vr" && card.svg_r ? h("div", { class: "fx-svg", html: card.svg_r }) : null, h("div", { class: "fx-qtxt" }, q));
  }
  function feedback(box, ok, right, card, onNext, typo) {
    var nextBtn = h("button", { type: "button", class: "fx-btn main", onclick: go }, "Suivant");
    var fb = h("div", { class: "fx-fb " + (ok ? "ok" : "ko"), role: "status" },
      h("b", null, ok ? (typo ? "Juste ! Attention \u00e0 l\u2019orthographe :" : ["Juste !", "Bravo !", "Exact !", "Bien jou\u00e9 !"][Math.floor(Math.random() * 4)]) : "Pas tout \u00e0 fait."),
      typo ? h("div", { class: "fx-solution" }, typo) : null,
      right ? h("div", { class: "fx-solution" }, h("small", null, "La bonne r\u00e9ponse"), right) : null,
      !ok && card.ex ? h("div", { class: "fx-ex2" }, "Exemple : " + card.ex) : null,
      nextBtn);
    var done = false;
    function go() { if (done) return; done = true; onNext(); }
    add(box, fb);
    if (ok && !typo) setTimeout(go, 900); else nextBtn.focus();
    VIEW = { key: function (k) { if (k === "Enter" || k === " ") { go(); return true; } } };
    return fb;
  }

  /* ---------- Modes simples : QCM / Ecrire ---------- */
  function drill(kind) {
    if (window.CoachUsage && window.CoachUsage.mode) window.CoachUsage.mode(kind === "write" ? 2 : 3); /* journal d'usage : mode utilise */
    var list = ordered(filtered());
    if (!list.length) return reviewEmpty([]);
    var i = 0, score = 0, wrong = [];
    function next() {
      if (i >= list.length) return end();
      clear();
      var card = list[i], d = dirFor(card), box = h("div", { class: "fx-box" });
      add(app, [topbar(kind === "qcm" ? "QCM" : "\u00c9crire la r\u00e9ponse", h("span", { class: "fx-score" }, score + " \u2713")), progress(i, list.length), box]);
      VIEW = (kind === "qcm" ? askQcm : askWrite)(box, card, d, function (ok) { miss(card, !ok); if (ok) score++; else wrong.push(card); i++; next(); });
    }
    function end() {
      clear(); pushSync(false);
      add(app, [topbar("Termin\u00e9"), h("div", { class: "fx-end" },
        h("div", { class: "fx-trophy" }, score === list.length ? "\ud83c\udfc6" : "\ud83d\udcaa"), h("div", { class: "fx-big" }, score + " / " + list.length),
        wrong.length ? h("div", { class: "fx-wrong" }, h("div", { class: "fx-h3" }, "\u00c0 revoir"), wrong.map(function (c) { return h("div", null, h("b", null, c.r), h("span", null, c.court || c.v)); })) : h("p", null, "Sans faute !"),
        wrong.length ? h("button", { type: "button", class: "fx-btn main", onclick: function () { list = shuffle(wrong); i = 0; score = 0; wrong = []; next(); } }, "Recommencer avec les erreurs") : null,
        h("button", { type: "button", class: "fx-btn", onclick: home }, "Retour au menu"))]);
    }
    next();
  }
  function qcmMode() { drill("qcm"); }
  function writeMode() { drill("write"); }

  /* ---------- Apprendre : chaque carte reussie 2 fois (QCM puis ecrire) ---------- */
  function learn() {
    if (window.CoachUsage && window.CoachUsage.mode) window.CoachUsage.mode(1); /* journal d'usage : mode utilise */
    var list = ordered(filtered());
    if (!list.length) return reviewEmpty([]);
    var stage = {}, queue = [], pending = list.slice(), mastered = 0, ROUND = 7, inRound = 0, roundOk = 0;
    list.forEach(function (c) { stage[c.id] = 0; });
    function fill() { while (queue.length < ROUND && pending.length) queue.push(pending.shift()); inRound = queue.length; roundOk = 0; }
    fill();
    function next() {
      if (!queue.length) { if (!pending.length) return end(); return roundEnd(); }
      clear();
      var card = queue.shift(), s = stage[card.id], d = dirFor(card);
      var useWrite = s >= 1 && typed(card, d);
      var box = h("div", { class: "fx-box" });
      add(app, [topbar("Apprendre"), progress(mastered, list.length, mastered + " / " + list.length + " ma\u00eetris\u00e9es"),
        h("div", { class: "fx-stage" }, s === 0 ? "\u00c9tape 1 : reconna\u00eetre" : "\u00c9tape 2 : retrouver seul"), box]);
      VIEW = (useWrite ? askWrite : askQcm)(box, card, s >= 1 && !useWrite && canRev(card) ? (d === "vr" ? "rv" : "vr") : d, function (ok) {
        miss(card, !ok);
        if (ok) { stage[card.id]++; if (stage[card.id] >= 2) { mastered++; roundOk++; } else queue.push(card); }
        else { stage[card.id] = 0; queue.splice(Math.min(2, queue.length), 0, card); }
        next();
      });
    }
    function roundEnd() {
      clear();
      add(app, [topbar("Apprendre"), progress(mastered, list.length, mastered + " / " + list.length + " ma\u00eetris\u00e9es"), h("div", { class: "fx-end" },
        h("div", { class: "fx-trophy" }, "\u2b50"), h("div", { class: "fx-big" }, "Manche termin\u00e9e"),
        h("p", null, mastered + " carte" + (mastered > 1 ? "s" : "") + " ma\u00eetris\u00e9e" + (mastered > 1 ? "s" : "") + " sur " + list.length + ". Encore " + pending.length + "."),
        h("button", { type: "button", class: "fx-btn main", onclick: function () { fill(); next(); } }, "Manche suivante"),
        h("button", { type: "button", class: "fx-btn", onclick: home }, "Pause, retour au menu"))]);
      VIEW = { key: function (k) { if (k === "Enter") { fill(); next(); return true; } } };
    }
    function end() {
      clear(); studied(); save(); pushSync(false);
      add(app, [topbar("Apprendre"), h("div", { class: "fx-end" }, h("div", { class: "fx-trophy" }, "\ud83c\udf93"),
        h("div", { class: "fx-big" }, "Toutes les cartes sont ma\u00eetris\u00e9es"),
        h("p", null, "Pour ne pas oublier, reviens demain dans \u00ab R\u00e9viser \u00bb : les cartes reviendront au bon moment."),
        h("button", { type: "button", class: "fx-btn main", onclick: home }, "Retour au menu"))]);
    }
    next();
  }

  /* ---------- Association ---------- */
  function matchMode() {
    if (window.CoachUsage && window.CoachUsage.mode) window.CoachUsage.mode(4); /* journal d'usage : mode utilise */
    var okm = function (c) { return !yesNo(c, "rv") && (c.terme || (c.court || c.v).length <= 70); };
    var pool = filtered().filter(okm); if (pool.length < 4) pool = DECK.cartes.filter(okm);
    var set = pick(pool, Math.min(6, pool.length)), t0 = Date.now(), penalty = 0, left = set.length, sel = null, timer;
    clear();
    var tiles = [];
    set.forEach(function (c) {
      tiles.push({ id: c.id, txt: c.terme || c.r, side: "q" });
      tiles.push({ id: c.id, txt: c.court || c.v, side: "a" });
    });
    tiles = shuffle(tiles);
    var clock = h("span", { class: "fx-score" }, "0,0 s");
    var grid = h("div", { class: "fx-match" }, tiles.map(function (t) {
      return h("button", { type: "button", class: "side-" + t.side + (t.txt.length > 60 ? " small" : ""), onclick: function (e) { tap(e.currentTarget, t); } }, t.txt);
    }));
    function tap(btn, t) {
      if (btn.classList.contains("gone")) return;
      if (!sel) { sel = { btn: btn, t: t }; btn.classList.add("sel"); return; }
      if (sel.btn === btn) { btn.classList.remove("sel"); sel = null; return; }
      if (sel.t.id === t.id && sel.t.side !== t.side) {
        var a = sel.btn; a.classList.add("good"); btn.classList.add("good");
        setTimeout(function () { a.classList.add("gone"); btn.classList.add("gone"); }, 250);
        left--; sel = null; if (!left) setTimeout(end, 400);
      } else {
        penalty += 1000; var b = sel.btn; b.classList.add("bad"); btn.classList.add("bad");
        var c = DECK.cartes.filter(function (x) { return x.id === t.id; })[0]; if (c) miss(c, true);
        setTimeout(function () { b.classList.remove("bad", "sel"); btn.classList.remove("bad"); }, 450); sel = null;
      }
    }
    function fmt(ms) { return (ms / 1000).toFixed(1).replace(".", ",") + " s"; }
    timer = setInterval(function () { clock.textContent = fmt(Date.now() - t0 + penalty); }, 100);
    function end() {
      clearInterval(timer); studied();
      var ms = Date.now() - t0 + penalty, k = "match" + set.length, rec = !ST.best[k] || ms < ST.best[k];
      if (rec) ST.best[k] = ms; save(); pushSync(false);
      clear();
      add(app, [topbar("Association"), h("div", { class: "fx-end" }, h("div", { class: "fx-trophy" }, rec ? "\ud83e\udd47" : "\u23f1\ufe0f"),
        h("div", { class: "fx-big" }, fmt(ms)), h("p", null, rec ? "Nouveau record !" : "Record : " + fmt(ST.best[k])),
        penalty ? h("p", { class: "fx-muted" }, "Dont " + penalty / 1000 + " s de p\u00e9nalit\u00e9 (erreurs).") : null,
        h("button", { type: "button", class: "fx-btn main", onclick: matchMode }, "Rejouer"), h("button", { type: "button", class: "fx-btn", onclick: home }, "Retour au menu"))]);
    }
    add(app, [topbar("Association", clock), h("p", { class: "fx-hint" }, "Touche une question puis sa r\u00e9ponse. Une erreur = 1 seconde de p\u00e9nalit\u00e9."), grid]);
    STOP = function () { clearInterval(timer); };
  }

  /* ---------- Test note (tout le paquet, sans filtre) ---------- */
  function testMode() {
    if (window.CoachUsage && window.CoachUsage.mode) window.CoachUsage.mode(5); /* journal d'usage : mode utilise */
    clear();
    var N = Math.min(DECK.test_total || 10, DECK.cartes.length);
    var cards = pick(DECK.cartes, N), items = [];
    cards.forEach(function (c, i) {
      var d = canRev(c) && Math.random() < 0.35 ? "vr" : "rv";
      var kinds = yesNo(c, d) ? ["qcm"] : ["qcm", "vf"]; if (typed(c, d) && !yesNo(c, d)) kinds.push("write", "write");
      var k = kinds[i % kinds.length === 0 ? 0 : Math.floor(Math.random() * kinds.length)];
      items.push({ c: c, d: d, k: k });
    });
    var form = h("form", { class: "fx-test", onsubmit: function (e) { e.preventDefault(); correct(); } });
    items.forEach(function (it, i) {
      var c = it.c, d = it.d, box = h("fieldset", { class: "fx-tq" }, h("legend", null, h("span", { class: "n" }, i + 1), it.k === "qcm" ? "Choisis la bonne r\u00e9ponse" : it.k === "vf" ? "Vrai ou faux ?" : "\u00c9cris la r\u00e9ponse"));
      if (it.k === "vf") {
        var truth = Math.random() < 0.5, shown = truth ? shortA(c, d) : choices(c, d, 2).filter(function (x) { return x !== shortA(c, d); })[0];
        if (!shown) { truth = true; shown = shortA(c, d); }
        it.truth = truth; it.shown = shown;
        add(box, [h("div", { class: "fx-qtxt sm" }, qText(c, d)), h("div", { class: "fx-vfprop" }, "\u2192 " + shown),
          h("div", { class: "fx-vf" }, radio("q" + i, "1", "Vrai"), radio("q" + i, "0", "Faux"))]);
      } else if (it.k === "qcm") {
        it.opts = choices(c, d, 4);
        add(box, [h("div", { class: "fx-qtxt sm" }, qText(c, d)), h("div", { class: "fx-tchoices" }, it.opts.map(function (o, j) { return radio("q" + i, String(j), o); }))]);
      } else {
        add(box, [h("div", { class: "fx-qtxt sm" }, qText(c, d)), h("input", { class: "fx-input", name: "q" + i, type: "text", autocomplete: "off", spellcheck: "false", "aria-label": "R\u00e9ponse " + (i + 1) })]);
      }
      it.box = box; add(form, box);
    });
    function radio(name, val, label) { return h("label", { class: "fx-radio" }, h("input", { type: "radio", name: name, value: val }), h("span", null, label)); }
    add(form, h("button", { type: "submit", class: "fx-btn main big" }, "Corriger mon test"));
    function correct() {
      var score = 0, wrong = [];
      items.forEach(function (it, i) {
        var ok = false, el = form.elements["q" + i], right = shortA(it.c, it.d);
        if (it.k === "vf") { var v = form.querySelector('input[name="q' + i + '"]:checked'); ok = !!v && (v.value === "1") === it.truth; right = it.truth ? "Vrai" : "Faux, c\u2019est : " + shortA(it.c, it.d); }
        else if (it.k === "qcm") { var w = form.querySelector('input[name="q' + i + '"]:checked'); ok = !!w && norm(it.opts[Number(w.value)]) === norm(shortA(it.c, it.d)); }
        else ok = check(el.value, typed(it.c, it.d)) !== "no";
        if (ok) score++; else wrong.push(it);
        miss(it.c, !ok);
        it.box.classList.add(ok ? "ok" : "ko");
        add(it.box, h("div", { class: "fx-tfb" }, ok ? "\u2713 Juste" : "\u2717 R\u00e9ponse : " + right));
      });
      Array.prototype.forEach.call(form.querySelectorAll("input,button"), function (x) { x.disabled = true; });
      ST.hist.push({ t: Date.now(), s: score, n: N }); if (ST.hist.length > 30) ST.hist.shift(); save(); pushSync(false);
      var nv = echelle(N ? score / N : 0);
      var res = h("div", { class: "fx-end" }, h("div", { class: "fx-big" }, score + " / " + N),
        h("p", null, h("span", { style: "background:" + nv[1] + ";color:" + nv[2] + ";border-radius:999px;padding:3px 12px;font-weight:700" }, nv[3]), " " + nv[4] + " \u00b7 " + sur20(N ? score / N : 0) + "/20"),
        h("p", null, score === N ? "Parfait !" : score >= N * 0.7 ? "Bien. Revois les erreurs ci-dessus." : "Il faut encore travailler : passe par \u00ab Apprendre \u00bb puis refais le test."));
      var send = h("button", { type: "button", class: "fx-btn main", onclick: function () {
        send.disabled = true;
        if (typeof window.envoyerBilan !== "function" || !DECK.controle) { send.textContent = "Envoi indisponible"; return; }
        window.envoyerBilan({ controle: DECK.controle, piece: "flashcards", score: score, total: N,
          a_revoir: wrong.map(function (w) { return w.c.r; }),
          details: { mode: "test", paquet: DECK.id, cartes: items.map(function (it) { return it.c.id; }), sues: DECK.cartes.filter(function (c) { return status(c) === "known"; }).length, serie: streak() },
          texte: "Test de flashcards : " + score + "/" + N + "." + (wrong.length ? " A revoir : " + wrong.map(function (w) { return w.c.terme || w.c.r; }).join(" ; ") + "." : "") }, res);
      } }, "Envoyer le bilan au parent");
      add(res, [send, h("button", { type: "button", class: "fx-btn", onclick: testMode }, "Nouveau test"), h("button", { type: "button", class: "fx-btn", onclick: home }, "Retour au menu")]);
      add(app, res); res.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    add(app, [topbar("Test : " + N + " questions"), h("p", { class: "fx-hint" }, "R\u00e9ponds \u00e0 tout, puis corrige. Le test prend toutes les cartes, sans filtre."), form]);
  }

  /* ---------- Parcourir ---------- */
  function browse() {
    if (window.CoachUsage && window.CoachUsage.mode) window.CoachUsage.mode(6); /* journal d'usage : mode utilise */
    clear();
    var q = h("input", { class: "fx-input", type: "search", placeholder: "Chercher une carte\u2026", "aria-label": "Chercher", oninput: draw });
    var listEl = h("div", { class: "fx-list" });
    var LBL = { "new": "Nouvelle", learning: "En cours", known: "Sue" };
    function draw() {
      listEl.innerHTML = ""; var s = norm(q.value);
      DECK.cartes.forEach(function (c) {
        if (s && norm(c.r + " " + c.v + " " + (c.terme || "")).indexOf(s) < 0) return;
        var st = status(c), info = cs(c);
        var row = h("details", { class: "fx-item" }, h("summary", null, h("span", { class: "fx-dot " + st, title: LBL[st] }), h("span", { class: "t" }, c.r), starBtn(c)),
          h("div", { class: "fx-itembody" }, card_svg(c), h("p", null, h("b", null, "R\u00e9ponse : "), c.v), c.ex ? h("p", { class: "fx-muted" }, "Exemple : " + c.ex) : null,
            h("p", { class: "fx-muted" }, LBL[st] + (info.reps ? " \u00b7 prochaine r\u00e9vision " + dayLabel(info.due) : "") + (isHard(c) ? " \u00b7 difficile" : "") + ((c.tags || []).length ? " \u00b7 " + c.tags.map(function (t) { return (DECK.tags || {})[t] || t; }).join(", ") : ""))));
        add(listEl, row);
      });
      if (!listEl.children.length) add(listEl, h("p", { class: "fx-muted" }, "Aucune carte ne correspond."));
    }
    function card_svg(c) { return c.svg_v || c.svg_r ? h("div", { class: "fx-svg sm", html: c.svg_v || c.svg_r }) : null; }
    add(app, [topbar("Toutes les cartes"), h("div", { class: "fx-legend" }, h("span", null, h("i", { class: "fx-dot new" }), "nouvelle"), h("span", null, h("i", { class: "fx-dot learning" }), "en cours"), h("span", null, h("i", { class: "fx-dot known" }), "sue")), q, listEl]);
    draw();
  }

  /* ---------- Clavier global ---------- */
  document.addEventListener("keydown", function (e) {
    if (!VIEW || !VIEW.key || e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if ((tag === "input" || tag === "textarea") && e.key !== "Enter") return;
    if (tag === "input" && e.key === "Enter") return;
    if (e.key === "Escape") { home(); e.preventDefault(); return; }
    if (VIEW.key(e.key.length === 1 ? e.key.toLowerCase() : e.key)) e.preventDefault();
  });

  /* ---------- Demarrage ---------- */
  function start(d) {
    DECK = d; KEY = "fc2-" + d.id; ST = load();
    if (d.couleur) document.documentElement.style.setProperty("--c", d.couleur);
    home();
    pullSync(function (n) { if (n > 0 && app.querySelector(".fx-stats")) home(); });
  }
  if (window.DECK) start(window.DECK);
  else {
    var src = app.getAttribute("data-deck");
    app.innerHTML = '<p class="fx-hint">Chargement des cartes\u2026</p>';
    fetch(src, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(start).catch(function () {
      app.innerHTML = '<p class="fx-hint">Impossible de charger les cartes. V\u00e9rifie la connexion puis recharge la page.</p>';
    });
  }
})();
