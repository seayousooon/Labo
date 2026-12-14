> Mise à jour du 14 décembre 2026 : jose 6.2.18 a été retiré du package et du verrouillage. La validation JWT utilise désormais WebCrypto seul. L’inventaire et la licence jose ci-dessous sont conservés comme historique de l’audit du 7 décembre, pas comme dépendance actuelle.

# Inventaire des licences — Labo, séance 7

Audit du 7 décembre 2026, sur worker/package.json, worker/package-lock.json et les imports/fichiers versionnés. 92 entrées, y compris variantes facultatives non installées ; les licences SPDX ci-dessous sont déclaratives. Pas d’inventaire complet des composants internes des binaires ni des fichiers hors dépôt.

## Conclusion et obligations

Aucune incompatibilité manifeste identifiée pour le site examiné : jose est MIT ; Wrangler et la plupart de ses dépendances relèvent de licences permissives. Conserver copyrights et textes lors de redistribution ; Apache-2.0 implique aussi les NOTICE applicables et le signalement des modifications. Les expressions OR offrent un choix, les AND cumulent les conditions.

La vigilance principale concerne libvips LGPL-3.0-or-later et certaines variantes sharp : leur utilisation dans la chaîne de développement n’impose pas cette licence au HTML. Avant redistribution des binaires/conteneurs concernés, vérifier les obligations de sources, notices et remplacement/reliaison. Le déploiement dry-run permet de distinguer le bundle Worker de ses outils de construction.

Aucune licence globale n’est choisie pour le code et les textes propres à Seayousooon. Sans licence ouverte, ne pas présenter le dépôt comme librement réutilisable ; les droits tiers et exceptions légales demeurent. Les autorisations sur les supports du cours ne sont pas établies.

## Services et ressources hors npm

| Ressource | Constat et régime | Vigilance / source |
| --- | --- | --- |
| Cloudflare Workers, R2, D1, Access, Turnstile | Services hébergés, conditions contractuelles ; pas une licence MIT du site | https://www.cloudflare.com/terms/ ; ne pas assimiler le moteur open source workerd au service commercial |
| Cloudflare Pages | Hébergement cité dans la consigne ; configuration Pages non démontrée par les fichiers audités | Ne pas affirmer son utilisation à la place du domaine Workers constaté |
| GitHub Pages / Actions | Publication et CI configurées | https://docs.github.com/en/site-policy/github-terms/github-terms-of-service |
| Catalogue awesome-vibecoding, Scap-Mehdi et contributeurs | Source du catalogue antérieurement identifiée ; LICENSE.md CC0-1.0 relu | https://github.com/Scap-Mehdi/awesome-vibecoding/blob/main/LICENSE.md ; ne couvre pas automatiquement les marques et éléments tiers |
| Références « Captures du cours » | Provenance indiquée, auteurs et autorisations non établis | Aucun fichier de capture, image, vidéo ou police versionné identifié ; pas de nouvelle reproduction autorisée par cet audit |
| Lucide Icons | Aucun import, paquet ni SVG intégré identifié | Si ajouté : ISC et MIT pour les icônes dérivées de Feather ; conserver les deux notices pertinentes https://github.com/lucide-icons/lucide/blob/main/LICENSE |
| Google Fonts | Aucun import distant, @font-face ni fichier de police identifié ; polices système | Pas de licence universelle à attribuer au service : vérifier famille/version (OFL, Apache, Ubuntu selon police). https://fonts.google.com/faq |
| ChatGPT / Claude | ChatGPT utilisé dans ce travail, révision humaine ; Claude mentionné dans la consigne sans usage précis attesté | Conditions du service utilisé, pas une garantie d’originalité/exclusivité ou de droits tiers : https://openai.com/policies/eu-terms-of-use/ et https://www.anthropic.com/legal/consumer-terms |
| Outils simplement liés dans le catalogue | Liens et descriptions, pas bibliothèques toutes installées | Vérifier la licence de chaque ressource avant copie effective, ne pas confondre prix gratuit et licence ouverte |

## Paquets verrouillés

