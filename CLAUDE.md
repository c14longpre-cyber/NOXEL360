# NOXEL360 — Assistants Claude Code

Plateforme modulaire NOXEL (noxel360.com). Ce fichier définit les 3 assistants spécialisés qui testent, relisent et rédigent pour le dépôt.

## Structure du projet

```
noxel360/
├── backend/            Node.js + Express + TypeScript sur Railway (noxel360-production-aa57.up.railway.app)
│   └── src/
│       ├── server.ts   Point d'entrée (CORS credentials: true) ; /api/seo/* redirige vers noxelseo.com
│       ├── auth/       Contrôleur, sessions, cookies + providers/ (Google, Apple, Microsoft, GitHub, Facebook, LinkedIn, TikTok)
│       ├── db/         pool.ts : Postgres (DATABASE_URL), schéma créé au démarrage
│       └── utils/      http.ts (HttpError, asyncRoute, errorHandler)
├── frontend/           React 18 + Vite + TypeScript + Tailwind 4 sur Vercel (noxel360.com)
│   ├── src/
│   │   ├── App.tsx, pages/, app/ (host, modules, pages), nexus/
│   │   ├── app/modules/useModulesIndex.ts   SOURCE DE VÉRITÉ des modules affichés
│   │   ├── auth/       AuthStore, NoxelAccessModal, OAuthCallbackPage
│   │   ├── i18n/       languageCatalog.ts (230+ langues), locales/*.ts, translate.ts
│   │   └── language/   LanguageStore.tsx (RTL auto)
│   ├── public/learn/   Pages éducatives statiques (~150 fichiers + dossiers de langue)
│   ├── public/pricing/ Page d'offre déployée (noxel360.com/pricing) : modules live + teaser Spectra, sans prix
│   ├── public/404.html Vraie page 404 (servie par Vercel pour toute adresse inconnue)
│   ├── vercel.json     Configuration Vercel EN SERVICE (le projet Vercel a frontend/ comme racine)
│   ├── scripts/        validate-locales.cjs, build-learn-hreflang.mjs, build-sitemap.mjs, CSV d'inventaire i18n
│   └── test/           npm test : canonical/hreflang/sitemaps à jour, rewrites, images de partage
├── noxel-library/      Sous-projet bibliothèque
```

## Modules (`frontend/src/app/modules/useModulesIndex.ts`)

NOXEL360 compte cinq modules (NOXEL MARKETING ajouté le 27 novembre 2026, décision de Christian) :

| Clé | Nom | Destination | Statut |
|-----|-----|-------------|--------|
| seo | NOXEL SEO | https://noxelseo.com (produit externe) | ready |
| forge | NOXEL FORGE | https://noxelforge.com (produit externe) | ready |
| nexus | NOXEL NEXUS | `/nexus` (seul module interne) | core |
| spectra | NOXEL SPECTRA | https://noxelspectra.com | ready (images et vidéo en ligne) |
| marketing | NOXEL MARKETING | https://noxelmarketing.com (produit externe) | ready (plan marketing de 30 jours ; bêta terminée le 25 déc. 2026, gratuit pour commencer avec Bronze, forfaits payants sur noxelmarketing.com depuis le 26 déc. 2026). Les styles de pastille BETA (`nx-badge--beta` / `pill--beta` / `.badge.beta`) restent pour un futur module en bêta. |

Prix : chaque module garde ses prix et paliers sur son propre site (noxelseo.com, noxelforge.com). NOXEL360 n'affiche aucun prix ; Nexus est inclus avec le compte, Spectra est gratuit pour commencer (Bronze sans compte), ses forfaits payants sont sur noxelspectra.com. MARKETING est gratuit pour commencer (Bronze, avec compte), ses forfaits payants sont sur noxelmarketing.com.

**Modules abandonnés** : Core, MAESTRO, ATLAS, LINKS, SERP, VITALS, OPTIMA (webp), FLOW, MORPH, ainsi qu'Analytics, CRM et Social. Ce sont des idées écartées en cours de route. Ne pas les réintroduire, ni dans le code, ni dans les textes, ni dans les dictionnaires, sans demande explicite de l'utilisateur. Leurs traces restantes (`frontend/src/modules/nexus/*.md`, champ `morphProfile` du compte) sont connues et volontairement laissées en place pour l'instant.

