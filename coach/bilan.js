/* Circuit "coach" : envoi du bilan d'un quiz par mail (Web3Forms).
   Le mail arrive dans la boite du parent ; une releve de nuit le range dans le registre.
   Format exige par la releve (une information par ligne, objet commencant par "[COACH] ") :
     Coach : v1 / Controle : <id> / Piece : <piece> / Score : s/t / Duree : N min /
     A revoir : puis "- point" par ligne, puis une ligne vide / Envoye : <ISO> / Details : <json> / Resume : <texte>
   Mode essai : ajouter ?test=1 au lien -> objet "[TEST] coach ...", ignore par la releve.
   Fichier ecrit en ASCII (accents en \u) pour l'ouverture depuis Gmail sur Android. */
(function () {
  "use strict";
  var CLE_ENVOI = "259de897-beba-4c71-95c8-dcde527b79c1"; /* cle publique par conception (formulaire Web3Forms) */
  var URL_ENVOI = "https://api.web3forms.com/submit";
  var DEBUT = Date.now();
  var ESSAI = /[?&]test=1\b/.test(location.search) || (function () { try { return localStorage.getItem("coach-parent") === "1"; } catch (e) { return false; } })();  /* appareil parent (04/12) : bilan envoye en [TEST] */

  var OK = "background:#e5f5eb;color:#11502c";
  var INFO = "background:#eef3fb;color:#1d2433";
  var WARN = "background:#fff4e0;color:#5a3b00";

  function propre(x, max) { return String(x == null ? "" : x).replace(/[\r\n]+/g, " ").trim().slice(0, max || 300); }

  function texteBilan(b) {
    var l = [];
    l.push("Coach : v1");
    l.push("Controle : " + propre(b.controle, 80));
    l.push("Piece : " + propre(b.piece, 40));
    l.push("Score : " + Number(b.score) + "/" + Number(b.total));
    l.push("Duree : " + Math.max(0, Math.round((Date.now() - DEBUT) / 60000)) + " min");
    l.push("A revoir :");
    (Array.isArray(b.a_revoir) ? b.a_revoir : []).slice(0, 20).forEach(function (x) {
      l.push("- " + propre(typeof x === "object" && x ? (x.name || JSON.stringify(x)) : x));
    });
    l.push("");
    l.push("Envoye : " + new Date().toISOString());
    var d = "";
    try { d = b.details ? JSON.stringify(b.details) : ""; } catch (e) { d = ""; }
    if (d && d.length <= 3000) l.push("Details : " + d);
    l.push("Resume : " + propre(b.texte, 1500));
    return l.join("\n");
  }

  window.envoyerBilan = function (bilan, mount) {
    var texte = texteBilan(bilan);
    var objet = (ESSAI ? "[TEST] coach " : "[COACH] ") + propre(bilan.controle, 80) + " " + propre(bilan.piece, 40) + " " + Number(bilan.score) + "/" + Number(bilan.total);
    var box = document.createElement("div");
    box.setAttribute("role", "status");
    box.style.cssText = "margin-top:14px;padding:10px 12px;border-radius:10px;font-size:15px;line-height:1.45;" + INFO;
    box.textContent = "Envoi du bilan\u2026";
    mount.appendChild(box);

    function style(s) { box.style.cssText = box.style.cssText.replace(/background:[^;]+;color:[^;]+/, s); }
    function boutonCopie() {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Copier le bilan";
      btn.style.cssText = "margin-top:8px;display:block;border:0;border-radius:8px;padding:8px 14px;font-size:15px;background:#2f6fde;color:#fff;cursor:pointer";
      btn.onclick = function () {
        var fini = function () { btn.textContent = "Copi\u00e9 \u2713"; };
        var secours = function () {
          var ta = document.createElement("textarea"); ta.value = texte; document.body.appendChild(ta); ta.select();
          try { document.execCommand("copy"); fini(); } catch (e) { window.prompt("Copie ce bilan :", texte); }
          document.body.removeChild(ta);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texte).then(fini, secours); else secours();
      };
      box.appendChild(btn);
    }
    function corps() {
      var f = new FormData();
      f.append("access_key", CLE_ENVOI);
      f.append("subject", objet);
      f.append("from_name", "Fichier de revision");
      f.append("message", texte);
      return f;
    }
    function reussi() { style(OK); box.textContent = ESSAI ? "Bilan envoy\u00e9 (essai, non compt\u00e9)." : "Bilan envoy\u00e9."; }
    function echec() {
      style(WARN);
      box.textContent = "Envoi impossible. Copie le bilan et envoie-le \u00e0 ton parent sur WhatsApp.";
      boutonCopie();
    }

    fetch(URL_ENVOI, { method: "POST", body: corps(), headers: { Accept: "application/json" } })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.success) reussi(); else throw new Error("refus"); })
      .catch(function () {
        /* Repli : envoi sans lecture de la reponse (certaines vues integrees bloquent la lecture). */
        fetch(URL_ENVOI, { method: "POST", body: corps(), mode: "no-cors" })
          .then(function () {
            style(OK);
            box.textContent = "Bilan envoy\u00e9 (sans confirmation du service). Par pr\u00e9caution, tu peux aussi le copier.";
            boutonCopie();
          })
          .catch(echec);
      });
  };
})();
