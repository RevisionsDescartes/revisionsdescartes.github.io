# Démarches

(Appli appelée « Mes dossiers » jusqu'au 28 décembre 2026. Garder le dossier `apps/mes-dossiers/`, l'`id` du manifeste, le dépôt privé `mes-dossiers` et les clés `dossiers:*` : les appareils déjà connectés en dépendent.)

Coquille d'une appli installable (Android, Windows). **Aucune donnée ici** : ce dépôt est public.

- Données : `donnees.json`, dans un dépôt GitHub privé, lu et écrit par l'API GitHub avec un jeton limité à ce dépôt. Le jeton reste sur chaque appareil.
- `stockage.js` : dépôt privé, copie locale, file d'attente hors connexion, code d'ouverture. Le format des données est décrit en tête. Garder le même fichier dans `../mes-dossiers-ancienne/`.
- `demarches.js`, `demarches.css`, `index.html` : interface, pensée d'abord pour la tablette. Le nom de l'appli est dans `NOM` (`demarches.js`), `index.html` et le manifeste ; les filtres et le titre des versions à imprimer viennent de `reglages/appli` dans les données.
- `sw.js` : ouverture hors connexion. **À chaque modification, changer le numéro de version dans `sw.js` et dans `index.html` (`?v=4`)**, sinon les appareils gardent l'ancien fichier. Changer aussi le nom des fichiers d'icône à chaque nouvelle icône, sinon Chrome ne la voit pas.
- `polices/` : IBM Plex Sans et IBM Plex Sans Arabic, licence OFL.
- `appli.js`, `style.css` : fichiers de la présentation d'avant le 29 décembre 2026. Plus rien ne les appelle, sauf un appareil resté sur l'ancienne page en cache. À supprimer à partir de février 2027. L'ancienne présentation complète est dans `../mes-dossiers-ancienne/`.

Pour modifier le contenu : cloner le dépôt privé, changer `donnees.json` de façon ciblée, `git pull --rebase`, pousser. Les appareils se mettent à jour en moins d'une minute.
Ne jamais écrire ici un nom, un montant, un organisme ni un jeton.
