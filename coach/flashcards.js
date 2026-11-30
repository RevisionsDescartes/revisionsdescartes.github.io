/* Moteur de flashcards du circuit coach.
   La page definit window.FLASH = {id, titre, sous, couleur, cartes:[{r:"recto", v:"verso", ex:"exemple (facultatif)"}]}
   puis charge ce script. Progression gardee dans le navigateur (cle "flash-"+id). Aucun envoi. */
(function () {
  "use strict";
  var F = window.FLASH, K = "flash-" + F.id;
  var root = document.getElementById("app");
  document.documentElement.style.setProperty("--c", F.couleur || "#3048d8");
  function load() { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  var known = load(), pile = [], cur = -1, flipped = false;
  function nKnown() { return F.cartes.filter(function (_, i) { return known[i]; }).length; }
  function startPile(onlyToReview) {
    var idx = F.cartes.map(function (_, i) { return i; });
    if (onlyToReview) idx = idx.filter(function (i) { return !known[i]; });
    pile = shuffle(idx); next();
  }
  function next() { flipped = false; cur = pile.length ? pile.shift() : -1; render(); }

  function speak(t) {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t.replace(/<[^>]+>/g, " ")); u.lang = "fr-FR"; u.rate = 0.92; speechSynthesis.speak(u);
  }

  function render() {
    var total = F.cartes.length, k = nKnown();
    var head = '<div class="fc-top"><div class="fc-bar"><span style="width:' + (100 * k / total) + '%"></span></div><div class="fc-count">' + k + " / " + total + " sues</div></div>";
    if (cur < 0) {
      var all = k === total;
      root.innerHTML = head + '<div class="fc-end"><div class="fc-big">' + (all ? "Bravo !" : "Tour termin\u00e9") + '</div><p>' +
        (all ? "Tu connais toutes les cartes. Reviens dans quelques jours pour v\u00e9rifier que c\u2019est bien retenu." : (total - k) + " carte" + (total - k > 1 ? "s" : "") + " \u00e0 revoir.") + '</p>' +
        (all ? "" : '<button class="fc-btn main" id="again">Revoir les cartes \u00e0 revoir</button>') +
        '<button class="fc-btn" id="reset">Tout recommencer</button></div>';
      var a = document.getElementById("again"); if (a) a.onclick = function () { startPile(true); };
      document.getElementById("reset").onclick = function () { known = {}; save(known); startPile(false); };
      return;
    }
    var c = F.cartes[cur];
    root.innerHTML = head +
      '<button class="fc-card' + (flipped ? " is-flipped" : "") + '" id="card" aria-live="polite" aria-label="Carte, touche pour retourner">' +
      '<span class="fc-face fc-front"><span class="fc-tag">Question</span><span class="fc-txt">' + c.r + '</span><span class="fc-hint">Touche la carte pour voir la r\u00e9ponse</span></span>' +
      '<span class="fc-face fc-back"><span class="fc-tag">R\u00e9ponse</span><span class="fc-txt">' + c.v + '</span>' + (c.ex ? '<span class="fc-ex">' + c.ex + "</span>" : "") + "</span></button>" +
      '<div class="fc-actions">' +
      (flipped ? '<button class="fc-btn rev" id="rev">\u21ba \u00c0 revoir</button><button class="fc-btn ok" id="ok">\u2713 Je sais</button>'
               : '<button class="fc-btn main" id="flip">Voir la r\u00e9ponse</button>') +
      '</div><div class="fc-tools"><button class="fc-link" id="say">\ud83d\udd0a Lire</button><span>' + (pile.length + 1) + " carte" + (pile.length ? "s" : "") + " dans ce tour</span></div>";
    function flip() { flipped = !flipped; render(); }
    document.getElementById("card").onclick = flip;
    var f = document.getElementById("flip"); if (f) f.onclick = flip;
    var r = document.getElementById("rev"); if (r) r.onclick = function () { known[cur] = false; save(known); pile.push(cur); next(); };
    var o = document.getElementById("ok"); if (o) o.onclick = function () { known[cur] = true; save(known); next(); };
    document.getElementById("say").onclick = function () { speak(flipped ? c.v + ". " + (c.ex || "") : c.r); };
  }
  document.addEventListener("keydown", function (e) {
    if (cur < 0) return;
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); flipped = !flipped; render(); }
    else if (flipped && e.key === "ArrowRight") { known[cur] = true; save(known); next(); }
    else if (flipped && e.key === "ArrowLeft") { known[cur] = false; save(known); pile.push(cur); next(); }
  });
  startPile(nKnown() > 0 && nKnown() < F.cartes.length);
})();
