/* Journal d'usage du site coach (choix de Mamoun, 03/12/2026 : "mesurer les ouvertures").
   Chaque page de seance (infographie, flashcards, quiz, sujet) note sur l'appareil : quelle page, quand,
   combien de secondes elle a ete reellement utilisee (onglet visible ET activite dans les 5 dernieres minutes),
   et pour les flashcards le nombre de cartes jugees A revoir / Difficile / Bien / Facile et les modes lances.
   Envoi : un mail Web3Forms "[COACH] usage" au plus toutes les 2 heures par appareil, quand on quitte la page.
   Ni prenom, ni reponse, ni note : seulement le chemin de la page, des dates et des nombres.
   ?test=1 = rien n'est note ni envoye. */
(function () {
  "use strict";
  /* 04/12/2026 : appareil parent (reglage de l'accueil, choix de Mamoun : son telephone) = rien n'est note ni envoye. */
  /* 29/12/2026 : page fermee pendant un controle (examen.js) = pas une consultation, rien n'est note. */
  if (window.COACH_FERME || /[?&]test=1\b/.test(location.search) || (function () { try { return localStorage.getItem("coach-parent") === "1"; } catch (e) { return false; } })()) { window.CoachUsage = { add: function () {}, mode: function () {} }; return; }
  var KEY = "coach-usage", WEB3 = "259de897-beba-4c71-95c8-dcde527b79c1", IDLE = 300000, PAUSE = 2 * 3600000;
  var m = location.pathname.match(/\/coach\/((?:[3456]e)\/[a-z0-9-]+\/[a-z0-9-]+\.html)$/);
  if (!m) { window.CoachUsage = { add: function () {}, mode: function () {} }; return; }
  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && Array.isArray(s.ev)) return s; } catch (e) { } return { ev: [], sent: 0 }; }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  function rid() { var a = "abcdefghijklmnopqrstuvwxyz0123456789", r = ""; for (var i = 0; i < 12; i++) r += a.charAt(Math.floor(Math.random() * a.length)); return r; }
  var cur = { i: rid(), p: m[1], t: Date.now(), s: 0, g: [0, 0, 0, 0], m: [0, 0, 0, 0, 0, 0, 0], x: 0 };
  var lastAct = Date.now(), lastTick = Date.now();
  function tick() {
    var now = Date.now(), dt = now - lastTick; lastTick = now;
    if (!window.COACH_FERME && document.visibilityState === "visible" && now - lastAct < IDLE) cur.s = Math.min(7200, cur.s + Math.round(Math.min(dt, 60000) / 1000));
  }
  function store() {
    tick();
    var s = load(), k = -1;
    for (var j = 0; j < s.ev.length; j++) if (s.ev[j].i === cur.i) k = j;
    if (cur.s < 3 && !cur.g.some(Boolean) && !cur.m.some(Boolean)) return s;  /* ouverture de moins de 3 s : ignoree */
    var copy = { i: cur.i, p: cur.p, t: cur.t, s: cur.s, g: cur.g.slice(), m: cur.m.slice(), x: k >= 0 ? (s.ev[k].x || 0) : 0, gx: k >= 0 ? (s.ev[k].gx || 0) : 0 };
    if (k >= 0) s.ev[k] = copy; else s.ev.push(copy);
    while (s.ev.length > 300) s.ev.shift();
    save(s); return s;
  }
  function send() {
    var s = store(), now = Date.now();
    if (s.sent && now - s.sent < PAUSE) return;
    /* a envoyer : nouveaux evenements, ou evenements dont la duree a augmente d'au moins 30 s depuis le dernier envoi */
    var todo = s.ev.filter(function (e) { return !e.x || e.s - e.x >= 30 || (e.gx || 0) < sum(e.g) + sum(e.m); });
    if (!todo.length) return;
    todo = todo.slice(-60);
    var j = { v: 1, ev: todo.map(function (e) { return [e.i, e.p, e.t, e.s, e.g, e.m || [0, 0, 0, 0, 0, 0, 0]]; }) };
    var body = ["Coach : usage1", "Envoye : " + new Date().toISOString(), "Journal : " + JSON.stringify(j)].join("\n");
    var fd = new FormData();
    fd.append("access_key", WEB3); fd.append("subject", "[COACH] usage"); fd.append("from_name", "Coach usage"); fd.append("message", body);
    s.sent = now; todo.forEach(function (e) { e.x = Math.max(1, e.s); e.gx = sum(e.g) + sum(e.m); }); save(s);
    try {
      fetch("https://api.web3forms.com/submit", { method: "POST", body: fd, keepalive: true, headers: { Accept: "application/json" } })
        .catch(function () { try { fetch("https://api.web3forms.com/submit", { method: "POST", body: fd, mode: "no-cors", keepalive: true }); } catch (e) { } });
    } catch (e) { }
  }
  function sum(g) { return (g || []).reduce(function (a, b) { return a + (b | 0); }, 0); }
  ["pointerdown", "keydown", "scroll", "touchstart", "wheel"].forEach(function (t) { window.addEventListener(t, function () { tick(); lastAct = Date.now(); }, { passive: true, capture: true }); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") send(); else { lastTick = Date.now(); lastAct = Date.now(); } });
  window.addEventListener("pagehide", send);
  setInterval(store, 30000);
  /* Pour flashcards.js : CoachUsage.add(note) avec note 1 (A revoir) a 4 (Facile). */
  /* CoachUsage.mode(n) : mode de flashcards lance (0 Reviser, 1 Apprendre, 2 Ecrire, 3 QCM, 4 Association, 5 Test, 6 Liste). */
  window.CoachUsage = { add: function (g) { g = g | 0; if (g >= 1 && g <= 4) { cur.g[g - 1]++; lastAct = Date.now(); store(); } },
    mode: function (n) { n = n | 0; if (n >= 0 && n <= 6) { cur.m[n]++; lastAct = Date.now(); store(); } } };
})();
