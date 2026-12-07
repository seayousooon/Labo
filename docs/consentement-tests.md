# Atelier consentement — validation

Version des choix : 2026-12-07. Usages facultatifs réels : aucun. Branche : feat/consentement.

## Résultat réellement obtenu

Le 7 décembre 2026, la version finale a passé localement **14 scénarios dans Chromium 158** (binaire temporaire @sparticuz/chromium 158.0.1, piloté par Playwright 1.58.2), ainsi que le contrôle des douze pages. Le clavier Tab et Maj-Tab et l’arrêt des statistiques au refus sont inclus. Les appels tiers du test sont interceptés, aucun vrai message ni commentaire n’est envoyé.

Les 21 tests Worker et les trois constructions dry-run sont réussis. Les routes locales `/consentement.js`, `/consentement.css` et `/cookies.html` répondent HTTP 200 avec les bons types MIME. SEO des douze pages et `git diff --check` réussis.

Les premiers tests GitHub ont identifié des problèmes dans la fixture (CORS, encodage) puis une sortie de focus Tab dans le dialogue ; ceux-ci ont été corrigés. Les contrôles GitHub des derniers commits ne se sont pas déclenchés lors de la vérification, malgré la mise à jour et la réouverture de la PR. Le succès local final ne doit donc pas être présenté comme un résultat GitHub vert sur ce dernier commit. La publication reste à effectuer après fusion.

## Vérifications reproductibles

- `node --check consentement.js` : syntaxe JavaScript.
- `python3 scripts/seo.py --check` : douze pages, titres, liens, pieds de page communs, sitemap et dates Git.
- `cd worker && npm run check` : 21 tests existants et trois constructions Wrangler dry-run. Aucun changement de secret, de migration ou de contrôle Access.
- Workflow « Vérifier le panneau de consentement » : `scripts/consentement.browser.cjs` exécuté dans un vrai navigateur Chromium, via Playwright 1.58.2 (outil de test MIT, https://github.com/microsoft/playwright/blob/v1.58.2/LICENSE). Aucun paquet ajouté au verrouillage applicatif ; Playwright est installé temporairement uniquement pour ces tests.

## Scénarios du test navigateur

1. Nouveau contexte isolé (équivalent d’une nouvelle session privée), Contact sans clic : aucune préférence écrite et aucun appel Google, YouTube ou Turnstile.
2. Aspect identique des trois boutons (couleur, bordure, padding, graisse et hauteur).
3. Tout refuser, recharger : pas de nouveau panneau, aucun de ces appels.
4. Personnaliser sur le vrai site : aucun interrupteur fictif ; enregistrement possible.
5. Turnstile Contact : requête seulement après le bouton explicite. API et script simulés pour ne pas envoyer de données à Cloudflare pendant le test ; la validation distante réelle de Turnstile n’est pas retestée ici.
6. Réouverture depuis le pied de page, Échap = refus.
7. Échéance dépassée, ancienne version et JSON invalide : nouvelle demande.
8. Fixture vidéo/statistiques, uniquement en mémoire dans le serveur du test : cases décochées au premier affichage ; vidéos seules activées, statistiques arrêtées ; choix courants restaurés ; retrait de l’iframe et arrêt des services au refus ; Tout accepter démarre les services enregistrés. La requête vidéo est interceptée : aucun vrai média ni traceur de démonstration n’est ajouté au site.
9. Clavier : Tab reste dans le dialogue, Entrée valide un bouton, Échap refuse.
10. localStorage bloqué : choix appliqué à la page et message explicite.
11. Fenêtre mobile 360 × 640 : pas de débordement horizontal et boutons accessibles.
12. Les douze pages contiennent le lien de réglage, sans appel Google/YouTube/Turnstile au chargement.

## Portée

Les vidéos et statistiques ne sont pas présentes sur le site réel : le scénario « vidéos seulement » est donc testé sur une fixture locale, pas présenté comme une intégration existante. Les requêtes fonctionnelles du catalogue sont simulées dans ce test. Les cookies Access, les traitements propres de Cloudflare et les politiques de conservation ne sont pas désactivés par le refus des services facultatifs. Pas de test humain avec lecteur d’écran ni de test Firefox effectué dans cet atelier. La réussite du workflow et la publication sont deux étapes distinctes.
