# Contact public séparé de la console

labo-contact-public expose uniquement /contact : configuration publique GET, prévol OPTIONS et envoi POST. Aucune lecture des messages ou route privée n’est exposée. labo-outils et sa protection Access restent inchangés.

## Publication, dans cet ordre

1. Fusionner après réussite des contrôles. Le formulaire utilisera https://labo-contact-public.allonsalaplage.workers.dev/contact et restera indisponible tant que le nouveau service n’est pas configuré.
2. GitHub → Labo → Actions → Déployer le formulaire Contact public → Run workflow → main. Le workflow utilise CLOUDFLARE_API_TOKEN (secret) et CLOUDFLARE_ACCOUNT_ID (variable) existants. Le jeton doit permettre ce déploiement et la liaison R2. Aucune migration D1 ni modification du Worker privé.
3. Cloudflare → Calcul → Workers et Pages → labo-contact-public → Paramètres → Variables et secrets : configurer TURNSTILE_SITE_KEY et TURNSTILE_SECRET_KEY avec les clés du widget Turnstile correspondant. Ne jamais coller le secret dans le dépôt, une conversation ou une capture. Si un nouveau widget est nécessaire, ne pas révoquer celui de la console. Autoriser le hostname labo.allonsalaplage.workers.dev ; action attendue : soumission.
4. Vérifier la liaison OUTILS → labo-outils, juridiction UE. Ne pas activer Access sur ce service public. Conserver Access sur labo-outils.
5. En navigation privée, envoyer un message fictif depuis Contact. Vérifier HTTP 201 puis le fichier contacts/AAAA-MM-JJ/UUID.json dans R2. Supprimer uniquement le message fictif après vérification. Vérifier aussi le refus d’un POST sans jeton et le maintien de la connexion obligatoire sur la console.
6. Garder la PR sur les droits en brouillon jusqu’à validation de l’envoi et de la consultation.

## Conservation et sécurité

Même compartiment et préfixe contacts/ : la règle contacts-30-jours s’applique aux nouveaux messages. Aucun ancien objet n’est modifié par ce changement.

Origine autorisée exacte, JSON limité à 32 Kio, limites de champs, validation Turnstile côté serveur avec contrôle du hostname et de l’action, écriture conditionnelle sous UUID. HTTP 201 seulement après écriture R2 réussie. Aucun cookie ni secret renvoyé au navigateur. Le contrôle d’origine complète Turnstile, il ne remplace pas l’anti-robots.

La liaison R2 donne techniquement accès au compartiment entier : le code limite les opérations aux écritures contacts/ ; ce n’est pas une isolation R2 au niveau du préfixe. Aucun e-mail ni notification ajouté ; consulter les messages dans R2. Surveiller les abus volumétriques.

Retour arrière : rétablir l’ancienne URL dans contact.html remet le formulaire derrière Access ; les données et la console ne sont pas modifiées.
