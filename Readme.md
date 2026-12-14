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

`llms.txt` reste un guide factuel vers les douze pages publiques, pas une autorisation d’entraînement. Les règles Cloudflare hors dépôt et leur respect effectif par les robots ne sont pas vérifiés ici.

## Crédits et licences — séance 7

Page publique : `credits.html`. Inventaire détaillé des 92 entrées de verrouillage : [docs/licences.md](docs/licences.md). Licence historique de jose (retiré le 14 décembre 2026, remplacé par WebCrypto) conservée dans [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt). Aucun ajout de bibliothèque, police, média ou licence globale pour le code propre au projet. L’ancien brouillon PR nº25 n’est pas à fusionner : cette réalisation sur le main actuel le remplace.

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

## Traceurs

Inventaire du 7 décembre 2026, version du panneau `2026-12-14`. PROJET = « Bac à sable — Labo ». USAGES facultatifs = aucun. Aucun import de Google Fonts, vidéo YouTube, carte intégrée, outil statistique ou publicité trouvé. Pas de suppression artificielle ni d’ajout de service pour justifier le panneau. Le panneau est ici pédagogique ; l’absence de traceurs facultatifs ne rend pas une bannière obligatoire.

| Élément | Déclenchement / données locales | Choix et durée |
| --- | --- | --- |
| `labo.consentement`, localStorage | Seulement à la validation d’un choix ; version, date, expires et choices ; preuve serveur séparée à chaque validation | Six mois calendaires, refus et acceptation identiques ; ancienne version, valeur invalide ou expiration redemandent le choix ; pas de glissement à la visite |
| Statistiques / vidéos / cartes / Google Fonts | Absents | Aucun interrupteur fictif ; aucun appel Google/YouTube attendu |
| Turnstile | Contact après clic « Activer la vérification », commentaires privés à leur ouverture | Sécurité du service demandé, pas une option statistique ; ne pas certifier ses traitements propres comme exemptés. Voir politique de données |
| Access / GitHub alternatif | Connexion privée uniquement | Cookies fonctionnels documentés dans cookies.html et donnees-personnelles.html ; aucune suppression par le panneau |
| Catalogue / hébergement / journaux | Fonctions techniques des Workers et de l’hébergement | Aucun outil de mesure d’audience ajouté ; le refus facultatif ne les désactive pas |

### Fonctionnement du panneau

`consentement.js` et `consentement.css`, sans dépendance. Trois boutons identiques, dialogue natif non modal avec focus (la page reste cliquable même si le panneau est masqué), Échap = refus, lien en pied de page, personnalisation préremplie. La page cookies.html reste lisible sans choisir. Une préférence est propre à l’origine (GitHub Pages, domaine public Workers et console privée ne partagent pas localStorage). Les cookies tiers préexistants ne sont pas effacés par un retrait.

Pour un futur usage réel : inventorier le fournisseur et la finalité dans cookies.html, définir `window.LaboConsentUsages = [{id, label, description}]` avant le script, augmenter VERSION et enregistrer le service via `LaboConsentement.register(id, start, stop)`. Aucun start avant accord valide ; stop requis au retrait. Pour une vidéo : iframe avec `data-consent-usage="videos"` et `data-consent-src="https://www.youtube-nocookie.com/embed/IDENTIFIANT"`, aucun src ni vignette distante initiale. Le bouton « Afficher la vidéo » ouvre les choix sans cocher automatiquement. L’activation vidéo ne doit pas démarrer une autre finalité. Ces mécanismes sont testés dans une fixture locale ; aucun service de démonstration n’est intégré au site publié.

« Rien avant le choix » vise ici les services facultatifs. Les documents, CSS/JS locaux et requêtes fonctionnelles du catalogue restent nécessaires à l’affichage. Turnstile Contact n’est plus chargé à l’arrivée. Sans JS, aucun service facultatif piloté par le panneau ne démarre. Si localStorage est indisponible, message explicite et choix limité à la page courante.

Sources : https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/comment-mettre-mon-site-web-en-conformite et https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ. Le panneau ne remplace pas l’analyse de tous les traitements de Cloudflare.

