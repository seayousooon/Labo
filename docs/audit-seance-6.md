# Audit croisé — séance 6

Date : 7 décembre 2026. Projet : Bac à sable / Labo, site personnel de formation sans vente.

## Grille et preuves

| Critère | Résultat dans le dépôt | Preuve / limite de vérification |
| --- | --- | --- |
| Pied de page | Plan du site et Conditions générales présents dans un composant identique sur les dix pages publiques. | Comparaison automatique du composant et des liens par scripts/seo.py. Le Worker privé réutilise outils.html et sert les deux pages liées. |
| Conditions générales | Page adaptée au catalogue, version datée, pas de CGV, notes privées, règles de modération manuelle et signalement par Contact. | conditions-generales.html ; lien vers les règles et Contact au niveau du champ commentaire. Pas de forum public ni de vente ajoutés. |
| Politique de données | Un traitement par ligne, données/finalité, base ou réserve, prestataires nommés, conservation, date de mise à jour. | donnees-personnelles.html. Les rôles propres de Cloudflare et GitHub ne sont pas assimilés automatiquement à de la sous-traitance. Les durées fournisseur non confirmées sont signalées. |
| R2 / D1 | Nouveaux commentaires dans D1 ; requêtes préparées avec bind() ; migration dans Git ; fiches toujours dans R2. | worker/commentaires.js, worker/migrations/0001_commentaires.sql, worker/index.js. Les anciens objets commentaires/ R2 ont été déclarés supprimés par l’utilisatrice. La table historique D1 préservée par migration n’a pas été inspectée. |
| Conservation | Règle R2 30 jours sur contacts/ observée dans le tableau de bord ; tâche D1 quotidienne 15 3 * * * observée ; filtre de lecture et purge à 12 mois dans le code. | Tests SQLite avec données fictives autour de la date limite et du 29 février. Journaux activés en production par l’utilisatrice ; réglage repris dans wrangler.jsonc. La première exécution observée et la suppression effective après échéance restent à confirmer. |
| SEO | Titres uniques, un h1, niveaux continus, liens locaux, plan du site et sitemap à jour ; sitemap déclaré dans robots.txt. | python3 scripts/seo.py --check ; dates lastmod tirées de Git. Aucun résultat de classement dans un moteur n’est promis. |
| GEO et robots IA | llms.txt factuel avec les dix pages ; maintien de l’accès des robots aux pages publiques, décision datée et motivée dans Readme.md. | robots.txt et Readme.md. Pas de restriction particulière par agent ; robots.txt ne protège pas la console. Access reste nécessaire et inchangé. |

## Contrôles de livraison

- Contrôle SEO et grille documentaire : `python3 scripts/seo.py --check`.
- Tests Worker : `npm test` depuis worker/ ; tests D1 avec véritable SQLite en mémoire et requêtes liées.
- Constructions à blanc : `npm run check` depuis worker/ pour les trois Workers.
- Migration de schéma : `npx wrangler d1 migrations apply projet-db --local` ; aucun changement distant par l’audit.
- Routes locales : Conditions générales et Plan du site accessibles dans le Worker privé après compilation ; ne pas confondre ce test local et un déploiement.

Résultats locaux : 21 tests réussis, trois constructions à blanc réussies, migration locale réussie, routes Conditions générales / Plan du site / Catalogue vérifiées en HTTP local. Le démarrage de l’émulateur a nécessité un contournement local de la détection des interfaces réseau de cet environnement ; aucun contournement n’est ajouté au code du projet. Les tests ne réécrivent pas les données de production.

Contrôle visuel mobile non effectué : le navigateur local installé est incomplet. Le tableau est placé dans une région défilante horizontalement, mais son rendu visuel reste à confirmer.

## Après fusion

GitHub Pages publie main. Le service Cloudflare public doit servir les mêmes fichiers ; sa configuration est extérieure à ce dépôt. Le déploiement manuel du workflow Worker est nécessaire pour mettre à jour les pages embarquées dans labo-outils. Il préserve Access et les secrets, et reprend l’activation des journaux.

Pour la purge : après le 8 décembre 2026 à 03:15 UTC (04:15 à Paris), consulter le résultat de l’événement planifié dans l’observabilité du Worker. Une exécution réussie prouve l’absence d’erreur de la tâche ; pour prouver une suppression, il faut aussi comparer une ligne expirée identifiée avant/après, sans diffuser son texte ni son auteur. Ne pas injecter de commentaire ancien dans la production pour ce simple audit documentaire.

## Réserves conservées

Cette grille documente l’exercice et ne vaut pas certification juridique. Restent notamment : évaluation Turnstile et durée de ses signaux, durées des journaux fournisseur, éventuel contenu de commentaires_legacy D1, identification privée de l’éditeur auprès de l’hébergeur et chaîne d’hébergement des pages. La limitation de temps n’est pas assimilée à une validation de ces points.

## Sources officielles consultées

- CNIL, information des personnes : https://www.cnil.fr/fr/informer-les-personnes
- Cloudflare, Turnstile : https://www.cloudflare.com/turnstile-privacy-policy/
- Cloudflare, cookies Access : https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/
- Cloudflare, Workers Logs : https://developers.cloudflare.com/workers/observability/logs/workers-logs/
- Format proposé llms.txt : https://llmstxt.org/
