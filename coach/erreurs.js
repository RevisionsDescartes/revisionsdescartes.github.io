/* Revision a partir des erreurs (choix de Mamoun, 13/12/2026).
   Apres un quiz, les questions ratees (pas trouvees du premier coup) sont gardees sur l'appareil
   et reproposees seules environ 2 jours plus tard. Proposees, jamais imposees.
   - Quiz : CoachErreurs.filtrer(Q) avant le moteur (garde tout, ou seulement les erreurs avec ?erreurs=1),
     CoachErreurs.note(q, ok, premier) a chaque reponse.
   - Accueil : badge sur la case Quiz + encadre \u00ab A revoir aujourd'hui \u00bb en tete de la liste des seances.
   Rien n'est envoye : la revision des erreurs ne change aucune note. Donnees : localStorage "coach-erreurs".
   ?test=1 = rien n'est garde. */
(function () {
  "use strict";
  var KEY = "coach-erreurs", JOUR = 86400000, DELAI = 2, GARDE = 30;
  var TEST = /[?&]test=1\b/.test(location.search);
  var MODE = /[?&]erreurs=1\b/.test(location.search);

  function load() { try { var s = JSON.parse(localStorage.getItem(KEY) || "null"); if (s && typeof s === "object") return s; } catch (e) { } return {}; }
  function save(s) { if (TEST) return; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  function minuit(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function echeance() { return minuit(Date.now()) + DELAI * JOUR; }
  function empreinte(x) { var h = 5381, s = String(x || ""); for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function propre(s) { return String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function dateCourte(t) { var d = new Date(t); return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2); }
  /* nettoyage : erreurs de plus de 30 jours */
  function purge(s) {
    var lim = Date.now() - GARDE * JOUR;
    Object.keys(s).forEach(function (p) {
      var q = (s[p] && s[p].q) || {};
      Object.keys(q).forEach(function (k) { if (!q[k] || (q[k].v || 0) < lim) delete q[k]; });
      if (!Object.keys(q).length) delete s[p];
    });
    return s;
  }
  function resume(e, now) {
    var ks = Object.keys((e && e.q) || {}), dues = 0, prochaine = 0;
    ks.forEach(function (k) { var d = e.q[k].d; if (d <= now) dues++; else if (!prochaine || d < prochaine) prochaine = d; });
    return { n: ks.length, dues: dues, prochaine: prochaine };
  }

  /* ================= Page de quiz ================= */
  var m = location.pathname.match(/\/coach\/((?:[3456]e)\/[a-z0-9-]+\/[a-z0-9-]+-quiz\.html)$/);
  if (m) {
    var PAGE = m[1], session = { n: 0, ok: 0 };
    var titre = propre(document.title).replace(/^(Quiz|Je m[\u2019']entra[\u00eei]ne)\s*[\u00b7:-]\s*/i, "");

    window.CoachErreurs = {
      mode: MODE,
      /* arr : tableau des questions. alea = questions tirees au hasard (maths) : on garde la position (meme theme, autres nombres). */
      filtrer: function (arr, alea) {
        arr.forEach(function (q, k) { if (q && typeof q === "object") { q._ek = k; q._ef = empreinte(alea ? (q.cat || "") : (q.q || q.label || "")); } });
        if (!MODE) return arr;
        var e = load()[PAGE], q = (e && e.q) || {};
        var garde = arr.filter(function (x) { var r = x && q[x._ek]; return r && r.f === x._ef; });
        arr.splice.apply(arr, [0, arr.length].concat(garde));
        if (!arr.length) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", vide); else location.href = PAGE.split("/").pop(); }
        return arr;
      },
      note: function (q, ok, premier) {
        if (!q || q._ek == null || q.type === "intro" || q.type === "selfcheck") return;
        var s = purge(load()), e = s[PAGE] = s[PAGE] || { t: titre, q: {} };
        e.t = titre;
        var reussi = !!(ok && premier);
        session.n++; if (reussi) session.ok++;
        if (reussi) delete e.q[q._ek];
        else e.q[q._ek] = { f: q._ef, d: echeance(), v: Date.now(), n: ((e.q[q._ek] && e.q[q._ek].n) || 0) + 1 };
        if (!Object.keys(e.q).length) delete s[PAGE];
        save(s);
      }
    };

    function cible() { return document.getElementById("quiz") || document.querySelector(".step-label") || document.getElementById("app"); }
    function bandeau(html, cls) {
      var b = document.createElement("div"); b.className = "err-b " + (cls || ""); b.innerHTML = html;
      var c = cible(); if (c && c.parentNode) c.parentNode.insertBefore(b, c); else document.body.insertBefore(b, document.body.firstChild);
      return b;
    }
    function style() {
      var st = document.createElement("style");
      st.textContent = ".err-b{margin:0 0 12px;padding:10px 12px;border-radius:12px;border:1.5px solid #e8590c;background:#fff4e6;color:#5a2a00;font-size:15px;line-height:1.45}" +
        ".err-b a{color:#b33f00;font-weight:700}.err-b.info{border-color:#3048d8;background:#eef3fb;color:#1d2433}.err-b.info a{color:#3048d8}" +
        "@media print{.err-b{display:none}}";
      document.head.appendChild(st);
    }
    function vide() {
      var c = cible(); if (c) c.style.display = "none";
      var x = document.getElementById("app"); if (x) x.style.display = "none";
      bandeau("<b>Aucune erreur \u00e0 revoir pour ce quiz.</b> <a href=\"" + PAGE.split("/").pop() + "\">Faire le quiz complet</a>", "info");
    }
    document.addEventListener("DOMContentLoaded", function () {
      style();
      var e = load()[PAGE], r = resume(e, Date.now());
      if (MODE) {
        if (r.n) bandeau("<b>R\u00e9vision de tes erreurs</b> : seulement les questions rat\u00e9es la derni\u00e8re fois. Rien n'est not\u00e9. " +
          "<a href=\"" + PAGE.split("/").pop() + "\">Toutes les questions</a>", "info");
      } else if (r.dues) {
        bandeau("\ud83d\udd01 Tu as <b>" + r.dues + " question" + (r.dues > 1 ? "s" : "") + " rat\u00e9e" + (r.dues > 1 ? "s" : "") + "</b> \u00e0 revoir ici. " +
          "<a href=\"?erreurs=1\">Revoir seulement mes erreurs</a> (2 \u00e0 5 min) ou fais le quiz complet ci-dessous.");
      }
    });

    /* Fin d'une revision d'erreurs : pas de bilan envoye (aucune note), message a la place. */
    if (MODE) {
      window.envoyerBilan = function (b, mount) {
        if (!mount) return;
        var r = resume(load()[PAGE], Infinity);
        var box = document.createElement("div"); box.className = "err-b info";
        box.innerHTML = "<b>R\u00e9vision des erreurs termin\u00e9e : " + session.ok + " / " + session.n + " r\u00e9ussies du premier coup.</b><br>" +
          (r.n ? r.n + " question" + (r.n > 1 ? "s reviendront" : " reviendra") + " dans 2 jours (le " + dateCourte(echeance()) + ")." : "Plus aucune erreur \u00e0 revoir pour ce quiz. Bravo !") +
          "<br><span style=\"font-size:13px\">C'est une r\u00e9vision : rien n'est envoy\u00e9, aucune note ne change.</span>";
        mount.appendChild(box);
      };
    } else {
      /* quiz complet : apres le bilan, dire quand les erreurs reviendront */
      var envoi = window.envoyerBilan;
      if (envoi) window.envoyerBilan = function (b, mount) {
        envoi(b, mount);
        try {
          var r = resume(load()[PAGE], Infinity);
          if (r.n && mount) {
            var p = document.createElement("p"); p.className = "err-b info"; p.style.marginTop = "12px";
            p.innerHTML = "\ud83d\udd01 " + (r.n > 1 ? "Tes " + r.n + " questions rat\u00e9es te seront repropos\u00e9es seules" : "Ta question rat\u00e9e te sera repropos\u00e9e seule") + " \u00e0 partir du <b>" + dateCourte(r.prochaine || echeance()) + "</b> (sur la page d'accueil de Coach, sur cet appareil).";
            mount.appendChild(p);
          }
        } catch (e) { }
      };
    }
    return;
  }

  /* ================= Accueil ================= */
  var list = document.getElementById("list");
  if (!list) return;
  window.CoachErreurs = { mode: false };
  var st = document.createElement("style");
  st.textContent = ".err-badge{display:block;margin-top:3px;font-size:.78rem;font-weight:700;color:#b33f00}" +
    ".err-badge.plus-tard{color:var(--muted,#5f6b84);font-weight:600}" +
    ".err-box{margin:0 0 12px;padding:11px 13px;border-radius:14px;border:1.5px solid #e8590c;background:color-mix(in srgb,#e8590c 8%,var(--paper,#fff))}" +
    ".err-box h3{margin:0 0 6px;font-size:.98rem}.err-box p{margin:0 0 8px;font-size:.85rem;color:var(--muted,#5f6b84)}" +
    ".err-box a{display:flex;justify-content:space-between;gap:10px;padding:8px 10px;margin-top:6px;border-radius:10px;text-decoration:none;color:inherit;border:1px solid var(--line,#dde3ee);background:var(--paper,#fff);font-size:.9rem}" +
    ".err-box a b{color:#b33f00;white-space:nowrap}";
  document.head.appendChild(st);
  var obs = new MutationObserver(function () { decorer(); });
  function decorer() {
    obs.disconnect(); /* nos propres ajouts ne relancent pas la decoration */
    try {
      var s = purge(load()), now = Date.now(), dues = [];
      save(s);
      var vieux = list.querySelector(".err-box"); if (vieux) vieux.remove();
      Array.prototype.forEach.call(list.querySelectorAll('a.act[href$="-quiz.html"]'), function (a) {
        if (a.closest && a.closest("details.arch, details.prev")) return; /* controle passe ou edition precedente : rien n'est repropose */
        var page = a.getAttribute("href"), e = s[page], r = resume(e, now);
        var old = a.querySelector(".err-badge"); if (old) old.remove();
        if (!r.n) return;
        var b = document.createElement("span"); b.className = "err-badge" + (r.dues ? "" : " plus-tard");
        b.textContent = r.dues ? "\ud83d\udd01 " + r.dues + " erreur" + (r.dues > 1 ? "s" : "") + " \u00e0 revoir" : "\ud83d\udd01 " + r.n + " erreur" + (r.n > 1 ? "s" : "") + " \u00e0 revoir le " + dateCourte(r.prochaine);
        (a.querySelector(".at") || a).appendChild(b);
        if (r.dues && !dues.some(function (x) { return x.p === page; })) dues.push({ p: page, t: e.t || page, n: r.dues });
      });
      if (dues.length) {
        var box = document.createElement("section"); box.className = "err-box";
        box.innerHTML = "<h3>\ud83d\udd01 \u00c0 revoir aujourd'hui : tes erreurs</h3><p>Seulement les questions rat\u00e9es il y a 2 jours ou plus. Quelques minutes, rien n'est not\u00e9.</p>" +
          dues.map(function (x) { return "<a href=\"" + esc(x.p) + "?erreurs=1\"><span>" + esc(x.t) + "</span><b>" + x.n + " question" + (x.n > 1 ? "s" : "") + " \u203a</b></a>"; }).join("");
        list.insertBefore(box, list.firstChild);
      }
    } catch (e) { }
    obs.observe(list, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", decorer); else decorer();
  window.addEventListener("pageshow", decorer);
})();
