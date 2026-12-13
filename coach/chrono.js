/* Controle chronometre "la veille" (13/12/2026, piste 1 validee par Mamoun).
   Bandeau fixe en haut d'un sujet papier : un chrono de N minutes decoupe en etapes (une par exercice).
   A chaque fin d'etape : bip + vibration + "Passe a l'exercice suivant". A la fin : STOP.
   L'heure de depart est gardee sur l'appareil (recharger la page ne remet pas le chrono a zero).
   Configuration dans la page : <script>window.CHRONO = {cle:"4e-svt-ch3-e1", etapes:[["A",3],["B",4],...], copie:"../../copie.html"};</script>
   Rien n'est envoye : la note vient de la photo de la feuille, corrigee comme un controle ecrit. */
(function () {
  "use strict";
  var C = window.CHRONO; if (!C || !C.etapes) return;
  var KEY = "coach-chrono-" + C.cle, total = 0, bornes = [];
  C.etapes.forEach(function (e) { total += e[1]; bornes.push(total); });
  var TOT = total * 60000;
  var etat = (function () { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } })();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(etat)); } catch (e) { } }

  var css = document.createElement("style");
  css.textContent =
    ".chr{position:sticky;top:0;z-index:20;margin:0 -14mm 14px;padding:10px 14mm;background:#10203f;color:#fff;font:600 15px/1.3 system-ui,Segoe UI,Roboto,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.25)}" +
    "@media screen and (max-width:600px){.chr{margin:0 -14px 12px;padding:10px 14px}}" +
    ".chr .l{display:flex;align-items:center;gap:12px;flex-wrap:wrap}" +
    ".chr .t{font:800 30px/1 ui-monospace,Consolas,monospace;letter-spacing:1px;min-width:96px}" +
    ".chr .m{flex:1;min-width:160px}" +
    ".chr button{font:700 15px system-ui,sans-serif;border:0;border-radius:10px;padding:10px 16px;cursor:pointer}" +
    ".chr .go{background:#ffd43b;color:#10203f}.chr .fin{background:#2f9e44;color:#fff}.chr .rz{background:transparent;color:#c9d3ea;text-decoration:underline;padding:6px}" +
    ".chr .bar{display:flex;gap:3px;margin-top:8px}" +
    ".chr .seg{height:10px;border-radius:5px;background:#33456e;position:relative;overflow:hidden}" +
    ".chr .seg i{position:absolute;inset:0;width:0;background:#ffd43b}" +
    ".chr .seg.done i{width:100%;background:#69db7c}" +
    ".chr .lab{display:flex;gap:3px;font-size:11px;color:#c9d3ea;margin-top:3px}.chr .lab span{text-align:center}" +
    ".chr.alerte{background:#c92a2a}.chr.stop{background:#c92a2a}.chr.fini{background:#1e7b3a}" +
    ".chr .msg{margin-top:6px;font-weight:700}" +
    ".chr a{color:#ffd43b}" +
    "@media print{.chr{display:none}}";
  document.head.appendChild(css);

  var bar = document.createElement("div"); bar.className = "chr";
  var segs = "", labs = "";
  C.etapes.forEach(function (e) { segs += '<div class="seg" style="flex:' + e[1] + '"><i></i></div>'; labs += '<span style="flex:' + e[1] + '">Ex. ' + e[0] + " \u00b7 " + e[1] + " min</span>"; });
  bar.innerHTML = '<div class="l"><span class="t" id="chrT"></span><span class="m" id="chrM"></span><span id="chrB"></span></div>' +
    '<div class="bar">' + segs + '</div><div class="lab">' + labs + '</div><div class="msg" id="chrX"></div>';
  var page = document.querySelector(".page") || document.body;
  page.insertBefore(bar, page.querySelector("h1") || page.firstChild);

  function mmss(ms) { ms = Math.max(0, ms); var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2); }
  var ac = null;
  function bip(n) {
    try { if (navigator.vibrate) navigator.vibrate(n > 1 ? [300, 150, 300, 150, 600] : [250]); } catch (e) { }
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      for (var k = 0; k < (n || 1); k++) {
        var o = ac.createOscillator(), g = ac.createGain(), t0 = ac.currentTime + k * 0.35;
        o.frequency.value = n > 1 ? 660 : 880; o.connect(g); g.connect(ac.destination);
        g.gain.setValueAtTime(0.25, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3); o.start(t0); o.stop(t0 + 0.32);
      }
    } catch (e) { }
  }
  var wl = null;
  function eveil(on) { try { if (on && navigator.wakeLock && !wl) navigator.wakeLock.request("screen").then(function (w) { wl = w; }).catch(function () { }); if (!on && wl) { wl.release(); wl = null; } } catch (e) { } }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && etat && !etat.fin) { wl = null; eveil(true); } });

  var $ = function (id) { return document.getElementById(id); };
  var vu = -1, modeB = "";
  function bouton(mode, html, clic) { if (modeB === mode) return; modeB = mode; $("chrB").innerHTML = html; $("chrB").firstChild.onclick = clic; }
  function dessiner() {
    var T = $("chrT"), M = $("chrM"), X = $("chrX");
    bar.className = "chr"; X.textContent = "";
    var sg = bar.querySelectorAll(".seg");
    if (!etat) {
      T.textContent = total + ":00";
      M.textContent = "Contr\u00f4le chrono \u00b7 " + total + " min. Pr\u00e9pare ta feuille et ton stylo.";
      bouton("go", '<button class="go">D\u00e9marrer</button>', function () { bip(1); etat = { d: Date.now() }; save(); eveil(true); dessiner(); });
      for (var j = 0; j < sg.length; j++) { sg[j].className = "seg"; sg[j].firstChild.style.width = "0"; }
      return;
    }
    var ecoule = (etat.fin || Date.now()) - etat.d, min = ecoule / 60000, i = 0;
    while (i < bornes.length - 1 && min >= bornes[i]) i++;
    for (var k = 0; k < sg.length; k++) {
      var deb = k ? bornes[k - 1] : 0, f = Math.max(0, Math.min(1, (min - deb) / (bornes[k] - deb)));
      sg[k].className = "seg" + (f >= 1 ? " done" : ""); sg[k].firstChild.style.width = (f * 100) + "%";
    }
    if (etat.fin) {
      bar.className = "chr fini";
      T.textContent = mmss(etat.fin - etat.d);
      M.textContent = "Termin\u00e9 en " + mmss(etat.fin - etat.d).replace(":", " min ") + " s. \u00c9cris ce temps en haut de ta feuille.";
      X.innerHTML = 'Photographie ta feuille : <a href="' + (C.copie || "../../copie.html") + '">scanner la copie</a>.';
      bouton("rz", '<button class="rz">Recommencer</button>', function () { if (confirm("Remettre le chrono \u00e0 z\u00e9ro ?")) { etat = null; save(); vu = -1; dessiner(); } });
      return;
    }
    if (ecoule >= TOT) {
      bar.className = "chr stop";
      T.textContent = "STOP";
      M.textContent = "Stylo pos\u00e9 ! Trace un trait sous ta derni\u00e8re ligne et \u00e9cris STOP.";
      bouton("ok", '<button class="fin">OK</button>', function () { etat.fin = etat.d + TOT; save(); eveil(false); dessiner(); });
      X.textContent = "Tu peux finir apr\u00e8s, avec un stylo d'une autre couleur : ces r\u00e9ponses seront compt\u00e9es \u00e0 part.";
      if (vu !== 99) { vu = 99; bip(3); }
      return;
    }
    if (vu !== -1 && i !== vu) bip(1);
    vu = i;
    var reste = bornes[i] * 60000 - ecoule;
    T.textContent = mmss(TOT - ecoule);
    M.innerHTML = "Maintenant : <b>exercice " + C.etapes[i][0] + "</b> \u00b7 encore " + mmss(reste) +
      (i < C.etapes.length - 1 ? " avant l'exercice " + C.etapes[i + 1][0] : "");
    if (reste < 30000 && i < C.etapes.length - 1) { bar.className = "chr alerte"; X.textContent = "Termine ta phrase et passe \u00e0 l'exercice " + C.etapes[i + 1][0] + ". Pas fini ? \u00c9cris ? et reviens \u00e0 la fin."; }
    bouton("fini", '<button class="fin">J\'ai fini</button>', function () { if (confirm("Tu as fini ? Le chrono s'arr\u00eate.")) { etat.fin = Date.now(); save(); eveil(false); dessiner(); } });
  }
  dessiner();
  setInterval(function () { if (etat && !etat.fin) dessiner(); }, 1000);
})();
