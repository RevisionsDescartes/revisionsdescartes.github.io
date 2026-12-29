/* Lecon fermee pendant un controle ecrit (29/12/2026, choix de Mamoun).
   Sujet : les exercices sont caches a l'ecran jusqu'a "Je commence" (l'impression reste possible).
   Entre "Je commence" et "J'ai fini" (90 min au plus), les autres pages de la MEME lecon sont fermees sur cet appareil :
   fiche, cartes, quiz, lecture, copie corrigee. Le controle chrono (chrono.js) ferme aussi la lecon, de Demarrer a J'ai fini.
   Rien n'est envoye. Limites connues : un autre appareil, le cahier ou le PDF ne sont pas bloques.
   Appareil parent (coach-parent=1) et ?test=1 : aucun blocage.
   A charger SANS defer et AVANT usage.js : une page fermee n'est pas comptee dans le journal d'usage (window.COACH_FERME). */
(function () {
  "use strict";
  var KEY = "coach-examen", MAX = 90 * 60000;
  var m = location.pathname.match(/\/coach\/([3-6]e\/[a-z0-9-]+)\/([a-z0-9-]+?)-e(\d+)-([a-z0-9-]+)\.html$/);
  if (!m || /[?&]test=1\b/.test(location.search)) return;
  try { if (localStorage.getItem("coach-parent") === "1") return; } catch (e) { return; }
  var LECON = m[1] + "/" + m[2], PIECE = m[4], PAGE = location.pathname.split("/").pop();
  var SUJET = PIECE === "sujet", CHRONO = PIECE === "chrono";

  function lire() { try { var x = JSON.parse(localStorage.getItem(KEY) || "null"); return x && typeof x === "object" ? x : {}; } catch (e) { return {}; } }
  function ecrire(etat) { var t = lire(); if (etat) t[LECON] = etat; else delete t[LECON]; try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) { } }
  function etat() { return lire()[LECON] || null; }   /* {p: page du controle, d: debut, f: fin} */
  function enCours(x) { return !!(x && x.d && !x.f && Date.now() - x.d < MAX && Date.now() >= x.d - 60000); }
  function heure(ms) { var d = new Date(ms); return d.getHours() + " h " + ("0" + d.getMinutes()).slice(-2); }
  function pret(f) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", f); else f(); }

  var css = document.createElement("style");
  css.textContent =
    "html.exa-ferme body>*:not(.exa-mur){display:none!important}" +
    ".exa-mur{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;background:#f3f5fb;overflow:auto}" +
    ".exa-mur div{max-width:420px;padding:26px 22px;text-align:center;background:#fff;color:#111a2e;border-radius:18px;box-shadow:0 6px 24px rgba(17,26,46,.14);font:400 17px/1.5 system-ui,Segoe UI,Roboto,sans-serif}" +
    ".exa-mur h2{margin:0 0 8px;font-size:22px;line-height:1.25;color:#111a2e}.exa-mur p{margin:0 0 16px}" +
    ".exa-b{display:block;box-sizing:border-box;width:100%;min-height:48px;margin:10px 0 0;padding:12px 16px;font:700 16px/1.3 system-ui,Segoe UI,Roboto,sans-serif;text-align:center;text-decoration:none;border-radius:12px;border:2px solid #3048d8;background:#fff;color:#3048d8;cursor:pointer}" +
    ".exa-b.p{background:#3048d8;color:#fff}" +
    ".exa{position:sticky;top:0;z-index:20;margin:0 0 14px;padding:12px 14px;border-radius:12px;background:#10203f;color:#fff;font:400 16px/1.45 system-ui,Segoe UI,Roboto,sans-serif}" +
    ".exa.fini{position:static;background:#1e6b36}.exa.avant{position:static}" +
    ".exa p{margin:0}.exa a:not(.exa-b){color:#ffd43b}" +
    ".exa .exa-l{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.exa .exa-l p{flex:1;min-width:150px}.exa .exa-l .exa-b{width:auto;margin:0}" +
    ".exa .exa-b{border-color:#fff}.exa .exa-b.p{background:#ffd43b;border-color:#ffd43b;color:#10203f}" +
    "@media screen{.exa-cache{display:none!important}}@media print{.exa{display:none!important}}";
  (document.head || document.documentElement).appendChild(css);

  function bouton(texte, cls, clic) { var b = document.createElement("button"); b.type = "button"; b.className = "exa-b" + (cls ? " " + cls : ""); b.textContent = texte; b.onclick = clic; return b; }
  function finir() {
    if (!confirm("Tu as fini le contr\u00f4le ?")) return false;
    var x = etat(); if (x) { x.f = Date.now(); ecrire(x); }
    return true;
  }

  /* ---------- Pages de la lecon : fermees pendant le controle ---------- */
  if (!SUJET && !CHRONO) {
    var mur = null;
    var verifier = function () {
      var x = etat(), f = enCours(x);
      if (f && !window.COACH_FERME) {
        window.COACH_FERME = true;
        document.documentElement.classList.add("exa-ferme");
        pret(function () {
          if (mur || !window.COACH_FERME) return;
          try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { }
          document.querySelectorAll("audio,video").forEach(function (a) { a.pause(); });
          mur = document.createElement("div"); mur.className = "exa-mur"; mur.setAttribute("role", "alert");
          var c = document.createElement("div");
          c.innerHTML = "<h2>Contr\u00f4le en cours</h2><p>La le\u00e7on est ferm\u00e9e.<br>Elle s\u2019ouvre quand tu as fini.</p>";
          var a = document.createElement("a"); a.className = "exa-b p"; a.textContent = "Revenir au contr\u00f4le"; a.target = "_top";
          a.href = /^[a-z0-9-]+\.html$/.test(x.p) ? x.p : "#"; c.appendChild(a);
          c.appendChild(bouton("J\u2019ai fini le contr\u00f4le", "", function () { if (finir()) location.reload(); }));
          mur.appendChild(c); document.body.appendChild(mur);
        });
      } else if (!f && window.COACH_FERME) location.reload();
    };
    verifier();
    setInterval(verifier, 2000);
    window.addEventListener("storage", verifier);
    window.addEventListener("pageshow", verifier);
    document.addEventListener("visibilitychange", verifier);
    return;
  }

  /* ---------- Controle chrono : suit l'etat garde par chrono.js ---------- */
  if (CHRONO) {
    pret(function () {
      var C = window.CHRONO; if (!C || !C.cle) return;
      var suivre = function () {
        var c = null, x = etat();
        try { c = JSON.parse(localStorage.getItem("coach-chrono-" + C.cle) || "null"); } catch (e) { }
        if (c && c.d && !c.fin) { if (!x || x.d !== c.d) ecrire({ p: PAGE, d: c.d }); }
        else if (x && x.p === PAGE && !x.f) { if (c && c.fin) { x.f = c.fin; ecrire(x); } else ecrire(null); }
      };
      suivre(); setInterval(suivre, 1000); window.addEventListener("pagehide", suivre);
    });
    return;
  }

  /* ---------- Sujet ---------- */
  pret(function () {
    var page = document.querySelector(".page"), repere = page && page.querySelector(".sans-imp");
    if (!repere) return;                       /* oral ou autre format : pas de barriere */
    var caches = [];
    for (var n = repere; n && n !== document.body; n = n.parentElement)
      for (var s = n.nextElementSibling; s; s = s.nextElementSibling) if (!/^(STYLE|SCRIPT)$/.test(s.tagName)) caches.push(s);
    var bar = document.createElement("div"); repere.parentNode.insertBefore(bar, repere.nextSibling);
    var avant = null;
    function cacher(oui) { caches.forEach(function (e) { e.classList.toggle("exa-cache", oui); }); }
    function commencer() { ecrire({ p: PAGE, d: Date.now() }); dessiner(); bar.scrollIntoView({ block: "start" }); }
    function dessiner() {
      var x = etat(); if (x && x.p !== PAGE && !enCours(x)) x = null;
      var mode = enCours(x) ? "cours:" + x.d + x.p : x && x.f ? "fini:" + x.f : x && x.d ? "oubli:" + x.d : "avant";
      if (mode === avant) return; avant = mode;
      bar.innerHTML = ""; bar.className = "exa";
      if (/^cours/.test(mode) && x.p !== PAGE) {   /* un autre controle de la meme lecon est ouvert */
        cacher(true); bar.className = "exa avant";
        bar.innerHTML = "<p>Un autre contr\u00f4le de cette le\u00e7on est en cours.</p>";
        bar.appendChild(bouton("J\u2019ai fini l\u2019autre contr\u00f4le", "p", function () { if (finir()) dessiner(); }));
        return;
      }
      if (/^cours/.test(mode)) {
        cacher(false);
        var l = document.createElement("div"); l.className = "exa-l";
        l.innerHTML = "<p>Commenc\u00e9 \u00e0 <b>" + heure(x.d) + "</b>. La le\u00e7on est ferm\u00e9e.</p>";
        l.appendChild(bouton("J\u2019ai fini", "p", function () { if (finir()) dessiner(); }));
        bar.appendChild(l); return;
      }
      if (mode === "avant") {
        cacher(true); bar.className = "exa avant";
        bar.innerHTML = "<p><b>Pr\u00eat ?</b> Pr\u00e9pare ta feuille et ton stylo.<br>Pendant le contr\u00f4le, la le\u00e7on est ferm\u00e9e.</p>";
        bar.appendChild(bouton("Je commence", "p", commencer));
        bar.appendChild(bouton("Imprimer le sujet", "", function () { window.print(); }));
        bar.lastChild.style.background = "transparent"; bar.lastChild.style.color = "#fff";
        return;
      }
      cacher(false); bar.className = "exa fini";
      bar.innerHTML = x.f
        ? "<p><b>Fini !</b> D\u00e9but : " + heure(x.d) + ". Fin : " + heure(x.f) + ".<br>\u00c9cris ces heures sur ta feuille.<br><a href=\"../../copie.html\">Photographier ma copie</a></p>"
        : "<p><b>Temps d\u00e9pass\u00e9.</b> D\u00e9but : " + heure(x.d) + ".<br>\u00c9cris l\u2019heure de fin sur ta feuille.<br><a href=\"../../copie.html\">Photographier ma copie</a></p>";
      bar.appendChild(bouton("Refaire le contr\u00f4le", "", function () { if (confirm("Recommencer le contr\u00f4le ?")) { ecrire(null); dessiner(); } }));
      bar.lastChild.style.background = "transparent"; bar.lastChild.style.color = "#fff";
    }
    dessiner(); setInterval(dessiner, 2000);
    window.addEventListener("storage", dessiner); window.addEventListener("pageshow", dessiner);
  });
})();
