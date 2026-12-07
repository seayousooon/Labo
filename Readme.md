# Labo

Bac à sable est le site personnel de formation de Seayousooon. Il rassemble des exercices et un catalogue d’outils du vibe coding, sans vente.

## Pages et publication

- Site public : https://labo.allonsalaplage.workers.dev/
- Publication GitHub Pages : https://seayousooon.github.io/Labo/
- Catalogue public : `outils.html`, alimenté par `public-catalogue.js` et le Worker `labo-catalogue-public`.
- Console privée : https://labo-outils.allonsalaplage.workers.dev/edition/outils.html ; protection Cloudflare Access à conserver.
- Formulaire public : `contact.html`, service distinct `labo-contact-public` ; ne pas désactiver Access sur le Worker privé.
- Informations : Contact, Aide, Info site, Accessibilité, Données personnelles, Mentions légales, Plan du site et Conditions générales (`conditions-generales.html`, version du 7 décembre 2026).
- Pied de page identique dans les dix pages HTML publiques. Le Worker privé importe les mêmes pages d’information et le catalogue.
- `.nojekyll` permet la publication statique sans Jekyll ; `_headers` définit les types de robots.txt, llms.txt et sitemap.xml pour les déploiements qui utilisent ce fichier.

Pour GitHub Pages : https://github.com/seayousooon/Labo/settings/pages → Build and deployment → Deploy from a branch → main → /(root). La branche publiée est déployée automatiquement. Le site Cloudflare doit servir la même version ; une fusion ne prouve pas à elle seule sa mise à jour.

## Données, stockage et conservation

| Données | Stockage / liaison | Conservation et preuve |
| --- | --- | --- |
| Fiches du catalogue | R2 `labo-outils`, juridiction EU ; liaison `OUTILS`, clés `fiches/<outilId>.json` | Fichiers maintenus dans R2, hors purge des commentaires et des messages Contact. |
| Messages Contact | R2, clés `contacts/<date>/<id>.json` | Règle `contacts-30-jours`, préfixe `contacts/`, 30 jours : configuration observée dans Cloudflare le 7 décembre 2026 ; expiration réelle après échéance non encore observée. |
| Nouveaux commentaires / notes privées | D1 `projet-db`, liaison `DB`, table `commentaires` | 12 mois calendaires. SQL préparé avec `.bind()`. Lectures filtrées ; purge `15 3 * * *` à 03:15 UTC. Déclencheur observé, résultat en production encore à vérifier. |
| Anciens commentaires R2 | Ancien préfixe `commentaires/` | Suppression confirmée par l’utilisatrice le 7 décembre 2026 ; pas de suppression par ce dépôt. |
| Ancien schéma D1 | La migration préserve une table `commentaires_legacy` | Contenu et besoin de conservation non vérifiés ; la purge des nouveaux commentaires ne couvre pas cette table. Ne pas la supprimer sans inspection. |

Migration versionnée : `worker/migrations/0001_commentaires.sql`. Elle préserve l’ancien schéma puis crée la table actuelle et ses index. Elle ne migre pas automatiquement les anciens objets R2. Les données utilisateur ne doivent pas être commitées dans Git.

La politique détaillée présente un traitement par ligne, les prestataires et les limites encore connues. Les journaux du Worker privé ont été activés via le tableau de bord le 7 décembre 2026 ; `worker/wrangler.jsonc` reprend ce réglage pour les prochains déploiements. Ne jamais journaliser de secret, de cookie, de message Contact ou de texte de commentaire.

## Réglages des Workers

| Emplacement | Noms et rôle |
| --- | --- |
| Worker privé `labo-outils` | `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` et validation cryptographique Access. `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` concernent le parcours GitHub alternatif prévu dans le code. |
| Workers privé et Contact | `TURNSTILE_SITE_KEY` (publique), `TURNSTILE_SECRET_KEY` (secret serveur), `TURNSTILE_ACTION`, et les paramètres d’hôte/origine selon leur configuration. Ne jamais publier les valeurs secrètes. |
| Worker privé | Liaison `OUTILS` vers R2, `DB` vers D1 ; `ALLOWED_ORIGIN` contrôle les origines. |
| GitHub Actions | Déploiement manuel sur `main` avec le secret `CLOUDFLARE_API_TOKEN` et la variable `CLOUDFLARE_ACCOUNT_ID`. Aucun déploiement n’est déclenché par la création d’une PR. |