## Preuves de choix dans D1 — atelier du 14 décembre 2026

La base reste `projet-db` (`DB`). Migration : `worker/migrations/0002_consentements.sql`. Table `consentements` : id UUID aléatoire par événement, version, choix JSON canonique, cree_le UTC fixé par le serveur. Aucune colonne IP, navigateur/User-Agent, e-mail ou identifiant durable de visiteur. Réessai idempotent par UUID ; aucun GET public. Les requêtes SQL utilisent exclusivement `.prepare().bind()` pour les valeurs.

Route publique : `POST https://labo-contact-public.allonsalaplage.workers.dev/api/consentement` ; le Worker privé ne propose plus d’écriture de preuves hors /edition/. Le panneau utilise le service Contact public. Le Worker Contact reçoit la liaison vers la même base D1, pas une copie. Pas de modification d’Access. Les origines admises sont exactement le domaine public, l’origine GitHub Pages et le domaine privé. CORS est un filtre de navigateur, pas une authentification ni une protection universelle contre des requêtes forgées. JSON limité à 4 096 octets, propriétés strictes, UUID v4, version courante et toutes les finalités attendues booléennes ; toute finalité inconnue est refusée. `consentement-config.json` contient la version et la liste serveur ; le test vérifie la même version dans le panneau. Liste réelle actuelle vide : `choix: {}` ; aucun usage fictif ajouté.

À chaque validation/refus/modification, le panneau envoie `{id, version, choix}` avec `credentials: omit`, sans date fournie par le navigateur. Aucun appel de preuve au chargement, à la réouverture ou par simple lecture du localStorage. Une nouvelle version redemande le choix pour produire une preuve de cette version. Réponse 201/200 seulement après l’écriture D1 ; un échec ne bloque pas le refus ni la navigation et n’est pas présenté comme un succès. Le bouton de réessai renvoie le même UUID. Les envois en échec ne persistent qu’en mémoire dans la page : fermer avant un succès peut perdre cette preuve ; le choix local reste applicable. La disponibilité du serveur ne peut garantir une livraison hors connexion.

Purge : le déclencheur existant `15 3 * * *` de labo-outils supprime les commentaires au-delà de 12 mois et les preuves au-delà de **13 mois calendaires**. Fin de mois et année bissextile testées, frontière exacte conservée. La préférence navigateur reste limitée à **6 mois** ; 13 mois concerne uniquement cette preuve serveur et ne constitue pas un délai légal universel.

Publication : appliquer la migration avant d’activer le nouveau code, puis déployer le Worker privé ET le Worker Contact public. Le workflow Worker manuel déploie désormais les deux. Son option migrations n’est utilisable que si le jeton autorise les requêtes D1 ; le compte a précédemment renvoyé 7403 sur cette opération. Alternative sans élargir les droits du jeton : appliquer le fichier 0002 dans la console D1 Cloudflare, puis lancer le workflow migrations décochées. Le déclencheur privé existant doit rester actif. Un test local ou une construction réussie ne prouve pas l’application de la migration ni la purge en production.

L’endpoint public accepte des déclarations sans identité applicative : il ne certifie pas l’identité ni l’authenticité juridique d’un consentement. Les plateformes d’hébergement voient les métadonnées réseau nécessaires ; aucun log applicatif de payload, IP, User-Agent, e-mail ou secret n’est ajouté. Pour une ouverture plus large, évaluer les limitations de débit et l’anti-abus sans ajouter de profilage.

## Poste d’édition Access — 14 décembre 2026

Voir [docs/acces-edition.md](docs/acces-edition.md). Toutes les opérations privées de modification utilisent `/edition/api/`, avec contrôle RS256 WebCrypto, émetteur, audience et expiration à chaque requête. Paramètres absents : 503 ; jeton absent ou invalide : 401. Aucun droit d’écriture par la session GitHub historique. Les services Contact et consentement publics sont distincts et ne modifient pas les fiches du catalogue. L’e-mail signé est conservé côté stockage, sans être affiché.