## Règles critiques

1. **Modules et prix** : seuls SEO, Forge, Nexus, Spectra et Marketing existent. Le dashboard, la navigation et la page `frontend/public/pricing/` ne doivent mentionner qu'eux. Ne jamais inventer un prix : les prix vivent sur le site de chaque module.
2. **Fichiers .js compilés à côté des .ts** (frontend/src, i18n/locales) : modifier le `.ts` seulement, puis vérifier qu'un `.js` périmé ne masque pas le changement à l'import. Ne jamais éditer uniquement le `.js`.
3. **i18n** : `FULLY_TRANSLATED_CODES` (languageCatalog.ts) liste les langues complètes (26 aujourd'hui). Ajouter une langue = `locales/XX.ts` + entrée dans `translate.ts` + code dans `FULLY_TRANSLATED_CODES`. Clés identiques à `en.ts`.
4. **Langues autochtones** : jamais de traduction automatique publiée. Seuls des locuteurs natifs ou traducteurs approuvés par la communauté (voir CONTRIBUTING_LANGUAGES.md).
5. **Couleurs officielles** : vert #3ddc84, violet #A855F7. L'ancien vert #3cde6a (et `rgba(60,222,106,…)`) a été remplacé partout ; il ne doit pas revenir.
6. **vercel.json** : seul `frontend/vercel.json` est lu (racine du projet Vercel = frontend/). Le site appelle l'API directement sur https://api.noxel360.com (`VITE_API_URL`), pas de proxy /api. Les rewrites vers index.html ne listent que les routes de App.tsx (/dashboard, /nexus, /privacy, /terms, /app/*, /auth/*) : pas de catch-all, une adresse inconnue répond 404 (public/404.html). Nouvelle route React = l'ajouter aux rewrites. `/dashboard` et `/nexus` ont leur propre page (`scripts/route-pages.mjs`, lancé après `vite build` : titre, canonique, og:*, fil d'Ariane et texte de secours propres, réécriture vers `/dashboard.html` / `/nexus.html`, listées dans sitemap-core ; `/nexus` seulement quand `NEXUS_ENABLED` vaut true, voir `ROUTE_FLAGS` dans build-sitemap.mjs) ; une nouvelle route indexable s'y ajoute.
7. **Contrat API** : réponses `{ ok: boolean, ... , error?: string }`. Codes 400 / 401 / 403 / 500 cohérents.
8. **CORS** : géré uniquement par `server.ts` (liste blanche `allowedOrigins` + `credentials: true`). Ne jamais ajouter d'en-tête `Access-Control-Allow-Origin` dans `vercel.json` : un `*` est incompatible avec les cookies de session.
9. **Routes actives** : seules les routes montées dans `server.ts` existent en production : `/health`, `/api/health` et `/api/auth/*` (dont `PATCH /api/auth/preferences`, langue et région NOXEL NEXUS gardées avec le compte : colonnes `users.preferred_language` / `preferred_region`, ajoutées vides par `ensureSchema`). `/api/seo/*` n'est qu'une redirection 301 vers https://noxelseo.com : NOXEL360 n'a plus de moteur SEO interne, ne pas en recréer un. Un fichier de route non monté est du code mort : ne pas le présenter comme fonctionnel.
10. **Comptes et sessions** : stockés dans Postgres (`backend/src/db/pool.ts`, `DATABASE_URL`). En production, `DATABASE_URL` doit toujours être définie : sans elle, tout est perdu au redémarrage. Les jetons OAuth (`accessToken`, `refreshToken`) et le profil brut ne sont jamais stockés (`userIdentity.repo.ts` les met à null, `ensureSchema` vide les anciens). Une session expire 7 jours après sa création, comme son cookie (`SESSION_MAX_AGE_MS`). Un e-mail non garanti par le fournisseur (Microsoft, Facebook, TikTok) est gardé mais `email_verified = false` : il ne sert jamais à retrouver un compte existant. Routes /api/auth/* limitées par adresse IP (`middleware/authLimiter.ts`). Fournisseurs de la fenêtre de connexion (`NoxelAccessModal`, et son .js) : Google, Microsoft, LinkedIn, GitHub ; Facebook retiré le 14 novembre 2026 (tuile, carte des comptes liés et `provider.registry.ts`), TikTok retiré de la fenêtre (jamais de « bientôt »). Tests : `npm test` dans backend/.
11. **Comptes des modules** : NOXEL SEO et NOXEL FORGE ont leur propre connexion et leurs propres forfaits sur leur site ; le compte NOXEL360 couvre le tableau de bord, NOXEL NEXUS et Learn. Ne jamais écrire « un seul compte / une seule connexion pour tous les modules » tant que ce n'est pas vrai dans le code.
12. **Page Compte** (`app/pages/AccountPage.tsx`) : n'affiche que la session réelle (`/api/auth/session`). Jamais de compte de démonstration, de palier ou de facturation à la place.
13. **Pages Learn et sitemaps** : `npm run seo:pages` (frontend/) régénère canonical + hreflang des pages Learn (chaque page traduite est sa propre canonical ; seules les versions présentes sur le disque sont listées) puis les sitemaps (index sitemap.xml → sitemap-core, sitemap-learn, sitemap-learn-i18n). Ne jamais les écrire à la main ; `npm test` échoue s'ils sont périmés.
14. **Look commun NOXEL Shell 1.3** : `src/noxel-shell.css` (copie servie aussi en `public/noxel-shell.css` pour les pages statiques) est copié à l'identique dans noxelforge et noxelspectra ; modèle NOXEL SEO. En-tête unique `components/NoxelTopbar.tsx` (logo · menu · langue · compte) sur toutes les pages React ; pied de page `components/Footer.tsx` (même fichier que Forge ; la vitrine SPECTRA utilise le pied de page statique `.nx-foot`). Noms des modules toujours en majuscules : NOXEL360, NOXEL SEO, NOXEL FORGE, NOXEL NEXUS, NOXEL SPECTRA. Shell 1.1 (13 novembre 2026) : même barre du haut sur les 4 sites, NOXEL SEO compris ; logo dans un carré de 150 × 150 px à 100 % de zoom (`.nx-bar__logo`, mobile 46 px) ; barre non collante (166 px). `.noxel-body` (index.css) tient compte de cette hauteur. Shell 1.2.1 : textes discrets à 62 % de blanc (contraste 4,5:1). Shell 1.3 (14 novembre 2026) : recherche « app ou guides » dans la barre du haut, entre le personnage et les pastilles, comme NOXEL SEO : `nx-search.js` (NOXEL Search, copié à l'identique dans les 3 dépôts, sans appel extérieur, index téléchargé au premier usage) et `.nx-search` dans noxel-shell.css ; index propre à chaque site dans `search-index.json`. NOXEL360 : `scripts/build-search-index.mjs` (pages de l'app + guides Learn anglais et leur version française), lancé par `npm run seo:pages`, vérifié par `npm test` ; composant `components/NxSearch.tsx` (et son .js) dans `NoxelTopbar` ; pages statiques pricing et team : `<div class="nx-search" data-nx-search data-lang="en">` + `/nx-search.js` (copie de `src/nx-search.js`). Shell 1.2 : NX360 (`public/nx360-header.webp`, `.nx-bar__mascot`) dans la barre du haut, avant les pastilles de droite (en-tête React et pages statiques pricing/team), caché sous 1100 px, comme Noxel (SEO), Alfred (FORGE) et Chroma (SPECTRA).
15. **Page « The NOXEL team »** : `public/team/index.html` (statique, anglais, /team/), grande bannière (`public/team/noxel-team-*.webp`) et une carte par personnage : Alfred (NOXEL FORGE), Noxel et Jordan Roastme (NOXEL SEO), NX360 (NOXEL360), Chroma (NOXEL SPECTRA). Lien « Team » (`landing.nav.team`, dans tous les locales/*.ts et leur .js) dans l'en-tête React, la page de prix et les pieds de page statiques. Nivo (assistant de support de tous les sites) a aussi sa carte, avec son portrait `public/team/nivo.webp` (depuis le 18 déc. 2026), et Echo (NOXEL MARKETING, la stratège marketing, `public/team/echo.webp`, texte prudent : MARKETING est en bêta) a la sienne entre IRIS et Nivo. Nouveau personnage = nouvelle carte ici. Barre du haut des pages Équipe : recherche, choix de langue FR/EN statique (`details.nx-lang-static`, garde le choix dans `noxel.language`) et pastille Compte ; si les liens touchent la droite, un petit script cache NX360, puis la recherche, puis le nom de la langue (classes `nx-fit-1/2/3`), car le français prend plus de place.
16. **Nivo** (assistant de support) : `components/NivoChat.tsx` + `nivo.css` (Nivo 1.2 : son avatar `public/nivo-avatar.webp`, 128 px, même fichier dans les 5 dépôts) (copies identiques de NOXEL SEO, avec leur .js), monté par `components/SiteNivo.tsx` dans App ; il appelle l'API de NOXEL SEO (`site: "360"`, faits dans noxelseo `backend/src/support/knowledge.ts`), d'où `noxelseo-production.up.railway.app` dans le connect-src de vercel.json.
17. **Blogue et vlog** (pages statiques, hors React) : `public/blog/` (français) et `public/blog/en/` (anglais, mêmes articles, liés par hreflang et un lien « Read in English » / « Lire en français »). Vlog : `public/vlog/` (fr) et `public/vlog/en/` (en). Pour ajouter une vidéo, ajouter une entrée dans `vlog/videos.json` ou `vlog/en/videos.json` (`episode`, `youtube` = lien YouTube complet ou identifiant de 11 caractères, `date` AAAA-MM-JJ, `title`, `description`, `article` facultatif) ; la page les affiche du plus récent au plus ancien. Le lecteur YouTube (youtube-nocookie) ne se charge qu'au clic, d'où `https://www.youtube-nocookie.com` dans le frame-src de vercel.json. Série de Shorts « Ton site, étape par étape » (23 épisodes, en français) : onglet à part, `public/vlog/shorts/` (fr) et `public/vlog/en/shorts/` (page anglaise, vidéos en français), reliés aux pages vlog par la barre d'onglets `.tabs`. Les deux pages lisent un seul fichier, `vlog/shorts/episodes.json` : un épisode par ligne, il suffit d'y coller le lien YouTube dans `youtube` ; il s'affiche à sa `date` à l'heure `sortie` (12 h, heure de l'Est), sinon il reste « à venir ». Affiches faites sur le site (numéro + personnage de `public/team/<personnage>.webp`), aucune image ni appel YouTube avant le clic. Jamais l'image de Jordan avec l'ancien chapeau de cuisinier.

## Assistants

Chaque assistant est une skill dans `.claude/skills/` et s'invoque par `/nom` (ordinateur ou téléphone).

### 🧪 `/testeur-360` — Tests et validation
Lecture du code, build, type-check, appels API locaux. Aucun déploiement, aucun commit.
Vérifie : build frontend/backend, API backend, auth OAuth, cohérence des modules, i18n, routes, vercel.json.

### 🔍 `/relecteur-360` — Revue de code et corrections
Lecture et écriture. Corrige les erreurs de type, imports, contrats API, mentions de modules abandonnés, couleurs. Commit seulement avec l'approbation de l'utilisateur.

### ✍️ `/redacteur-360` — Rédaction et localisation
Textes UI français/anglais, pages `learn/`, page de prix `public/pricing/`, dictionnaires `locales/*.ts`, voix de marque NOXEL.

## Commandes utiles

```bash
npm run install:all          # Installe racine + frontend + backend
npm run backend:dev          # Backend → http://localhost:4000
npm run dev                  # Frontend → http://localhost:5173
npm run build                # tsc && vite build (frontend)
npm --prefix backend run build   # tsc backend
(cd frontend && node scripts/validate-locales.cjs)   # Contrôle des dictionnaires (à lancer depuis frontend/)
```

## Workflow Git

- Les assistants travaillent sur une branche, jamais directement sur `main`.
- L'utilisateur relit les commits avant la mise en production.
- Déploiement : push sur GitHub → Vercel (frontend) et Railway (backend) se déploient automatiquement.

## Consentement cookies — NOXEL Consent 1.6.0 (commun aux sites NOXEL)

- **Fichiers** : `frontend/public/consent/` (`noxel-consent.js`, `noxel-consent.css`, `sites.js`), chargés dans le `<head>` AVANT tout outil facultatif. Le même moteur est copié à l'identique dans noxel360, noxelseo, noxelforge et noxelspectra : toute modification se fait partout, version incrémentée dans l'en-tête du fichier.
- **Tout traceur passe par le kit** : script facultatif écrit `<script type="text/plain" data-consent="analytics|marketing|preferences" data-src="…">`, SDK démarré par `NoxelConsent.register()` ou rendu seulement si `NoxelConsent.has(catégorie)` (hook `src/components/consent/useNoxelConsent.ts`). Jamais de GTM, gtag, pixel, `<noscript>` de suivi ou widget tiers actif en direct. Déclarer l'outil dans `providers` et, pour un composant React, sa catégorie dans `enabledCategories`.
- **Vercel Web Analytics** (28 nov. 2026) : `components/consent/ConsentedAnalytics.tsx` (copie de NOXEL SPECTRA) monté dans `main.tsx`, `<Analytics />` de `@vercel/analytics/react` rendu seulement avec le consentement « analytics ». À activer dans le projet Vercel (onglet Analytics). Politique de confidentialité et `policyVersion` mises à jour (sites.js 1.6.1). Le `.js` compilé est à côté du `.tsx`, comme le reste.
- **Mémoire entre les sites** : le choix voyage dans les liens vers les autres sites NOXEL (`#nxc=…`, sans identifiant, accepté seulement si la page d'origine est un site NOXEL). Donc **pas de `noreferrer`** sur un lien vers noxel360.com, noxelseo.com, noxelforge.com ou noxelspectra.com (`rel="noopener"` suffit) ; pour `window.open`, passer l'adresse par `NoxelConsent.relayUrl(url)`.
- **Politique** : noxelforge.com pointe vers `/policies/privacy.html` (frontend/public/policies/ de Forge) ; noxelspectra.com et app.noxelspectra.com pointent vers la politique de la vitrine (`https://www.noxelspectra.com/#confidentialite`). Changer d'outil ou de finalité = incrémenter `policyVersion` du site dans `sites.js`.
- **Look** (1.2.0) : charte NOXEL (fond #1a1a1a, textes #f5f5f5/#888, vert #3ddc84, violet #A855F7) et boutons HUD (dessins `cancel`, `ok`, `apply-filters`, `save-recipe`, `remove-image`, `protect` copiés tels quels de hud-data.ts du kit HUD de Spectra, intégrés au moteur).
- **Petite bannière à l'arrivée** (1.6.0, `openOnArrival: false` dans `sites.js`) : tant qu'aucun choix n'existe, une petite bannière en bas à gauche (une phrase, lien Confidentialité) propose Refuser / Accepter, de même taille et même style, et Personnaliser, qui ouvre la fenêtre de préférences complète. La croix = continuer sans accepter. `openOnArrival: true` rouvrirait la grande fenêtre (1.4.0). Catégories et outils du réseau définis une seule fois dans `NOXEL_CONSENT_NETWORK` (`sites.js`) — ne pas redéclarer de `providers` dans les pages. « Fermer sans modifier » (ou Échap) = continuer sans accepter. Interface en `translate="no"` (déjà fr/en).
- **Chargement** : `sites.js` puis `noxel-consent.js` sont en `defer` dans `index.html` et les pages statiques (pricing, team) : ordre conservé, aucun script bloquant dans `<head>`. Le grand sélecteur de langue (`LanguageModal`, carte du monde, 85 ko) est chargé à l'ouverture (`lazy` dans HeaderLanguage .tsx et .js).
- **Textes bilingues** (1.5.0) : dans `sites.js`, `siteName`, `privacyUrl` et le `name` / `purpose` de chaque outil acceptent une chaîne ou `{ fr, en }` ; la fenêtre affiche la langue du visiteur. Tout nouvel outil déclaré reçoit ses deux textes.
- Le kit (README, tests `core`, `relay`, `consent`) et le plan d'exécution sont la référence ; le kit ne gère que fr/en.

## Fenêtre de connexion commune

- **NOXEL Login 1.0** : `frontend/src/noxel-login.css` est copié à l'identique dans noxelseo, noxelforge, noxel360 et noxelspectra (modèle : la fenêtre de NOXEL FORGE). Ici, `auth/NoxelAccessModal.tsx` (et son .js) l'utilise : titre « Access NOXEL360 », tuiles Google, Microsoft, LinkedIn et GitHub avec leurs vrais logos (seulement les fournisseurs qui fonctionnent, jamais de « bientôt »), Échap ferme la fenêtre. Toute modification du fichier CSS se fait partout, version incrémentée dans son en-tête.

## NOXEL NEXUS (caché, `NEXUS_ENABLED = false`)

- **Onglets** de `/nexus` (`pages/NexusPage.tsx`, panneaux dans `pages/nexus/`) : « Diagnostic international » (par défaut, ancre `#bilingual`), « Simulateur de visiteur » (`#simulator`), « Profil international » (`#profile`), « Marchés », « Fêtes et congés », « Langues et pays » (l'ancien sélecteur) et « Formats » (moteur de région branché : `region/useRegionFormat.ts`, utilisé aussi par la page Compte). L'onglet s'ouvre par l'ancre (`/nexus#formats`, `#markets`, `#holidays`, `#languages`).
- **Diagnostic international (rapport v2)** : `POST /api/nexus/bilingual-check { url }` (backend `src/nexus/`, monté avant le CORS général : appelable sans témoin depuis les sites NOXEL de `NEXUS_PUBLIC_ORIGINS`, ex. NOXEL SEO) lit au plus 12 pages publiques du site (pas de dépendance, `safeFetch.ts` refuse réseaux privés, boucle locale, ports autres que 80/443, revérifie chaque redirection, s'arrête sur boucle ou plus de 5 redirections ; 10 analyses par 15 min par IP). Vérifie codes HTTP, redirections et chaînes, robots.txt (`robots.ts`), sitemap et ses hreflang (`sitemap.ts`), en-tête HTTP `Link`, noindex, canonical contre hreflang, codes hreflang (`hreflangCodes.ts`), langue déclarée contre langue détectée, pages sans version FR/EN, texte anglais sur page française. Chaque problème vient du catalogue `issues.ts` : niveau `critical | important | improvement | info`, problème, pourquoi, correction, exemple de code (FR/EN). Nouveau contrôle = nouvelle entrée dans `issues.ts` + test dans `test/nexus.test.mjs`. Présenté comme une aide, jamais comme un avis juridique.
- **Diagnostic v3 (rapport version 3)** : `backend/src/nexus/localize.ts` (pur) ajoute le contenu non localisé (`localizationFindings` : USD sur page canadienne, prix à l'anglaise sur page française, dates ambiguës, unités impériales, mots de France sur page québécoise, numéro d'un autre pays ; marché de la page par `pageMarket` : région de lang, sinon .ca/.fr/.be), la langue par zone (`sectionsInOtherLanguage` : nav, header, footer, form, main, lues par `scanHtml().sections`), le sélecteur de langue de l'accueil (`switcherFindings` : absent, drapeaux, codes seuls, sans lang/hreflang), le script qui change la langue tout seul (`autoLangScript`), la redirection selon Accept-Language (accueil lu avec un navigateur français puis anglais, `extras.langRedirect`) et `dir="rtl"` manquant. Côté site : `VersionsMap.tsx` (carte des versions, données de `versionsData.ts`).
- **v3 (26 déc. 2026, idées favorites de Christian)** : `pages/nexus/international.ts` (pur, testé par `test/nexus-international.test.mjs`) : `marketMatrix` + `readinessSentence` (matrice des marchés et « NEXUS Ready », montrées sous le diagnostic par `MarketMatrix.tsx`), `internationalProfile` / `profileToMarkdown` / `hreflangTags` (onglet « Profil international », `NexusProfilePanel.tsx` : versions, balises HTML/sitemap/en-tête, formats, ton, règles, pages à créer), `simulateVisitor` / `langSuggestion` (onglet « Simulateur de visiteur », `NexusSimulatorPanel.tsx`). `langSuggestion` doit rester identique à `public/nexus/v1/lang.js` : le test les compare sur une grille de cas. Le dernier rapport du diagnostic est gardé dans `sessionStorage` (`noxel.nexus.lastReport`) pour le simulateur, jamais envoyé. Le simulateur ne charge rien depuis un autre pays (pas de navigateur sans tête ni de proxy : à demander à Christian avant, ça coûte).
- **Export du rapport** (`pages/nexus/reportShare.ts`) : JSON, résumé client, liste de correctifs, lien de partage et PDF. Le lien met le rapport compressé (deflate-raw, base64url) dans l'ancre `#r=` de `https://noxel360.com/nexus/rapport/` (page statique `public/nexus/rapport/index.html`, noindex, sans script externe, rendu en `textContent`), avec une date d'expiration (14 jours) ; rien n'est stocké sur un serveur. PDF = même page avec `?print=1`. Un lien révocable ou un historique gardé en base demanderait une nouvelle table : demander à Christian d'abord. Testé par `test/nexus-report-share.test.mjs`.
- **`src/nexus-core/`** : modules purs sans import (`holidays.ts` fêtes et congés par région + export .ics ; `markets.ts` profils de marché exportés en JSON pour NOXEL MARKETING). Testés par `test/nexus-core.test.mjs` sur le .js produit par tsc. Règles des congés : lois en vigueur fin 2026 (Québec : Vendredi saint OU lundi de Pâques au choix, pas de lendemain de Noël).
- **Province** : `region/subdivision.ts` devine la province canadienne par le fuseau horaire (Québec/Ontario départagés par la langue du navigateur) ; le bouton « Appliquer » de la carte s'en sert (Québec → français).
- **Langue dans le compte** : `account/AccountPreferencesSync.tsx` (monté dans `main.tsx`) applique la langue et la région du compte à la connexion, puis enregistre chaque changement. Les autres sites NOXEL ne la lisent pas tant que la connexion unique n'existe pas.
- **Caché partout** quand `NEXUS_ENABLED` vaut false : menu, plan du site (`build-sitemap.mjs`), recherche du haut (`build-search-index.mjs`), `nexus.html` en noindex et paragraphe NEXUS retiré du texte de secours du tableau de bord (`route-pages.mjs`).
- **Textes** des onglets NEXUS : français ou anglais selon la langue de l'interface (`tr()` de `pages/nexus/ui.tsx`), pas de clés dans les 234 dictionnaires.
- **Service NEXUS commun** (`backend/src/nexus/public.routes.ts`) : `GET /api/nexus/v1/{resolve, countries/:iso2, holidays, holidays.ics, markets}`, lecture seule, sans témoin, monté AVANT le CORS général avec son propre CORS (`NEXUS_PUBLIC_ORIGINS` : les sites NOXEL, `credentials: false`), 120 requêtes/min par IP. Les modules purs viennent de `frontend/src/nexus-core/` : après toute modification, lancer `node backend/scripts/sync-nexus-core.mjs` (copie dans `backend/src/nexus/core/` et `backend/data/nexus-country-languages.json`) ; `npm test` du backend échoue si les copies sont périmées.
- **Script pour les sites clients** : `frontend/public/nexus/v1/lang.js` (servi à https://noxel360.com/nexus/v1/lang.js), propose la bonne langue d'après les hreflang de la page, sans témoin ni appel réseau (refus gardé dans sessionStorage). Options v1.1 (attributs du script) : `data-position` (4 coins), `data-accent`, `data-languages`, `data-default-lang`, `data-detect` (`auto | browser | off`), `data-delay` (max 30 s), `data-mobile="off"`, `data-exclude` (chemins, `*` final) ; `<meta name="nexus-lang" content="off">` ou `<html data-nexus-lang="off">` l'éteint sur une page. Onglet « Pour votre site » : la ligne est fabriquée par `pages/nexus/langSnippet.ts`. Testé par `test/nexus-lang-script.test.mjs`. Ne jamais changer le comportement par défaut d'une option existante : des sites clients chargent ce fichier.