## Robots et IA

**Décision du 7 décembre 2026, séance 7 : bloquer les agents d’entraînement nommés** GPTBot, ClaudeBot, CCBot et Google-Extended dans `robots.txt`. Cette décision remplace l’autorisation générale de la séance 6 à la demande de l’utilisatrice. Googlebot, OAI-SearchBot et Claude-SearchBot restent autorisés par la règle générale.

**Justification :** conserver la découverte des pages pédagogiques par les moteurs tout en exprimant le refus de leur collecte pour l’entraînement. CCBot sert aussi des usages de recherche plus larges ; Google-Extended contrôle aussi certains usages de grounding hors Search et n’exclut pas les fonctions d’IA de Google Search. Les règles ne couvrent pas tous les robots existants, ne sont pas rétroactives et n’accordent aucune licence sur les ressources de tiers.

`robots.txt` n’est pas une protection d’accès. Cloudflare Access et les validations serveur restent inchangés. Le fichier doit être servi à la racine de chaque hôte public : Workers et GitHub Pages ont des portées distinctes. Sur GitHub Pages, `/Labo/robots.txt` n’est pas le robots racine `https://seayousooon.github.io/robots.txt` ; ce dernier relève du dépôt de site utilisateur, hors de ce dépôt. Le blocage ne peut donc pas être garanti pour ce miroir par cette seule PR.

`llms.txt` reste un guide factuel vers les onze pages publiques, pas une autorisation d’entraînement. Les règles Cloudflare hors dépôt et leur respect effectif par les robots ne sont pas vérifiés ici.

## Crédits et licences — séance 7

Page publique : `credits.html`. Inventaire détaillé des 92 entrées de verrouillage : [docs/licences.md](docs/licences.md). Licence d’exécution jose conservée dans [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt). Aucun ajout de bibliothèque, police, média ou licence globale pour le code propre au projet. L’ancien brouillon PR nº25 n’est pas à fusionner : cette réalisation sur le main actuel le remplace.

## Vérifications reproductibles

- SEO, liens locaux, pied de page, CGU, tableau des traitements, plan du site et robots : `python3 scripts/seo.py --check`.
- Après modification de pages : les enregistrer dans Git, puis `python3 scripts/seo.py` pour régénérer le sitemap (dates Git exactes) et `docs/seo-geo.md`, puis vérifier et commiter les fichiers générés.
- Depuis `worker/` : `npm ci`, puis `npm run check` (tests et trois constructions à blanc).
- Migration locale uniquement : `npx wrangler d1 migrations apply projet-db --local` ; les migrations distantes ne sont appliquées par le workflow que si l’option `appliquer_migrations` est cochée (jeton avec droits D1 requis).
- Test de fiche : modifier une fiche de test dans la console, recharger, vérifier la persistance dans R2 et le conflit de version entre deux onglets ; restaurer ensuite les valeurs.
- Test de commentaire : ajouter une note fictive, recharger et vérifier D1, pas R2. Les tests automatisés couvrent injection SQL, idempotence, pagination et purge à la limite des 12 mois.
- Contact a été testé en navigateur avec validation Turnstile et lecture de l’objet R2 ; suppression du message de test confirmée. Ne pas répéter des écritures de production pour un simple changement de texte.

## Bilan de la séance 6

Voir `docs/audit-seance-6.md` pour la grille, les preuves et les réserves. Les mentions légales et les points juridiques encore signalés ne constituent pas une certification de conformité. Pour publier : fusionner la PR après contrôles verts, attendre le déploiement des pages ; déployer séparément le Worker privé si les nouvelles pages doivent aussi être disponibles dans sa console.
