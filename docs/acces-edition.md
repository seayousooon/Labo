# Atelier 2 — Poste de contrôle Access

Vérification du 14 décembre 2026. Branche : `feat/acces-edition`.

## Configuration relevée dans Cloudflare

| Élément | Valeur |
| --- | --- |
| Offre | Zero Trust Free, 0 $/mois ; 1 poste utilisé sur 50 |
| Nom d’équipe | `icy-frost-20ce` |
| Domaine d’équipe | `icy-frost-20ce.cloudflareaccess.com` |
| Application | `labo-outils - Cloudflare Workers` |
| Type | Auto-hébergée (Self-hosted) |
| AUD | `339311d2b37f2c0052b59ad59d933a43ad98351f28b44b499ad4976c1aba0db4` |
| Destination | Worker `labo-outils`, URL de production et de prévisualisation |
| Politique | `Accès personnel labo-outils` |
| Action | `Allow` |
| Critère | `Emails`, une seule adresse exacte : celle de la propriétaire, vérifiée dans la console |
| Connexion | Code à usage unique envoyé par e-mail (One-time PIN) |
| Session de l’application | 24 heures |

Le nom d’équipe et l’AUD sont des identifiants publics, pas des secrets. L’adresse personnelle autorisée se gère dans Cloudflare, sans être recopiée dans cette fiche publique.

## Poste d’édition

https://labo-outils.allonsalaplage.workers.dev/edition/outils.html

Le Worker existant permet de modifier les fiches et d’ajouter des commentaires. L’application Access existante protège **tout le Worker**, donc le chemin `/edition/outils.html` et les routes `/api/*` de modification. Cette couverture plus large que le seul préfixe `/edition` est conservée pour éviter de laisser les API accessibles en dehors du poste.

Le site et le catalogue publics restent sur leurs services distincts. Aucune application concurrente ni règle de contournement n’a été créée. Aucun droit supplémentaire n’a été accordé.

## Vérifications faites

- Consultation de l’offre, du domaine d’équipe, de l’application, de son AUD et du détail de la politique Emails dans le tableau de bord Cloudflare.
- AUD identique à `ACCESS_AUD` dans `worker/wrangler.jsonc`.
- Requête sans cookie vers le poste : réponse HTTP 302 vers la connexion du domaine d’équipe, avec cet AUD.
- La destination couvre aussi les URL de prévisualisation du Worker.
- Pas de nouvelle connexion par code e-mail ni de modification de fiche effectuée pendant cet atelier : ces actions ne sont pas nécessaires pour relever la configuration.

Cette branche documente la configuration de production déjà en place ; créer une branche GitHub ne duplique pas la configuration du compte Cloudflare.
