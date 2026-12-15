/* Reprise du quiz et lecon a portee de main (demande de Mamoun, 15/12/2026).
   1. Bouton \u00ab Revoir la lecon \u00bb en haut de chaque quiz : l'infographie s'ouvre PAR-DESSUS le quiz
      (onglets complets) ; \u00ab Revenir au quiz \u00bb la referme : le quiz n'a pas bouge.
      L'infographie reste chargee : on la retrouve sur le meme onglet a la reouverture.
   2. Sauvegarde de l'avancement sur l'appareil (localStorage "coach-reprise", par page et par mode) :
      si l'enfant quitte la page (retour aux seances, appli fermee), le quiz reprend a la meme question
      avec ses reponses. Bandeau \u00ab Tu reprends... \u00bb + \u00ab Recommencer a zero \u00bb. Efface a la fin du quiz.
      Garde 7 jours. Le bilan n'est jamais renvoye : son etat est sauvegarde avec le reste.
   Branchement par moteur : /mnt/project-files/coach/outils/reprise_quiz.py (appele par erreurs_quiz.py). */
(function () {
  "use strict";
  var KEY = "coach-reprise", JOUR = 86400000, GARDE = 7;
  var ERR = /[?&]erreurs=1\b/.test(location.search), TEST = /[?&]test=1\b/.test(location.search);
  var m = location.pathname.match(/\/coach\/(.+\.html)$/), PAGE = m ? m[1] : location.pathname;
  var CLE = PAGE + (ERR ? "?erreurs" : "") + (TEST ? "?test" : "");
  var FICHIER = PAGE.split("/").pop(), IG = FICHIER.replace(/-(quiz|qcm)\.html$/, "-infographie.html");

  function tout() { try { var a = JSON.parse(localStorage.getItem(KEY) || "{}"); return a && typeof a === "object" ? a : {}; } catch (e) { return {}; } }
  function ranger(a) {
    var lim = Date.now() - GARDE * JOUR;
    Object.keys(a).forEach(function (k) { if (!a[k] || (a[k].t || 0) < lim) delete a[k]; });
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { }
  }
  function empreinte(x) { var h = 5381, s = String(x || ""); for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  var R = window.CoachReprise = {
    actif: false, /* passe a true par le branchement du moteur : plus d'alerte \u00ab Tes reponses seront perdues \u00bb */
    signature: function (arr) { return empreinte((arr || []).map(function (q) { return q ? (q.type || "") + ":" + (q.q || q.label || "") : ""; }).join("|")); },
    lire: function (sig) {
      var r = tout()[CLE];
      if (!r || Date.now() - (r.t || 0) > GARDE * JOUR || (sig != null && r.sig !== sig)) return null;
      return r.d || null;
    },
    ecrire: function (sig, d) { var a = tout(); a[CLE] = { t: Date.now(), sig: sig, d: d }; ranger(a); },
    effacer: function () { var a = tout(); if (a[CLE]) { delete a[CLE]; ranger(a); } var b = document.getElementById("reprise-b"); if (b) b.remove(); },
    /* tirage au hasard rejouable (maths) : meme graine = memes questions */
    graine: function (g, fn) { var o = Math.random; Math.random = mulberry(g); try { return fn(); } finally { Math.random = o; } },
    nouvelleGraine: function () { return 1 + Math.floor(Math.random() * 2147483646); },
    /* bandeau de reprise ; recommencer() = remise a zero propre au moteur */
    bandeau: function (n, total, recommencer) {
      style();
      var old = document.getElementById("reprise-b"); if (old) old.remove();
      var b = document.createElement("div"); b.id = "reprise-b"; b.className = "reprise-b";
      b.innerHTML = "\u21a9\ufe0f <span>Tu reprends l\u00e0 o\u00f9 tu t\u2019\u00e9tais arr\u00eat\u00e9" + (n ? " (question " + n + (total ? " sur " + total : "") + ")" : "") +
        ", avec tes r\u00e9ponses.</span> <button type=\"button\">Recommencer \u00e0 z\u00e9ro</button>";
      b.querySelector("button").addEventListener("click", function () {
        if (!confirm("Effacer tes r\u00e9ponses et recommencer le quiz \u00e0 z\u00e9ro ?")) return;
        R.effacer(); try { recommencer(); } catch (e) { location.reload(); } window.scrollTo(0, 0);
      });
      var c = document.getElementById("quiz") || document.querySelector(".step-label") || document.getElementById("app");
      if (c && c.parentNode) c.parentNode.insertBefore(b, c); else document.body.insertBefore(b, document.body.firstChild);
      setTimeout(function () { if (b.parentNode) b.classList.add("discret"); }, 12000);
    }
  };

  var css = false;
  function style() {
    if (css) return; css = true;
    var st = document.createElement("style");
    st.textContent =
      ".reprise-b{margin:0 0 12px;padding:10px 12px;border-radius:12px;border:1.5px solid #2f9e44;background:#ebfbee;color:#123d1c;font-size:15px;line-height:1.45}" +
      ".reprise-b button{font:inherit;font-size:14px;font-weight:600;margin-left:4px;border:0;background:none;color:#1e6b31;text-decoration:underline;cursor:pointer;padding:0}" +
      ".reprise-b.discret{opacity:.75}" +
      ".lecon-l{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 10px}" +
      ".lecon-l>a{margin:0!important}" +
      ".lecon-btn{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:15px;font-weight:700;border:1.5px solid #7b4ff2;color:#5a32c8;background:#f3efff;border-radius:999px;padding:7px 14px;cursor:pointer;white-space:nowrap}" +
      ".lecon-btn:active{transform:scale(.97)}" +
      ".lecon-ov{position:fixed;inset:0;z-index:60;background:#f3f5fb;display:none;flex-direction:column}" +
      ".lecon-ov.ouvert{display:flex}" +
      ".lecon-ov header{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#5a32c8;color:#fff;font-weight:700;margin:0}" +
      ".lecon-ov header span{flex:1;font-size:15px;line-height:1.3}" +
      ".lecon-ov header button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:9px 14px;background:#fff;color:#5a32c8;cursor:pointer}" +
      ".lecon-ov iframe{flex:1;border:0;width:100%;background:#f3f5fb}" +
      "@media print{.reprise-b,.lecon-btn,.lecon-ov{display:none!important}}";
    document.head.appendChild(st);
  }

  /* ---------- Bouton \u00ab Revoir la lecon \u00bb ---------- */
  var ov = null;
  function ouvrir() {
    style();
    try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { }
    if (!ov) {
      ov = document.createElement("div"); ov.className = "lecon-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "La le\u00e7on");
      ov.innerHTML = "<header><span>\ud83d\udcd6 La le\u00e7on</span><button type=\"button\">\u2715 Revenir au quiz</button></header>" +
        "<iframe title=\"La le\u00e7on (infographie)\" src=\"" + IG + "?lecon=1\"></iframe>";
      ov.querySelector("button").addEventListener("click", fermer);
      var f = ov.querySelector("iframe");
      f.addEventListener("load", function () {
        /* dans le quiz : pas de lien qui ferait quitter l'infographie */
        try { var d = f.contentDocument; d.documentElement.classList.add("dans-quiz");
          [].slice.call(d.querySelectorAll(".back,.retour-seance,.go,a[href*='index.html#n=']")).forEach(function (x) { x.style.display = "none"; }); } catch (e) { }
      });
      document.body.appendChild(ov);
    }
    ov.classList.add("ouvert"); document.body.style.overflow = "hidden";
  }
  function fermer() {
    if (!ov) return;
    try { var w = ov.querySelector("iframe").contentWindow; w.speechSynthesis && w.speechSynthesis.cancel(); } catch (e) { }
    ov.classList.remove("ouvert"); document.body.style.overflow = "";
  }
  window.addEventListener("keydown", function (e) { if (e.key === "Escape" && ov && ov.classList.contains("ouvert")) fermer(); });
  R.ouvrirLecon = ouvrir;

  function bouton() {
    if (/[?&]embed=1\b/.test(location.search) || window.top !== window.self) return;
    var a = document.querySelector('a[href*="index.html#n="]');
    if (!a || document.querySelector(".lecon-btn")) return;
    style();
    var l = document.createElement("div"); l.className = "lecon-l";
    a.parentNode.insertBefore(l, a); l.appendChild(a);
    var b = document.createElement("button"); b.type = "button"; b.className = "lecon-btn";
    b.innerHTML = "\ud83d\udcd6 Revoir la le\u00e7on"; b.title = "Ouvrir l\u2019infographie sans quitter le quiz";
    b.addEventListener("click", ouvrir); l.appendChild(b);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bouton); else bouton();
})();
