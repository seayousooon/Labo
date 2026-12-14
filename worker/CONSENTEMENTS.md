# Preuves de choix — projet-db

Version : 2026-12-14. Durée serveur : 13 mois calendaires. Choix local : six mois.

## Fichiers

- `../consentement-config.json` : version et liste de finalités admises. Liste vide dans le projet réel, donc choix valide `{}` ; les démos vidéo/statistiques des tests ne sont pas des services de production.
- `migrations/0002_consentements.sql` : création idempotente de la table et de l’index de date, sans toucher aux autres tables.
- `consentements.js` : validation, écriture D1, CORS et purge.
- `../consentement.js` : un POST par validation/refus/changement, aucun POST à la simple visite ou à la lecture des choix sauvegardés.

## API

`POST https://labo-contact-public.allonsalaplage.workers.dev/api/consentement`

```json
{"id":"00000000-0000-4000-8000-000000000001","version":"2026-12-14","choix":{}}
```

Cet UUID est un exemple de test ; le panneau tire un nouveau `crypto.randomUUID()` à chaque action, sans identifiant de visiteur partagé. Le serveur fixe sa date de réception. La table contient uniquement `id`, `version`, `choix`, `cree_le` : pas d’IP, User-Agent, navigateur ou e-mail. Les champs supplémentaires sont refusés, pas conservés. Une tentative répétée avec le même UUID ne crée pas de doublon et ne repousse pas la date initiale. Un conflit de contenu renvoie 409.

201 = nouvelle preuve écrite ; 200 = réessai déjà enregistré ; 400 = choix/JSON/version invalide ; 403 = origine refusée ; 405 = méthode refusée ; 413 = plus de 4 096 octets ; 415 = type non JSON ; 503 = D1 indisponible. Aucune route GET publique de lecture. Les trois origines exactes sont documentées dans Readme.md. Un contrôle Origin/CORS ne constitue pas une authentification des déclarations et ne remplace pas une politique anti-abus.

Le panneau n’envoie pas ses dates locales, les cookies de connexion ou des métadonnées d’identité. Les informations réseau sont nécessairement reçues pour transporter la requête ; les éventuels journaux techniques de Cloudflare sont distincts et ne peuvent pas être présentés comme une absence absolue d’IP chez l’hébergeur.

## Purge

La tâche existante de `labo-outils`, `15 3 * * *`, appelle en parallèle la purge des commentaires (12 mois) et des preuves (13 mois). Une preuve strictement antérieure à la limite est supprimée. Le calcul conserve l’heure UTC et borne correctement les fins de mois. Les bornes exactes, 28/29 février, sont testées. L’exécution quotidienne peut laisser un délai jusqu’au passage suivant. La durée de 13 mois est celle choisie pour cet exercice, pas une durée réglementaire universelle.

## Vérifications faites avant publication

- 27 tests Node/SQLite réussis : table et index, migration répétée, écriture réellement SQL, date serveur, réessais, conflits, refus d’injections et champs inattendus, CORS et types/tailles, indisponibilité, purge à 13 mois et cas bissextiles.
- 19 scénarios Chromium réussis et les douze pages : pas d’envoi avant choix, refus/personnalisation/acceptation génèrent trois UUID distincts, données strictement limitées aux trois propriétés attendues, erreur réseau affichée et réessai avec le même UUID ; navigation et clavier conservés. Le serveur distant est simulé : ces tests n’écrivent pas dans la base de production.
- Trois builds Wrangler dry-run réussis ; la liaison D1 du Worker Contact est reconnue. Migration complète appliquée à une D1 locale ; POST réel vers le Worker Contact local : 201 à la création, 200 au réessai, même identifiant sans doublon. Aucun essai de preuve en production à ce stade.

## Mise en service, dans cet ordre

1. Appliquer `0002_consentements.sql` à **projet-db**. Avec Wrangler : `npm run migrate`, seulement avec un jeton autorisé sur D1. Alternative : Cloudflare → Stockage et bases de données → D1 → projet-db → Console, exécuter le contenu du fichier 0002. Aucun effacement de table ni de données existantes.
2. Fusionner la PR pour publier le panneau et la politique mis à jour.
3. Lancer le workflow « Vérifier et déployer le Worker » sur main. Il déploie le Worker privé et le Worker Contact public. Laisser migrations décochées si l’étape 1 a été réalisée dans la console.
4. Vérifier une preuve de test puis la supprimer seulement si elle a été explicitement désignée comme jetable. Vérifier ensuite une exécution réelle de la tâche planifiée ; les tests locaux ne prouvent pas cette exécution de production.

Si D1 est indisponible ou non migré, le choix local reste appliqué et le panneau signale que la preuve serveur n’est pas enregistrée. Un réessai est proposé ; les envois échoués sont gardés uniquement en mémoire et sont perdus à la fermeture de la page. Aucun consentement n’est imposé pour résoudre une panne serveur.
