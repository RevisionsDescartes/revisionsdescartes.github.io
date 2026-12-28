# Démarches

(Appli appelée « Mes dossiers » jusqu'au 28 décembre 2026. Garder le dossier `apps/mes-dossiers/`, l'`id` du manifeste, le dépôt privé `mes-dossiers` et les clés `dossiers:*` : les appareils déjà connectés en dépendent.)

Coquille d'une appli installable (Android, Windows). **Aucune donnée ici** : ce dépôt est public.

- Données : `donnees.json`, dans un dépôt GitHub privé, lu et écrit par l'API GitHub avec un jeton limité à ce dépôt. Le jeton reste sur chaque appareil.
- `stockage.js` : dépôt privé, copie locale, file d'attente hors connexion, code d'ouverture. Le format des données est décrit en tête.
- `appli.js`, `style.css`, `index.html` : interface. Le nom de l'appli est dans `NOM` (`appli.js`), `index.html` et le manifeste ; les filtres et le titre des versions à imprimer viennent de `reglages/appli` dans les données.
- `sw.js` : ouverture hors connexion, réseau d'abord. Changer le numéro de `CACHE` si la liste des fichiers change, et le nom des fichiers d'icône à chaque nouvelle icône, sinon Chrome ne la voit pas.

Pour modifier le contenu : cloner le dépôt privé, changer `donnees.json` de façon ciblée, `git pull --rebase`, pousser. Les appareils se mettent à jour en moins d'une minute.
Ne jamais écrire ici un nom, un montant, un organisme ni un jeton.
