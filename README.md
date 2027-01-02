# JVI Admin Web

Interface web d'administration de JVI (Journal de Vie Intelligent), l'application de journal personnel présentée aux utilisateurs sous le nom **Griomino**.

Elle permet aux porteurs du projet et à l'équipe technique de surveiller le service, de suivre des métriques agrégées, de publier la politique de confidentialité et de gérer les comptes administrateurs. Elle ne parle qu'à l'API d'administration de [jvi-backend](https://github.com/WKTech-Ltd/jvi-backend) (`/v1/admin/*`).

> **État : en construction.** La connexion, l'invitation, l'écran Administrateurs, demandes à approuver comprises, le journal d'audit, l'écran Confidentialité, publication d'une version comprise, la santé du service, les métriques IA, l'usage et la fidélité sont développés. Il manque la mise en ligne.

## Ce que l'interface ne fait pas

- Elle ne montre **jamais** le texte d'un récit, ni les données ou le consentement d'une personne en particulier : uniquement des agrégats.
- Elle n'offre aucun accès direct à la base de données.
- Elle ne sert pas aux utilisateurs du journal, qui passent par l'application mobile. Un compte utilisateur ne peut pas s'y connecter.

## Écrans prévus

| Écran | Contenu | Route de l'API | Permission |
|---|---|---|---|
| Connexion | Mot de passe puis passkey, première inscription de la passkey, invitation | `/v1/admin/auth/*` | aucune |
| État du service | Neo4j, Redis, files de traitement, modules | `GET /v1/admin/monitoring/status` | `infrastructure:read` |
| Coût de l'IA | Appels, coût et temps par usage, budget du mois | `GET /v1/admin/ai-usage` | `infrastructure:read` |
| Usage | Entrées, utilisateurs actifs, restitutions, export CSV | `GET /v1/admin/privacy/usage` | `usage-metrics:read` |
| Rétention | Retour des utilisateurs à J7 et J30, export CSV | `GET /v1/admin/privacy/retention` | `privacy-metrics:read` |
| Chiffrement | Compteurs agrégés du chiffrement des entrées | `GET /v1/admin/privacy/encryption-status` | `privacy-metrics:read` |
| Politique de confidentialité | Versions publiées, publication d'une nouvelle version | `/v1/admin/privacy/consent-policy` | `privacy-settings:read`, `privacy-policy:publish` |
| Administrateurs | Comptes, invitations, rôles, statuts, demandes à approuver | `/v1/admin/accounts/*` | `admin-accounts:manage` |
| Historique | Actions des administrateurs, vérification d'intégrité | `/v1/admin/audit/*` | `audit:read` |

### Rôles

| Rôle | Accès |
|---|---|
| `operations` | État du service et coût de l'IA |
| `privacy` | Usage, rétention, chiffrement et politique de confidentialité |
| `access_manager` | Tous les écrans |

L'interface masque ce qu'un rôle ne peut pas faire, mais c'est toujours l'API qui autorise ou refuse. Les permissions de chaque rôle sont dans `lib/permissions.ts`, recopiées du backend.

## Règles à respecter dans le code

- **Jetons en mémoire seulement** : ni `localStorage`, ni `sessionStorage`, ni journaux. Le jeton d'accès dure 15 minutes ; la session se ferme après 8 heures d'inactivité, ou 12 heures au total.
- **Un seul renouvellement à la fois** : le jeton de renouvellement change à chaque usage. En présenter un ancien ferme toute la session. `callWithSession` s'en charge : ne jamais appeler `/v1/admin/auth/refresh` ailleurs.
- **Actions sensibles** (comptes, rôles, approbations, publication de la politique) : elles exigent une passkey vérifiée depuis moins de cinq minutes. Toujours les lancer avec `runSensitive` (`lib/identity.ts`) : il redemande la passkey si besoin, et relance l'action **une seule fois** si l'API répond `ADMIN_MFA_REQUIRED`. Un `403` sans ce code est un refus définitif.
- **Publier la politique est immédiat et définitif** : l'écran doit l'annoncer et demander confirmation, avec `ConfirmModal` (`components/ui/confirm-modal.tsx`).
- **Valeurs masquées** : une valeur `suppressed` concerne trop peu de personnes, une valeur `pending` n'est pas encore complète. L'afficher comme telle, jamais comme zéro, avec `MetricValue` (`components/metric-value.tsx`).
- **Chiffre à voir en premier** : `HighlightCard` (`components/ui/highlight-card.tsx`), la carte orange ou violette de la maquette. Garder le texte hors du cercle clair, où il serait moins lisible.
- **États communs** : `LoadingState`, `EmptyState` et `ErrorState` (`components/ui/states.tsx`), les mêmes sur tous les écrans.
- **Pages du panel** : toujours dans `app/(panel)/`. Sans session, `SessionGuard` les retire et envoie à `/connexion`. Il n'empêche pas de lire leur code : les données viennent de l'API, jamais du code de la page.
- **Nouvel écran** : l'ajouter à `lib/screens.ts` avec les permissions des routes qu'il appelle. Le menu, la page « Accès refusé » et la page d'arrivée en découlent. Le `<main>` est déjà dans `PanelShell`.
- **Appels à l'API** : `callWithSession` (`lib/session.ts`) une fois l'admin connecté, il fournit et renouvelle le jeton ; `callApi` (`lib/api.ts`) pour la connexion et l'invitation. Jamais `fetch` directement. Les types des réponses sont dans `lib/api-types.ts`, recopiés du backend : les mettre à jour avec lui.
- **Données d'un écran** : les lire avec `useApi` (`lib/use-api.ts`), qui gère le chargement, l'échec et le retour sur une page gardée, et les afficher avec `ApiContent` (`components/api-content.tsx`). Deux blocs indépendants lisent chacun les leurs : l'échec de l'un laisse l'autre visible. Après une action, appeler son `reload()`. `RefreshedAt` (`components/refreshed-at.tsx`) affiche l'heure de la lecture et le bouton pour relire. `errorText` remplace le message d'échec quand l'écran peut en dire plus.
- **Santé du service** : jamais d'actualisation automatique, l'API note chaque lecture dans l'historique. Une file `down` sans aucun échec n'a pas répondu : ses compteurs à zéro s'affichent « Inconnu ». Sans Neo4j ou sans Redis, la route elle-même répond par une erreur : l'écran l'annonce comme une panne. Une partie ajoutée à `MonitoringStatus` demande son nom dans `service-parts.ts`. Les jauges n'ont pas de pourcentage, contrairement à la maquette : l'API ne compte pas les tâches réussies (`completed` vaut toujours zéro). Elle ne garde pas non plus l'historique des problèmes ni la cause des échecs.
- **Filtres d'un écran** : les garder dans l'adresse, avec `useSearchParams` pour les lire et `window.history.pushState` pour les changer, comme dans `use-audit-events.ts`. Rien ne part avant « Filtrer » : l'API note chaque lecture de l'historique.
- **Actions de l'historique** : leurs noms sont dans `audit-labels.ts`. Une action ajoutée à `AuditAction` demande le sien, sinon la vérification des types échoue ; à l'écran, une action inconnue garde son code.
- **Publier la politique** : `/confidentialite/publier`. Une publication ne s'annule pas : ne jamais l'essayer sur la vraie base. La lancer avec `runSensitive`, après une relecture ; tout échec garde les textes et relit la version en vigueur.
- **Demandes à approuver** : une réponse `approval_required` veut dire que rien n'a encore changé. Ne jamais l'annoncer comme faite : `StatusMessage` a un ton `waiting` pour elle. Les demandes en attente sont sur l'écran Administrateurs : l'API n'en donne que les identifiants, les noms viennent de la liste des comptes, lue seulement s'il y a une demande. Personne ne décide de sa propre demande, ni pour l'approuver ni pour la retirer. L'API répond par le même `409` à plusieurs causes : `approval-requests.ts` donne celles qui sont possibles pour chaque type.
- **Coût de l'IA** : un coût inconnu n'est jamais zéro, l'écran compte ces appels à part. Dès qu'une valeur est masquée, l'API ne détaille plus aucun coût : le total, le budget et les durées restent. `months.ts` ne propose que les mois que l'API accepte ; ses 90 jours sont recopiés de `RETENTION_DAYS` du backend. Une durée est comparée à son seuil sur 95 % des appels, comme dans la recette du pilote. L'API compte en euros : afficher les montants avec `formatFcfa` (`lib/format-number.ts`), qui convertit au taux fixe. La maquette trace les durées heure par heure ; l'API n'en donne que deux par mois (50 % et 95 % des appels), l'écran les montre en barres.
- **Usage** : ne calculer aucun total, il trahirait les valeurs masquées. Un écart (`Trend`) ne compare que deux périodes visibles et voisines. Dans un graphique, une valeur absente est une zone grise, un vrai zéro un trait sur l'axe : la maquette grise aussi le reste de chaque barre, ce qui se confondrait. Les limites de période (53 semaines, ou 13 par jour) sont recopiées de `MAX_USAGE_WEEKS` du backend dans `usage-filters.ts`. Rien ne part avant « Afficher » : l'API note chaque lecture.
- **Fidélité** (rétention) : garder l'intitulé de l'API, qui rappelle que les comptes supprimés n'y sont pas. Un compte est « revenu » s'il a ajouté un récit le 7e jour après l'inscription (ou le 30e), et ce jour-là seulement : ne pas écrire « depuis 7 jours ». Ne calculer aucun taux global, il est dans l'export : les deux cartes violettes montrent le dernier mois mesurable. L'API compte par mois d'inscription, la maquette par semaine.
- **En-têtes de sécurité** : la CSP est dans `proxy.ts`, les autres dans `next.config.ts`. Seuls s'exécutent les scripts du site, et les seuls appels autorisés vont à l'API : une police, une image ou un service venus d'ailleurs seront bloqués sans message à l'écran, regarder la console. La CSP change à chaque requête, donc chaque page est rendue à la demande : ne pas retirer `connection()` de `app/layout.tsx`, ses scripts seraient refusés. Une balise `<style>` ou un `<script>` écrit dans la page sont refusés aussi ; l'attribut `style` est permis.
- **Exports CSV** : `ExportButton` (`components/export-button.tsx`), qui envoie le jeton dans l'en-tête ; un simple lien serait refusé. Lire la réponse avec l'option `file` de `callApi` : un passage par du texte perdrait le BOM, et Excel abîmerait les accents.
- **Erreurs** : tout échec est une `ApiError`. Afficher son `message`, en français. Pour choisir quoi faire, se fier à `status` et à `code`, jamais aux textes de l'API (`details`).

## Démarrage

Prérequis : Node.js 24.15 ou plus (version 24, voir `.nvmrc`) et [gitleaks](https://github.com/gitleaks/gitleaks), utilisé par le hook de commit.

```bash
nvm use
npm ci
cp .env.example .env.local
npm run dev -- -p 5173
```

L'interface répond sur <http://localhost:5173>. Le port 5173 évite un conflit avec le backend, qui utilise le 3000.

### Se brancher sur le backend local

Ce projet lit une seule variable, `NEXT_PUBLIC_API_URL` : l'adresse de l'API, sans chemin (`http://localhost:3000` en local). Next.js la recopie dans le JavaScript et dans la CSP au moment du build : la changer demande un nouveau build, et elle ne doit contenir aucun secret.

Côté backend, dans `.env.development` :

```bash
CORS_ORIGIN=http://localhost:5173
ADMIN_WEBAUTHN_ORIGIN=http://localhost:5173
ADMIN_WEBAUTHN_RP_ID=localhost
```

L'origine doit être exacte, port compris, sinon la passkey est refusée. Il faut aussi les deux secrets admin et un premier compte : voir [Authentification de l'administration](https://github.com/WKTech-Ltd/jvi-backend/blob/develop/docs/admin-authentication.md).

## Mise en ligne

Hébergeur : **Vercel**. Chaque page est rendue à la demande, la CSP portant un nonce par requête : un hébergement de fichiers ne convient pas. Le build utilise Node 24, fixé par `engines.node` dans `package.json`, car Vercel ne lit pas `.nvmrc`.

L'adresse exacte du panel n'est pas écrite ici, ce dépôt étant public : elle se lit chez l'hébergeur.

### Variables à poser

| Où | Variable | Valeur |
|---|---|---|
| Hébergeur du panel | `NEXT_PUBLIC_API_URL` | Adresse de l'API, sans chemin |
| API (Render) | `ADMIN_WEBAUTHN_ORIGIN` | Origine exacte du panel, en HTTPS |
| API (Render) | `ADMIN_WEBAUTHN_RP_ID` | Son nom d'hôte, sans protocole ni port |
| API (Render) | `CORS_ORIGIN` | La même origine ; plusieurs se séparent par des virgules |

`NEXT_PUBLIC_API_URL` est recopiée dans le JavaScript et dans la CSP au moment du build : la changer demande un nouveau déploiement, pas un simple redémarrage. Côté API, Render ignore une variable `sync: false` ajoutée après la création du service : la poser à la main.

### Changer d'adresse coupe les accès

Une passkey est liée au nom d'hôte du panel, et l'API n'en accepte qu'un à la fois (`ADMIN_WEBAUTHN_ORIGIN` est une seule origine). Après un changement d'adresse, plus personne ne se connecte, et une passkey ne se rattrape pas : le compte est à recréer. Le compte de départ n'aggrave pas seulement les choses : il ne se crée qu'une fois. `admin:bootstrap` pose un nœud `AdminBootstrap {id: 'initial'}`, dont l'identifiant est unique (migration V21), et ne renouvelle son jeton que tant que la passkey n'est pas enregistrée. Enregistrer une passkey sur une adresse provisoire consomme donc l'unique compte de départ : après un changement d'adresse, plus personne ne se connecte ni n'invite, et il faut retirer ce compte et ce nœud en base pour recommencer.

Donc sur une adresse provisoire, s'en tenir à ce qui ne demande pas de compte, et ne créer le premier compte qu'une fois l'adresse définitive en place.

### Déployer

1. `develop` à jour, CI verte : déployer depuis `develop`, jamais depuis une branche de travail.
2. Contrôler l'en-tête `content-security-policy` de la page de connexion : un `nonce-…` différent à chaque requête, et l'adresse de l'API dans `connect-src`.
3. Vérifier la connexion par passkey, puis qu'une autre origine est bien refusée par l'API.

### Retour en arrière

Remettre en production le déploiement précédent (« Instant Rollback » dans Vercel) : rien n'est rebâti, donc son `NEXT_PUBLIC_API_URL` revient avec lui. Ce retour ne touche ni l'API, ni les comptes, ni les passkeys.

## Organisation du code

D'après le guide [Project structure](https://nextjs.org/docs/app/getting-started/project-structure) de Next.js : `app/` sert au routage, le code partagé vit à la racine.

| Dossier | Contenu |
|---|---|
| `app/` | Routes : `page.tsx`, `layout.tsx`, `error.tsx`… |
| `app/(panel)/` | Pages réservées aux admins connectés. Le nom n'apparaît pas dans l'adresse |
| `app/<route>/_components/` | Composants utilisés par cette seule route |
| `components/ui/` | Briques visuelles, sans rien de propre à JVI |
| `components/` | Composants partagés qui connaissent l'API (rôles, métriques) |
| `lib/` | Fonctions sans affichage : appels à l'API, session, formats |
| `__tests__/` | Tests unitaires |
| `e2e/` | Tests des parcours, dans un vrai navigateur |

Fichiers en `kebab-case`, composants en `PascalCase`, exports nommés sauf pour les fichiers spéciaux de Next.js. `'use client'` se place au point d'entrée (l'écran), pas dans chaque composant.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm start` | Sert le build de production |
| `npm run lint` | ESLint |
| `npm run format` | Met en forme le code avec Prettier |
| `npm run format:check` | Vérifie la mise en forme sans rien modifier |
| `npm run typecheck` | Génère les types des routes, puis vérifie TypeScript |
| `npm test` | Tests unitaires (Vitest) |
| `npm run test:watch` | Tests relancés à chaque modification |
| `npm run test:e2e` | Tests des parcours (Playwright), sur un build de production |

## Tests des parcours

`npm run test:e2e` fait un build, le sert sur le port 5174, puis joue dans Chrome la connexion, l'invitation, une action sensible, la publication d'une version et le menu de chaque rôle. Chrome doit être installé. Ces tests ne sont pas dans le hook de commit : ils durent environ une minute.

- **Aucun serveur** : `e2e/fake-api.ts` répond à la place de l'API, avec les données inventées de `e2e/data.ts`. Un appel sans réponse prévue fait échouer le test. Le build garde cette fausse adresse : relancer `npm run build` avant `npm start`.
- **Passkey** : `e2e/device.ts` branche l'authentificateur virtuel de Chromium. Le navigateur applique donc nos en-têtes de sécurité, et toute erreur en console fait échouer le test.
- **Écrans quittés** : Next.js les garde, cachés, dans la page. Utiliser `getByRole`, qui les ignore, ou `.filter({ visible: true })`.
- **Accessibilité** : axe contrôle chaque écran de `lib/screens.ts`. Un nouvel écran l'est donc aussi : ajouter ses lectures à `e2e/data.ts` et sa ligne à `e2e/menu.spec.ts`. Seule exception, le texte blanc sur l'orange de la maquette (3,3:1 au lieu de 4,5:1).
- **Un échec** : `npx playwright show-trace <trace.zip>` le rejoue étape par étape. La trace est dans `test-results/`, ou jointe au job `e2e` en CI.

## Technologies

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, Lucide (icônes), Vitest et Testing Library, Playwright et axe.

Cette version de Next.js diffère des précédentes : lire le guide concerné dans `node_modules/next/dist/docs/` avant d'écrire du code.

## Contribuer

Mêmes règles que le backend :

- `develop` est la branche d'intégration, `main` ne reçoit que les versions. Pas de commit direct sur l'une ou l'autre.
- Les branches de travail s'appellent `type/<n>-slug` (exemple : `feat/3-connexion`), partent de `develop` et y reviennent par PR.
- Les messages suivent les [Conventional Commits](https://www.conventionalcommits.org/), en minuscules (exemple : `feat(auth): ajouter la connexion par passkey`).

À chaque commit, husky lance gitleaks, le lint, la vérification du formatage et les tests, puis contrôle le message.

**CI** (`.github/workflows/ci.yml`), sur chaque PR et chaque push vers `develop` et `main` :

| Job | Vérifie |
|---|---|
| `quality` | Lint, formatage, types, tests |
| `build` | Build de production |
| `e2e` | Parcours dans Chrome et accessibilité de chaque écran, API simulée |
| `security` | Secrets dans l'historique (gitleaks), vulnérabilités `high` et `critical` des dépendances de production |

## Documentation liée

Dans le dépôt [jvi-backend](https://github.com/WKTech-Ltd/jvi-backend) :

- [Authentification de l'administration](https://github.com/WKTech-Ltd/jvi-backend/blob/develop/docs/admin-authentication.md) : comptes, sessions, rôles, historique
- [Conventions de l'API](https://github.com/WKTech-Ltd/jvi-backend/blob/develop/docs/api.md) : version, erreurs, pagination
- [Publier la politique de confidentialité](https://github.com/WKTech-Ltd/jvi-backend/blob/develop/docs/politique-version.md)
- [Environnements](https://github.com/WKTech-Ltd/jvi-backend/blob/develop/docs/environnements.md) : variables et déploiement