| Paquet | Version | Licence déclarée | Usage |
| --- | --- | --- | --- |
| `@cloudflare/kv-asset-handler` | 0.5.0 | MIT OR Apache-2.0 | Développement / dépendance transitive |
| `@cloudflare/unenv-preset` | 2.16.2 | MIT OR Apache-2.0 | Développement / dépendance transitive |
| `@cloudflare/workerd-darwin-64` | 1.20261113.1 | Apache-2.0 | Développement / dépendance transitive |
| `@cloudflare/workerd-darwin-arm64` | 1.20261113.1 | Apache-2.0 | Développement / dépendance transitive |
| `@cloudflare/workerd-linux-64` | 1.20261113.1 | Apache-2.0 | Développement / dépendance transitive |
| `@cloudflare/workerd-linux-arm64` | 1.20261113.1 | Apache-2.0 | Développement / dépendance transitive |
| `@cloudflare/workerd-windows-64` | 1.20261113.1 | Apache-2.0 | Développement / dépendance transitive |
| `@cspotcode/source-map-support` | 0.8.1 | MIT | Développement / dépendance transitive |
| `@emnapi/runtime` | 1.11.3 | MIT | Développement / dépendance transitive |
| `@esbuild/aix-ppc64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/android-arm` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/android-arm64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/android-x64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/darwin-arm64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/darwin-x64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/freebsd-arm64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/freebsd-x64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/linux-arm` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/linux-arm64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/linux-ia32` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/linux-loong64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/linux-mips64el` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/linux-ppc64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/linux-riscv64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/linux-s390x` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/linux-x64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/netbsd-arm64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/netbsd-x64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/openbsd-arm64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/openbsd-x64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/openharmony-arm64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/sunos-x64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/win32-arm64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/win32-ia32` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@esbuild/win32-x64` | 0.28.2 | MIT | Développement / dépendance transitive |
| `@img/colour` | 1.1.0 | MIT | Développement / dépendance transitive |
| `@img/sharp-darwin-arm64` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-darwin-x64` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-freebsd-wasm32` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-libvips-darwin-arm64` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-libvips-darwin-x64` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-libvips-linux-arm` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-libvips-linux-arm64` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-libvips-linux-ppc64` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-libvips-linux-riscv64` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-libvips-linux-s390x` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-libvips-linux-x64` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-libvips-linuxmusl-arm64` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-libvips-linuxmusl-x64` | 1.3.4 | LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-linux-arm` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-linux-arm64` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-linux-ppc64` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-linux-riscv64` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-linux-s390x` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-linux-x64` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-linuxmusl-arm64` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-linuxmusl-x64` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-wasm32` | 0.35.5 | Apache-2.0 AND LGPL-3.0-or-later AND MIT | Développement / dépendance transitive |
| `@img/sharp-webcontainers-wasm32` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `@img/sharp-win32-arm64` | 0.35.5 | Apache-2.0 AND LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-win32-ia32` | 0.35.5 | Apache-2.0 AND LGPL-3.0-or-later | Développement / dépendance transitive |
| `@img/sharp-win32-x64` | 0.35.5 | Apache-2.0 AND LGPL-3.0-or-later | Développement / dépendance transitive |
| `@jridgewell/resolve-uri` | 3.1.3 | MIT | Développement / dépendance transitive |
| `@jridgewell/sourcemap-codec` | 1.6.0 | MIT | Développement / dépendance transitive |
| `@jridgewell/trace-mapping` | 0.3.9 | MIT | Développement / dépendance transitive |
| `@poppinss/colors` | 4.1.6 | MIT | Développement / dépendance transitive |
| `@poppinss/dumper` | 0.6.5 | MIT | Développement / dépendance transitive |
| `@poppinss/exception` | 1.2.3 | MIT | Développement / dépendance transitive |
| `@sindresorhus/is` | 7.2.0 | MIT | Développement / dépendance transitive |
| `@speed-highlight/core` | 1.2.24 | CC0-1.0 | Développement / dépendance transitive |
| `blake3-wasm` | 2.1.5 | MIT | Développement / dépendance transitive |
| `cookie` | 1.1.1 | MIT | Développement / dépendance transitive |
| `detect-libc` | 2.1.2 | Apache-2.0 | Développement / dépendance transitive |
| `error-stack-parser-es` | 1.0.5 | MIT | Développement / dépendance transitive |
| `esbuild` | 0.28.2 | MIT | Développement / dépendance transitive |
| `fsevents` | 2.3.3 | MIT | Développement / dépendance transitive |
| `jose` | 6.2.18 | MIT | Exécution Worker |
| `kleur` | 4.1.5 | MIT | Développement / dépendance transitive |
| `miniflare` | 5.20261113.0-beta | MIT | Développement / dépendance transitive |
| `path-to-regexp` | 6.3.0 | MIT | Développement / dépendance transitive |
| `pathe` | 2.0.3 | MIT | Développement / dépendance transitive |
| `semver` | 7.8.6 | ISC | Développement / dépendance transitive |
| `sharp` | 0.35.5 | Apache-2.0 | Développement / dépendance transitive |
| `supports-color` | 10.2.2 | MIT | Développement / dépendance transitive |
| `tslib` | 2.9.1 | 0BSD | Développement / dépendance transitive |
| `undici` | 7.30.1 | MIT | Développement / dépendance transitive |
| `unenv` | 2.0.0-rc.24 | MIT | Développement / dépendance transitive |
| `workerd` | 1.20261113.1 | Apache-2.0 | Développement / dépendance transitive |
| `wrangler` | 4.162.0 | MIT OR Apache-2.0 | Développement / dépendance transitive |
| `ws` | 8.21.0 | MIT | Développement / dépendance transitive |
| `youch` | 4.1.0-beta.10 | MIT | Développement / dépendance transitive |
| `youch-core` | 0.3.3 | MIT | Développement / dépendance transitive |

## Preuves et limites

- jose 6.2.18 : texte MIT local comparé à https://raw.githubusercontent.com/panva/jose/v6.2.18/LICENSE.md ; copie intégrale dans THIRD-PARTY-NOTICES.txt.
- Wrangler : https://github.com/cloudflare/workers-sdk/blob/main/LICENSE-MIT et LICENSE-APACHE, plus les notices de ses dépendances installées. L’inventaire ne remplace pas ces textes.
- libvips : https://github.com/libvips/libvips/blob/master/COPYING ; sharp : https://sharp.pixelplumbing.com/ et licences des variantes verrouillées.
- Robots : https://developers.openai.com/api/docs/bots ; https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler ; https://developers.google.com/crawling/docs/google-extended ; https://commoncrawl.org/ccbot.
- Bloc de refus GPTBot, ClaudeBot, CCBot, Google-Extended dans robots.txt, avec recherche conservée. Ce n’est ni une garantie contre tous les collecteurs ni une suppression rétroactive. La portée du miroir GitHub Pages est explicitée dans Readme.md.

L’ancien brouillon PR nº25 n’est pas à fusionner : cette version préserve les changements des séances suivantes et actualise l’inventaire et les règles SEO.
