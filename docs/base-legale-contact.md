# Base légale des messages Contact

Analyse préparée le 7 décembre 2026 pour le site de formation géré par Seayousooon. Périmètre : contenu des messages et adresse de réponse, pas l’ensemble des opérations Cloudflare/Turnstile ni les commentaires D1.

## Messages ordinaires : intérêt légitime (article 6.1.f)

- Intérêt réel et précis : recevoir les demandes adressées volontairement à la gestionnaire du site et y répondre.
- Nécessité : l’adresse permet la réponse, le texte permet de comprendre la demande. Le sujet facilite son identification. Le formulaire ne demande pas de nom civil, pièce d’identité ou coordonnées postales. Le caractère obligatoire du sujet pourrait être réexaminé pour réduire davantage les données.
- Mise en balance : le visiteur initie l’échange et peut raisonnablement attendre l’utilisation de ses données pour une réponse. Le contenu n’est pas publié par le service Contact ; Seayousooon seule le consulte, Cloudflare fournit le stockage technique. Risques : données sensibles spontanément incluses, accès non autorisé, réutilisation imprévue. Mesures observées : aucun endpoint public de lecture des messages, console protégée séparément, règle R2 contacts/ à 30 jours active, information sur les droits et possibilité de les exercer. Ajout d’une recommandation d’éviter les informations sensibles. Ces mesures n’équivalent pas à une validation de tous les traitements du fournisseur.
- Conclusion pour cet usage limité : l’intérêt légitime est proposé comme fondement adapté à la réception et à la réponse aux demandes ordinaires, sur les faits décrits ci-dessus. Réexaminer si les messages sont utilisés autrement, si le public ou les risques changent. Aucune conclusion de conformité globale.

## Demandes d’exercice des droits : obligation légale

Le traitement nécessaire pour répondre aux demandes d’exercice des droits repose sur l’article 6.1.c et les articles 12 à 22 du RGPD. Ne pas traiter ces demandes comme une simple option dépendant de l’intérêt légitime.

## Points encore ouverts

La durée utile à la preuve du traitement des demandes de droits et son articulation avec la règle automatique de 30 jours restent à examiner. La base légale des commentaires, la sécurité Turnstile et les transferts Cloudflare doivent être examinés séparément. Ne pas ajouter de case de consentement générique pour couvrir ces finalités distinctes.

Sources CNIL consultées le 7 décembre 2026 :
- https://www.cnil.fr/fr/les-bases-legales/interet-legitime
- https://www.cnil.fr/fr/les-bases-legales/liceite-essentiel-sur-les-bases-legales
- https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre3
