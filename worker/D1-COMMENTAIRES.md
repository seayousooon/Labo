# Commentaires D1 — préparation et validation

Les fiches restent dans le bucket R2 `labo-outils` (liaison `OUTILS`). Les nouveaux commentaires utilisent uniquement D1 `projet-db`, liaison `DB`, identifiant `d448bcfa-8ca2-4049-9f41-2f5c732038f9`.

## Avant de fusionner

1. Dans [Cloudflare](https://dash.cloudflare.com/), chemin **Workers et Pages → labo-outils → Paramètres → Builds**, remplacer la commande de déploiement `npx wrangler deploy` par `npm run deploy`. Répertoire racine : `worker`. Build : `npm ci && npm run check`. La migration distante doit réussir avant le déploiement du code.
2. Dans ces mêmes paramètres, sélectionner le jeton `formation-s4-deploiement`, autorisé sur ce compte pour D1 Modifier et le déploiement Workers. Le jeton automatique « Builds de Workers » est distinct : ne pas supposer qu'il possède ces droits.
3. Dans [GitHub → Settings → Secrets and variables → Actions](https://github.com/seayousooon/Labo/settings/secrets/actions), vérifier que le secret `CLOUDFLARE_API_TOKEN` contient la valeur du jeton choisi. GitHub masque cette valeur : sa seule présence ne prouve pas qu'elle correspond. Ne pas publier de jeton. Conserver aussi une sauvegarde dans un gestionnaire de mots de passe ; KeePassXC peut être réglé séparément.
4. Vérifier la variable de dépôt `CLOUDFLARE_ACCOUNT_ID` dans [GitHub → Settings → Secrets and variables → Actions → Variables](https://github.com/seayousooon/Labo/settings/variables/actions) : `5b0d6beb93e5226de8744699ce6b1820`.
5. Relire la pull request et attendre les contrôles GitHub. Ne pas fusionner l'ancienne proposition #17 qui déplace également les fiches dans D1.

Le workflow GitHub, déclenché manuellement sur main, applique également la migration avant le déploiement. Ne pas lancer simultanément deux déploiements. Le Worker public garde sa commande avec `wrangler.public.jsonc` et ne reçoit ni la liaison DB ni la tâche de purge.

## Données et compatibilité

La migration renomme l'ancienne table `commentaires` (colonnes `id`, `fiche_id`) en `commentaires_legacy`, sans supprimer ses lignes. La table `fiches` D1 existante reste intacte. Elle crée la nouvelle table `commentaires` avec `id`, `outil_id`, `texte`, `auteur`, `cree_le` et les index. Les migrations sont suivies par Wrangler et ne doivent pas être exécutées à la main une deuxième fois. Le fichier `schema.sql` est une référence historique.

L'API GET `/edition/api/outils/{outilId}/commentaires` renvoie `{items, next}`, 20 commentaires maximum par page, du plus récent au plus ancien. `next` se transmet dans `?cursor=...`. Les égalités de date sont départagées par UUID. L'interface charge les pages suivantes et affiche les commentaires récents en premier. L'auteur est l'e-mail issu de l'identité vérifiée ; il n'est pas exposé dans la réponse de lecture. Les nouvelles écritures requièrent une identité Access signée ; le parcours GitHub historique ne permet plus d’écrire.

Les requêtes utilisent `prepare().bind()`. Un même UUID et contenu ne crée pas de doublon. Access, le contrôle d'origine et Turnstile restent requis avant l'écriture.

La tâche quotidienne à **03:15 UTC** supprime les commentaires D1 strictement antérieurs à 12 mois calendaires. Ils sont aussi exclus des lectures avant le passage de la tâche. Les fiches R2 et la table historique ne sont pas purgées.

## Reprise des anciens commentaires R2 : proposition, non exécutée

Après accord explicite, préparer une reprise manuelle unique : inventorier en lecture seule les objets `commentaires/`, valider UUID, outil, texte et date, présenter les compteurs puis insérer dans D1 avec les UUID et dates d'origine. Garder `auteur` NULL si l'auteur n'est pas connu. Une seconde exécution doit ignorer les UUID identiques et signaler les contenus divergents, sans les écraser. Exclure de l'import les commentaires déjà plus anciens que 12 mois et les comptabiliser dans le bilan. Ne modifier et ne supprimer aucun objet R2.

Aucun import n'est relié au déploiement, à une route HTTP ou à la tâche planifiée. Les anciens commentaires R2 restent conservés, mais ne sont plus affichés après le passage à D1 tant que cette reprise n'est pas réalisée. Les prévenir avant le basculement si leur affichage doit être continu.

## Validation après fusion et déploiement

1. Ouvrir la [console d'édition privée](https://labo-outils.allonsalaplage.workers.dev/edition/outils.html), chemin **Catalogue → Ajouter un commentaire**. S'identifier par Access, saisir un commentaire distinctif et enregistrer après Turnstile.
2. Recharger puis rouvrir les commentaires : vérifier sa présence.
3. Dans [Cloudflare](https://dash.cloudflare.com/), chemin **Stockage et bases de données → D1 → projet-db → Explorer les données → commentaires**, vérifier le texte, l'outil, l'auteur et la date. Ne supprimer aucune table.
4. Vérifier qu'une modification de fiche reste persistée dans R2.
5. Ouvrir le [catalogue public](https://seayousooon.github.io/Labo/outils.html), chemin **Catalogue**, en fenêtre privée : lecture seule et lien vers la console protégée.

Tests locaux : migration SQLite sur base neuve et ancien schéma avec données conservées, index, pagination de 43 commentaires, UUID répété et conflit, texte contenant du SQL, validation, base absente, limite de conservation et année bissextile. Les contrôles existants Access et API publique sont conservés. Le build vérifie aussi les deux Workers sans les publier. Les essais locaux ne prouvent ni la valeur des secrets ni le fonctionnement de D1 distant, Turnstile et du cron en production : les vérifications ci-dessus restent à faire.
