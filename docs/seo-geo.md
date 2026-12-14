# Atelier SEO / GEO — rapport des pages

PROJET = "Bac à sable"
URL_PAGES = "https://labo.allonsalaplage.workers.dev"

Périmètre : pages HTML publiques à la racine. Les API, la console privée, les commentaires et les fichiers techniques sont exclus du sitemap.
Les dates du sitemap proviennent de `git log -1 --format=%cI -- fichier`. Elles concernent les fichiers HTML ; les fiches R2 modifiées hors Git ne changent pas ces dates.

## Corrections effectuées

- Accueil : ajout du h1 « Bienvenue dans le bac à sable », texte déjà présent dans la page.
- Catalogue : titre de dialogue initialement vide remplacé par « Modifier la fiche » ; le titre est toujours précisé lors de l’ouverture.
- Accueil, aide et info site : liens du catalogue dirigés vers la page publique locale.

## Métadonnées

| Page | Title (caractères) | Description (caractères) |
| --- | --- | --- |
| [accessibilite.html](https://labo.allonsalaplage.workers.dev/accessibilite.html) | Accessibilité : non conforme — Labo (35) | Consultez le statut d’accessibilité non conforme de Bac à sable et les indications pour signaler un obstacle rencontré sur une page. (132) |
| [aide.html](https://labo.allonsalaplage.workers.dev/aide.html) | Aide — Labo (11) | Accédez au catalogue des outils de Labo et au formulaire de contact pour poser une question ou signaler un problème. (116) |
| [conditions-generales.html](https://labo.allonsalaplage.workers.dev/conditions-generales.html) | Conditions générales d’utilisation — Labo (41) | Conditions d’utilisation du site personnel Labo : accès, catalogue, notes privées, modération, signalement et données personnelles. (131) |
| [contact.html](https://labo.allonsalaplage.workers.dev/contact.html) | Contact — Labo (14) | Contactez le projet Labo avec le formulaire : adresse électronique, sujet et message, avec vérification Cloudflare Turnstile. (125) |
| [cookies.html](https://labo.allonsalaplage.workers.dev/cookies.html) | Cookies et choix des services — Labo (36) | Liste des cookies et services de Labo, mémorisation des choix pendant six mois et accès au panneau de préférences. (114) |
| [credits.html](https://labo.allonsalaplage.workers.dev/credits.html) | Crédits et propriété intellectuelle — Labo (42) | Crédits de Labo, sources du catalogue, logiciels tiers, assistance par IA et conditions de réutilisation des ressources. (120) |
| [donnees-personnelles.html](https://labo.allonsalaplage.workers.dev/donnees-personnelles.html) | Cookies et données personnelles — Labo (38) | Informations de Labo sur les données du formulaire de contact, leur stockage, leur conservation et les cookies de connexion du catalogue. (137) |
| [index.html](https://labo.allonsalaplage.workers.dev/) | Les exercices du cours — Labo (29) | Bac à sable, le site de formation de Labo : retrouvez les pages du cours et le catalogue des outils du vibe coding. (115) |
| [info-site.html](https://labo.allonsalaplage.workers.dev/info-site.html) | Info site — Labo (16) | Bac à sable est le site de formation de Labo. Il rassemble les exercices du cours et un catalogue d’outils. (107) |
| [mentions-legales.html](https://labo.allonsalaplage.workers.dev/mentions-legales.html) | Mentions légales — Labo (23) | Consultez les mentions légales de Bac à sable : éditeur Seayousooon, hébergeur indiqué et lien pour contacter l’éditeur. (120) |
| [outils.html](https://labo.allonsalaplage.workers.dev/outils.html) | Outils du vibe coding — Labo (28) | Consultez le catalogue des outils du vibe coding : descriptions en français, catégories, liens, conditions d’accès et sources. (126) |
| [plan-du-site.html](https://labo.allonsalaplage.workers.dev/plan-du-site.html) | Plan du site — Labo (19) | Retrouvez les pages publiques de Bac à sable : accueil, outils du vibe coding, aide, contact et informations sur le site. (121) |

## Plan des titres de chaque page

### accessibilite.html

```text
h1 — Accessibilité : non conforme
```

### aide.html

```text
h1 — Aide
```

### conditions-generales.html

```text
h1 — Conditions générales d’utilisation
  h2 — Objet et périmètre
  h2 — Accès et informations du catalogue
  h2 — Règles d’utilisation et de modération
  h2 — Signaler un contenu ou une erreur
  h2 — Données personnelles et contenus
  h2 — Disponibilité et évolution
```

### contact.html

```text
h1 — Contact
```

### cookies.html

```text
h1 — Cookies et choix des services
  h2 — Paramétrer vos choix
  h2 — Liste des stockages et services
  h2 — Retirer ou modifier un choix
  h2 — Envoi de la preuve
  h2 — Données personnelles et contact
```

### credits.html

```text
h1 — Crédits et propriété intellectuelle
  h2 — Conception et créations originales
  h2 — Logiciels et services
  h2 — Sources du catalogue et contenus du cours
  h2 — Polices et icônes
  h2 — Assistance par intelligence artificielle
  h2 — Contact
  h2 — Obligations et limites de l’audit
```

### donnees-personnelles.html

```text
h1 — Cookies / Données personnelles
  h2 — Responsable et destinataires
  h2 — Tableau des traitements
  h2 — Formulaire de contact
  h2 — Commentaires du catalogue
  h2 — Cloudflare et transferts internationaux
  h2 — Cookies
  h2 — Vos droits et recours
```

### index.html

```text
h1 — Bienvenue dans le bac à sable
  h2 — Les pages du cours
```

### info-site.html

```text
h1 — Info site
```

### mentions-legales.html

```text
h1 — Mentions légales
```

### outils.html

```text
h1 — Outils du vibe coding
  h2 — Modifier la fiche
```

### plan-du-site.html

```text
h1 — Plan du site
```

## Anomalies

Aucun niveau sauté, h1 absent ou multiple, ni titre vide dans le HTML contrôlé.

## Points à vérifier après publication

- Confirmer les URL publiques, le canonical, le plan du site, sitemap.xml, robots.txt et llms.txt sur la production.
- Adresse de production confirmée par l’utilisatrice : https://labo.allonsalaplage.workers.dev/. Le contrôle HTTP automatisé a reçu une erreur Cloudflare 403 / 1010 ; l’accessibilité aux visiteurs et aux robots reste à vérifier.
- Vérifier dans Cloudflare que le site public labo publie bien les fichiers statiques du dépôt. Le Worker privé labo-outils embarque les pages d’information et le plan du site ; son déploiement manuel est distinct de la publication statique.
- Format llms.txt consulté : https://llmstxt.org/. Les liens pointent vers les pages HTML utiles existantes.
- Le HTML généré par JavaScript (dialogues et fiches R2) n’est pas un audit visuel du navigateur.
- Les CGU et le tableau des traitements sont documentés ; réserves juridiques et preuves de production dans docs/audit-seance-6.md. Aucune certification de conformité.
- Décision robots du 7 décembre 2026, séance 7 : GPTBot, ClaudeBot, CCBot et Google-Extended bloqués ; recherche maintenue. Portée par hôte et limites dans Readme.md. La console reste protégée par Access.
- Aucun fichier de validation Search Console créé.
- Pour une mise à jour : enregistrer les pages dans Git, puis régénérer avec `python3 scripts/seo.py`. Le contrôle GitHub signale les dates devenues obsolètes.
