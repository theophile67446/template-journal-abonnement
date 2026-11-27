# Prompts — Module Breaking News (Actualité chaude)

> **Fichier** : `react-dashboard-journal-numerique/documentation/prompts-breaking-news-refactor.md`  
> **CDC de référence** : `ct/documentation/cahier-charges-breaking-news.md` (`CT-DOC-BREAKING-001`)  
> **Objectif** : prompts structurés et exécutables un par un pour implémenter le module Breaking News complet, **sans régression** du ticker défilant actuel sur next-journal-numerique.  
> **Règle d'usage** : exécuter **un seul prompt à la fois**. Ne passer au suivant qu'après validation de la checklist.

---

## Guide d'utilisation

| Principe | Application |
|---|---|
| **Un prompt = une micro-tâche** | Ne pas fusionner deux prompts |
| **Lire avant d'agir** | Chaque prompt liste les fichiers à lire obligatoirement |
| **Ne pas inventer** | Si un champ ou endpoint n'existe pas, le signaler |
| **Minimiser le scope** | Pas de refactor hors périmètre du prompt |
| **Ticker sacré** | Le bandeau défilant sous le header (`BreakingNews.tsx`) doit **rester fonctionnel** à chaque étape |
| **Feature flags** | Nouvelles fonctionnalités derrière `BREAKING_NEWS_V2_ENABLED` tant que la phase n'est pas validée |
| **Valider** | Chaque prompt a une checklist à cocher avant de continuer |
| **Commits** | Un commit par prompt validé (message en français, impératif) |

### Template de chaque prompt

```
RÔLE → CONTEXTE → RÉFÉRENCES → TÂCHE → CONTRAINTES → LIVRABLE → VALIDATION
```

### Projets concernés

| Alias | Chemin | Rôle |
|---|---|---|
| **react-dashboard-journal-numerique** | `ct/react-dashboard-journal-numerique/` | Admin rédaction (Next.js 15) — port `:446` |
| **strapi-journal-numerique** | `ct/strapi-journal-numerique/` | CMS Strapi v5 CT — port `:1338` |
| **next-journal-numerique** | `ct/next-journal-numerique/` | Site public CT — port `:444` |

### État actuel (baseline — ne pas casser)

| Élément | Fichier | Comportement actuel |
|---|---|---|
| **Schéma Strapi** | `strapi-journal-numerique/.../breaking-news/schema.json` | `text`, `link`, `level`, `isActive`, `order`, `publishedDate` |
| **API publique** | `GET /api/breaking-news-items` | Liste Strapi standard |
| **Admin liste** | `react-dashboard-journal-numerique/app/admin/breaking-news/` | Liste + création rapide |
| **Admin form** | `BreakingNewsForm.tsx` | texte, url (**bug: envoie `url` au lieu de `link`**), isActive |
| **Admin client** | `BreakingNewsClient.tsx` | toggle, edit, delete |
| **Menu** | `AdminSidebar.tsx` | « Breaking News » sous Éditorial |
| **Ticker front** | `next-journal-numerique/components/BreakingNews.tsx` | Bandeau rouge défilant `animate-ticker` sous header |
| **Hook dédié** | `next-journal-numerique/lib/hooks.ts` → `useBreakingNews()` | `isActive=true`, tri `order` |
| **Hook articles** | `useBreakingArticles()` | Fusionne articles `isBreaking=true` dans le ticker |
| **Intégration header** | `next-journal-numerique/components/Header.tsx` | `<BreakingNews />` après top bar |
| **Badge article** | `next-journal-numerique/src-pages/Article.tsx` | Badge si `article.isBreaking` (distinct du module) |

### Bugs connus à corriger en priorité (Phase 1)

| ID | Problème |
|---|---|
| BUG-BN-01 | Admin envoie `url` ; Strapi attend `link` |
| BUG-BN-02 | `level` non exposé en admin |
| BUG-BN-03 | Pas de dates début/fin |
| BUG-BN-04 | Tri front ignore priorité |
| BUG-BN-05 | Fermeture ticker = state local seulement |

### Feature flags (à introduire dès Phase 2)

| Variable | Défaut | Usage |
|---|---|---|
| `BREAKING_NEWS_V2_ENABLED` | `false` | Schéma enrichi + admin hub + nouveaux canaux |
| `BREAKING_LEGACY_ARTICLE_MERGE` | `true` | Fusionner `isBreaking` articles dans ticker |
| `BREAKING_PUSH_ENABLED` | `false` | Web Push + FCM |
| `BREAKING_WEBSOCKET_ENABLED` | `false` | SSE temps réel |

---

## Phase 0 — Préparation

### PROMPT 0.1 — Lire le CDC et confirmer le périmètre

**RÔLE**  
Tu es un lead dev. Tu prépares l'implémentation sans coder.

**CONTEXTE**  
Le module Breaking News est spécifié dans `CT-DOC-BREAKING-001`. Avant toute modification, il faut confirmer le périmètre v1 vs v2 et la contrainte **ticker défilant maintenu**.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/documentation/cahier-charges-breaking-news.md` (intégral)
- `ct/react-dashboard-journal-numerique/documentation/prompts-breaking-news-refactor.md` (ce fichier)
- `ct/next-journal-numerique/components/BreakingNews.tsx`
- `ct/strapi-journal-numerique/src/api/breaking-news/content-types/breaking-news/schema.json`

**TÂCHE**  
Produire un résumé exécutif (1 page max) dans `react-dashboard-journal-numerique/documentation/breaking-news-implementation-notes.md` avec :
1. Périmètre **MVP v1** (Phases 1–8 + tests) vs **v2** (push, SSE, popup)
2. Liste des fichiers existants à modifier (tableau chemin → rôle)
3. Rappel explicite : **le ticker `animate-ticker` reste le canal principal et ne doit jamais disparaître**
4. Ordre d'exécution des prompts (copie Annexe A)

**CONTRAINTES**  
- Lecture + rédaction uniquement, pas de code.

**LIVRABLE**  
`documentation/breaking-news-implementation-notes.md`

**VALIDATION**
- [ ] MVP v1 clairement délimité
- [ ] Tous les fichiers baseline listés
- [ ] Contrainte ticker documentée en gras

---

### PROMPT 0.2 — Ajouter les feature flags dans les `.env.example`

**RÔLE**  
Tu es un développeur DevOps.

**CONTEXTE**  
Les nouvelles fonctionnalités ne doivent pas casser la prod tant qu'elles ne sont pas validées.

**RÉFÉRENCES**
- CDC §4.3 feature flags
- `ct/strapi-journal-numerique/.env.example` (ou `.env` si absent)
- `ct/react-dashboard-journal-numerique/.env.example`
- `ct/next-journal-numerique/.env.example`

**TÂCHE**  
Ajouter les 4 variables `BREAKING_*` documentées dans chaque `.env.example` concerné, avec commentaire en français.

**CONTRAINTES**  
- Ne pas activer en prod (`false` par défaut).
- Diff minimal.

**LIVRABLE**  
Fichiers `.env.example` mis à jour

**VALIDATION**
- [ ] 4 variables présentes dans strapi-journal-numerique, react-dashboard-journal-numerique, next-journal-numerique
- [ ] Commentaires explicites

---

## Phase 1 — Audit et cartographie (lecture seule)

### PROMPT 1.1 — Cartographier le flux ticker actuel next-journal-numerique

**RÔLE**  
Tu es un développeur senior front-end. Tu analyses sans modifier.

**CONTEXTE**  
Le ticker défilant est **le cœur visuel** du breaking news aujourd'hui. Toute évolution doit préserver : position sous header, animation `animate-ticker`, fusion breaking dédiés + articles `isBreaking`.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/next-journal-numerique/components/BreakingNews.tsx`
- `ct/next-journal-numerique/components/Header.tsx` (emplacement `<BreakingNews />`)
- `ct/next-journal-numerique/lib/hooks.ts` (`useBreakingNews`, `useBreakingArticles`)
- `ct/next-journal-numerique/lib/strapi.ts` (`getBreakingNews` si présent)
- `ct/next-journal-numerique/app/globals.css` ou `tailwind.config` (classe `animate-ticker`)

**TÂCHE**  
Produire `react-dashboard-journal-numerique/documentation/breaking-news-field-mapping.md` section **« Flux ticker actuel »** avec :
1. Diagramme texte : Header → BreakingNews → hooks → API Strapi
2. Structure DOM/CSS du ticker (hauteur, couleur `#F21F26`, badge niveau)
3. Règle de fusion `dedicatedItems + fromArticles`
4. Mapping champs API consommés (`text`, `link`, `level`) vs champs admin envoyés
5. **Checklist de non-régression ticker** (10 points à retester après chaque phase front)

**CONTRAINTES**  
- Lecture seule.
- Citer lignes/fichiers réels.

**LIVRABLE**  
Section dans `breaking-news-field-mapping.md`

**VALIDATION**
- [ ] Flux API → ticker documenté
- [ ] Classe `animate-ticker` localisée
- [ ] Checklist non-régression ticker incluse (≥10 items)

---

### PROMPT 1.2 — Auditer schéma Strapi et formulaire admin

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
Le schéma actuel est minimal. Le CDC définit un schéma enrichi. Il faut cartographier l'écart et planifier la migration sans downtime du ticker.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/strapi-journal-numerique/src/api/breaking-news/content-types/breaking-news/schema.json`
- `ct/react-dashboard-journal-numerique/app/admin/breaking-news/BreakingNewsForm.tsx`
- `ct/react-dashboard-journal-numerique/app/admin/breaking-news/BreakingNewsClient.tsx`
- CDC §7 Modèle de données cible
- CDC §2.2 bugs BUG-BN-01 à 05

**TÂCHE**  
Compléter `breaking-news-field-mapping.md` section **« Audit schéma »** :
1. Tableau champ actuel → champ cible → action migration
2. Confirmation bug `url` vs `link` avec extraits de code
3. Stratégie **compatibilité ascendante** : l'API doit continuer à exposer `text`/`link`/`level`/`isActive` tant que le front legacy lit ces noms (alias dans controller ou mapper)
4. Liste des nouveaux content-types à créer (`breaking-news-audit-log`)

**CONTRAINTES**  
- Lecture seule pour l'audit ; rédaction du mapping uniquement.

**LIVRABLE**  
Section audit dans `breaking-news-field-mapping.md`

**VALIDATION**
- [ ] Tous les champs actuels listés
- [ ] Mapping legacy → cible complet
- [ ] Stratégie alias API documentée

---

### PROMPT 1.3 — Rédiger la spec formulaire admin v2

**RÔLE**  
Tu es un architecte produit éditorial.

**CONTEXTE**  
Le formulaire actuel (3 champs) doit évoluer vers le CDC §4.2 / §6.6 sans perdre la **création rapide** de la liste.

**RÉFÉRENCES**
- Livrables PROMPT 1.1 et 1.2
- `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx` (référence UI)
- CDC §6.6 Wizard création
- `ct/react-dashboard-journal-numerique/documentation/multimedia-form-spec.md` (modèle de spec)

**TÂCHE**  
Créer `react-dashboard-journal-numerique/documentation/breaking-news-form-spec.md` avec :
1. Tableau champs (titre, sous-titre, résumé, image, article, URL externe, priorité, modes, dates, popup)
2. Matrice priorité × canaux (reprise CDC §8.2)
3. Wireframe textuel : formulaire complet + **encart création rapide conservé** en haut de liste
4. Règles validation Zod ou équivalent (max 200 car titre, etc.)

**CONTRAINTES**  
- Spec uniquement, pas d'implémentation.

**LIVRABLE**  
`documentation/breaking-news-form-spec.md`

**VALIDATION**
- [ ] Tous les champs CDC §4.2 couverts
- [ ] Création rapide explicitement conservée
- [ ] Matrice priorité × canaux incluse

---

## Phase 2 — Hotfix legacy (sans migration schéma)

### PROMPT 2.1 — Corriger BUG-BN-01 : persistance du lien (`url` → `link`)

**RÔLE**  
Tu es un développeur React/TypeScript senior.

**CONTEXTE**  
Les liens du ticker ne fonctionnent pas car l'admin envoie `url` au lieu de `link`. **Hotfix prioritaire** avant toute migration.

**RÉFÉRENCES (lire obligatoirement)**
- `ct/react-dashboard-journal-numerique/app/admin/breaking-news/BreakingNewsForm.tsx`
- `ct/react-dashboard-journal-numerique/app/admin/breaking-news/BreakingNewsClient.tsx`
- `ct/strapi-journal-numerique/.../breaking-news/schema.json` (champ `link`)
- `ct/next-journal-numerique/lib/hooks.ts` (lit `b.link`)

**TÂCHE**  
1. Remplacer `url` par `link` dans les payloads POST/PUT admin
2. En édition, lire `item.link` (pas `item.url`)
3. Afficher la colonne liste depuis `link`
4. Si des entrées existantes ont `link` vide mais anciennes données en `url` (peu probable), normaliser à la lecture

**CONTRAINTES**  
- Ne toucher qu'aux fichiers breaking-news admin.
- Ne pas renommer le schéma Strapi dans ce prompt.

**LIVRABLE**  
`BreakingNewsForm.tsx` + `BreakingNewsClient.tsx` corrigés

**VALIDATION**
- [ ] Créer breaking avec URL → Strapi contient `link` non vide
- [ ] Clic ticker front ouvre la bonne URL
- [ ] Édition recharge l'URL correctement
- [ ] **Ticker défilant toujours visible** sur front local `:444`

---

### PROMPT 2.2 — Exposer le niveau `level` dans l'admin + tri front

**RÔLE**  
Tu es un développeur full-stack.

**CONTEXTE**  
Le schéma a `level` (urgent/major/info/minor) mais l'admin ne l'expose pas. Le front a déjà `LEVEL_PRIORITY` dans `BreakingNews.tsx`.

**RÉFÉRENCES**
- `ct/next-journal-numerique/components/BreakingNews.tsx` (`LEVEL_PRIORITY`, `LEVEL_LABEL`)
- `BreakingNewsForm.tsx`, `BreakingNewsClient.tsx`
- `ct/next-journal-numerique/lib/hooks.ts` → `useBreakingNews()`

**TÂCHE**  
**Admin :**
1. Ajouter select Priorité : Urgent / Alerte / Info / Flash → valeurs `urgent|major|info|minor`
2. Inclure `level` dans create/update

**Front :**
1. Dans `useBreakingNews()`, trier par `LEVEL_PRIORITY[level]` DESC puis `order` ASC
2. Conserver le badge niveau du ticker (déjà basé sur `topLevel(liveItems)`)

**CONTRAINTES**  
- Ne pas modifier l'animation ticker.
- Default `info` si absent.

**LIVRABLE**  
Admin + hook tri mis à jour

**VALIDATION**
- [ ] 2 breaking actifs : urgent apparaît en premier dans le ticker
- [ ] Badge URGENT/ALERTE change selon le plus haut niveau
- [ ] Animation défilement inchangée
- [ ] BUG-BN-02 et BUG-BN-04 résolus

---

### PROMPT 2.3 — Améliorer dismiss ticker (BUG-BN-05)

**RÔLE**  
Tu es un développeur front-end.

**CONTEXTE**  
Fermer le ticker le masque jusqu'au refresh. Améliorer UX sans casser l'affichage.

**RÉFÉRENCES**
- `ct/next-journal-numerique/components/BreakingNews.tsx`

**TÂCHE**  
1. Au clic X, stocker en `sessionStorage` : `bn-ticker-dismissed-at` (timestamp)
2. Masquer le ticker pour la session (ou 24h — choisir 24h et documenter)
3. Si **nouveau** breaking avec `updatedAt` > dismiss time → réafficher le ticker
4. Conserver `visible` state local en plus

**CONTRAINTES**  
- Ne pas supprimer le bouton fermer.
- SSR-safe (vérifier `typeof window`).

**LIVRABLE**  
`BreakingNews.tsx` mis à jour

**VALIDATION**
- [ ] Fermer ticker → reste fermé au navigation intra-site
- [ ] Nouveau breaking publié → ticker réapparaît
- [ ] Animation ticker intacte quand visible

---

## Phase 3 — Schéma Strapi v2 + migration

### PROMPT 3.1 — Enrichir le content-type `breaking-news`

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
Étendre le schéma selon CDC §7 tout en **gardant les champs legacy** (`text`, `link`, `level`, `isActive`, `order`) en alias ou synchronisés pour le ticker.

**RÉFÉRENCES**
- `breaking-news-field-mapping.md`
- CDC §7.1
- `ct/strapi-journal-numerique/src/api/breaking-news/`

**TÂCHE**  
1. Ajouter champs cibles : `title`, `subtitle`, `summary`, `image`, `article` (relation), `externalUrl`, `priority`, `displayModes`, `status`, `startAt`, `expiresAt`, `popupDurationSec`, etc.
2. **Garder** `text`, `link`, `level`, `isActive` (deprecated but synced)
3. Créer service `breaking-news.ts` avec hooks :
   - `beforeCreate/beforeUpdate` : sync `title`↔`text`, `externalUrl`↔`link`, `priority`↔`level`, `status`↔`isActive`
4. Validation : titre max 200, summary max 250

**CONTRAINTES**  
- Migration additive (pas de suppression de champs legacy en v1).
- `draftAndPublish` reste `false`.

**LIVRABLE**  
Schéma + service Strapi enrichi

**VALIDATION**
- [ ] Strapi démarre sans erreur (`npm run develop`)
- [ ] Création via admin Strapi natif OK
- [ ] Champs legacy toujours remplis automatiquement
- [ ] `GET /api/breaking-news-items` retourne toujours `text` et `link` pour le ticker legacy

---

### PROMPT 3.2 — Script migration données existantes

**RÔLE**  
Tu es un développeur backend.

**CONTEXTE**  
Les entrées existantes n'ont que `text`/`link`/`level`/`isActive`.

**RÉFÉRENCES**
- CDC §7 migration
- Service créé en PROMPT 3.1

**TÂCHE**  
Créer `ct/strapi-journal-numerique/scripts/migrate-breaking-news-v2.js` :
1. `text` → `title`
2. `link` → `externalUrl`
3. `level` → `priority` (mapping CDC §8.1)
4. `isActive=true` → `status=active`, `startAt=now` si vide
5. `isActive=false` → `status=disabled`
6. `displayModes` default `["ticker"]`
7. Idempotent (relançable)

**CONTRAINTES**  
- Script documenté avec `--dry-run`.
- Ne pas supprimer de données.

**LIVRABLE**  
Script migration + README one-liner dans implementation-notes

**VALIDATION**
- [ ] `--dry-run` liste les changements
- [ ] Exécution réelle migre sans erreur
- [ ] Ticker front affiche toujours les mêmes textes après migration

---

### PROMPT 3.3 — Content-type `breaking-news-audit-log`

**RÔLE**  
Tu es un développeur Strapi v5.

**CONTEXTE**  
Historique immuable requis (CDC §M4, R-BN-06).

**RÉFÉRENCES**
- CDC §7.2

**TÂCHE**  
Créer content-type `breaking-news-audit-log` + service helper `logBreakingAudit(action, record, actor)`.

**CONTRAINTES**  
- Append-only côté service (pas de update/delete public).

**LIVRABLE**  
API audit-log Strapi

**VALIDATION**
- [ ] CRUD admin Strapi fonctionne
- [ ] Helper appelable depuis breaking-news service

---

### PROMPT 3.4 — Service `display-rules.ts` (priorité × canaux)

**RÔLE**  
Tu es un développeur TypeScript backend.

**CONTEXTE**  
Matrice CDC §8.2 doit être centralisée côté serveur.

**RÉFÉRENCES**
- CDC §M2
- `breaking-news-form-spec.md`

**TÂCHE**  
Créer `strapi-journal-numerique/src/api/breaking-news/services/display-rules.ts` :
```typescript
export type Priority = 'critical' | 'elevated' | 'normal';
export type DisplayMode = 'ticker' | 'banner' | 'hero' | 'popup' | 'web_push' | 'mobile_push';

export function allowedDisplayModes(priority: Priority): DisplayMode[]
export function sanitizeDisplayModes(priority: Priority, modes: DisplayMode[]): DisplayMode[]
export function priorityWeight(p: Priority): number
export function legacyLevelToPriority(level: string): Priority
export function priorityToLegacyLevel(p: Priority): string
```

Tests unitaires minimal ( fichier `display-rules.test.ts` ou script node assert).

**CONTRAINTES**  
- Pas de dépendance externe lourde.

**LIVRABLE**  
Service + tests

**VALIDATION**
- [ ] Critique autorise hero ; normale non
- [ ] `sanitizeDisplayModes` retire canaux interdits
- [ ] Mapping legacy level ↔ priority bidirectionnel

---

## Phase 4 — Lifecycle (programmation & expiration)

### PROMPT 4.1 — Service lifecycle-runner + cron

**RÔLE**  
Tu es un développeur Strapi/backend.

**CONTEXTE**  
Expiration automatique (CDC §M3). Doit désactiver ticker sans supprimer historique.

**RÉFÉRENCES**
- CDC §9 M3
- `strapi-journal-numerique/src/index.ts`

**TÂCHE**  
1. `lifecycle-runner.ts` : transitions scheduled→active, active→expired
2. À expiration : `status=expired`, sync `isActive=false`, log audit
3. Cron toutes les 5 min si `BREAKING_LIFECYCLE_CRON_ENABLED=true`
4. Route admin `POST /api/breaking-news/run-lifecycle` (token)

**CONTRAINTES**  
- Idempotent.
- Ne pas DELETE les entrées.

**LIVRABLE**  
Lifecycle runner + cron

**VALIDATION**
- [ ] Alerte `expiresAt` passé → disparaît du ticker ≤ 5 min
- [ ] Entrée reste en base avec `status=expired`
- [ ] Log audit créé

---

### PROMPT 4.2 — API publique filtrée `/api/breaking-news/active`

**RÔLE**  
Tu es un développeur Strapi.

**CONTEXTE**  
Centraliser la logique « actif dans fenêtre temporelle + mode ticker » pour le front.

**RÉFÉRENCES**
- CDC §10.1
- Controller breaking-news existant

**TÂCHE**  
Créer route custom :
- `GET /api/breaking-news/active?channel=ticker|banner|hero|popup`
- Retourne uniquement alertes : `status=active`, `startAt ≤ now`, `expiresAt > now` (ou null), `displayModes` contient channel
- Tri : `priorityWeight DESC`, `startAt DESC`
- **Réponse inclut champs legacy** (`text`, `link`, `level`) pour compat ticker

**CONTRAINTES**  
- `Cache-Control: public, max-age=60`
- Ne pas casser `/api/breaking-news-items` existant

**LIVRABLE**  
Route custom Strapi

**VALIDATION**
- [ ] curl retourne JSON trié
- [ ] Alertes expirées absentes
- [ ] Champs `text`/`link` présents pour front legacy

---

## Phase 5 — Admin hub « Actualité chaude »

### PROMPT 5.1 — Menu sidebar + redirects

**RÔLE**  
Tu es un développeur Next.js admin.

**CONTEXTE**  
CDC §M5 — restructurer menu sans perdre accès rapide.

**RÉFÉRENCES**
- `ct/react-dashboard-journal-numerique/components/AdminSidebar.tsx`
- `ct/react-dashboard-journal-numerique/app/admin/layout.tsx` (badge breaking)

**TÂCHE**  
1. Section **Actualité chaude** (icône `Flame`) avec 3 sous-liens
2. Redirects Next.js :
   - `/admin/breaking-news` → `/admin/actualite-chaude/breaking-news`
   - `/admin/breaking-news/nouveau` → `.../nouveau`
   - Idem `[documentId]/modifier`
3. Mettre à jour badge sidebar vers nouveau path

**CONTRAINTES**  
- Anciennes URLs doivent rediriger (301 ou redirect Next).

**LIVRABLE**  
Sidebar + pages redirect

**VALIDATION**
- [ ] Menu « Actualité chaude » visible
- [ ] Ancien bookmark `/admin/breaking-news` fonctionne
- [ ] Badge compte breaking actifs OK

---

### PROMPT 5.2 — Refonte liste BreakingNewsClient v2

**RÔLE**  
Tu es un développeur React admin.

**CONTEXTE**  
Liste CDC §4.1 avec colonnes enrichies + **conserver création rapide** en haut.

**RÉFÉRENCES**
- `BreakingNewsClient.tsx` actuel
- `breaking-news-form-spec.md`
- `ct/react-dashboard-journal-numerique/components/CrudPage.tsx` (Badge, formatDateTime)

**TÂCHE**  
Créer `components/breaking/BreakingNewsTable.tsx` + migrer page :
- Colonnes : Titre, Priorité, Statut, Date début, Date expiration, Auteur, Modes, Actions
- Actions : Consulter, Modifier, Dupliquer, Activer, Désactiver, Archiver, Supprimer (soft)
- **Encart création rapide rouge conservé** (titre + lien + publier)
- Filtres : statut, priorité, recherche titre

**CONTRAINTES**  
- Si `BREAKING_NEWS_V2_ENABLED=false`, fallback comportement actuel (feature flag).
- Utiliser proxy Strapi existant `/api/strapi/collection-types/...`

**LIVRABLE**  
Liste admin v2

**VALIDATION**
- [ ] Création rapide fonctionne
- [ ] Colonnes nouvelles visibles si flag ON
- [ ] Toggle actif/désactif met à jour ticker front ≤ 60s

---

### PROMPT 5.3 — Formulaire complet BreakingNewsForm v2

**RÔLE**  
Tu es un développeur React admin.

**CONTEXTE**  
Formulaire CDC §4.2 avec layout type ArticleForm.

**RÉFÉRENCES**
- `breaking-news-form-spec.md`
- `ArticleForm.tsx` (layout 2 colonnes)
- `display-rules.ts` (côté admin : dupliquer matrice ou fetch)

**TÂCHE**  
Créer `components/breaking/BreakingNewsForm.tsx` :
1. Colonne principale : titre*, sous-titre, résumé, image (GalleryButton), article (ArticlePicker autocomplete)
2. Sidebar : priorité (radio), modes (checkboxes dynamiques), planification (startAt, expiresAt), popup duration, statut, Publier
3. URL externe vs article : mutual exclusion avec hint
4. Composants : `BreakingPrioritySelect`, `DisplayModesCheckboxes`, `ArticlePicker`

**CONTRAINTES**  
- Payload mappe vers champs Strapi v2 + sync legacy
- Mode édition charge relation article populate

**LIVRABLE**  
Formulaire v2 + pages `nouveau` et `[id]/modifier` sous `actualite-chaude/breaking-news/`

**VALIDATION**
- [ ] Création complète avec article associé → CTA ticker pointe vers `/article/{slug}`
- [ ] Modes interdits grisés selon priorité
- [ ] Sauvegarde Strapi sans erreur 400

---

### PROMPT 5.4 — Pages Alertes programmées + Historique

**RÔLE**  
Tu es un développeur Next.js admin.

**CONTEXTE**  
CDC menu : programmées + historique.

**RÉFÉRENCES**
- CDC §M4, §M6
- Liste v2 PROMPT 5.2

**TÂCHE**  
1. `/admin/actualite-chaude/programmees` — filtre `status=scheduled`, actions Activer maintenant / Modifier
2. `/admin/actualite-chaude/historique` — `status in [expired, archived, disabled]`, lecture seule + export CSV simple

**CONTRAINTES**  
- Réutiliser BreakingNewsTable avec props `mode`.

**LIVRABLE**  
2 pages admin

**VALIDATION**
- [ ] Programmée avec startAt futur n'apparaît pas sur ticker
- [ ] Historique liste alertes expirées avec dates

---

## Phase 6 — Front : ticker v2 (MAINTENIR LE DÉFILEMENT)

### PROMPT 6.1 — Hook `useBreakingNewsV2` avec fallback legacy

**RÔLE**  
Tu es un développeur next-journal-numerique senior.

**CONTEXTE**  
**Contrainte absolue** : le ticker défilant actuel doit continuer à fonctionner. Enrichir les données sans casser l'UI.

**RÉFÉRENCES**
- `ct/next-journal-numerique/lib/hooks.ts`
- `BreakingNews.tsx`
- Route `GET /api/breaking-news/active?channel=ticker` (PROMPT 4.2)
- CDC §8.3 Ticker

**TÂCHE**  
1. Créer `lib/breaking-news.ts` :
   - `fetchActiveBreaking(channel)` — appelle nouvelle API si `NEXT_PUBLIC_BREAKING_NEWS_V2_ENABLED`, sinon legacy `/breaking-news-items`
   - Normalise vers type `BreakingTickerItem { id, text, url, level, priority?, title? }`
   - `resolveCtaUrl(item)` : article slug > externalUrl > link
2. Mettre à jour `useBreakingNews()` pour utiliser ce module + tri priorité
3. **Ne pas supprimer** `useBreakingArticles()` ni la fusion dans BreakingNews

**CONTRAINTES**  
- Fallback automatique si API v2 échoue → legacy.
- `BREAKING_LEGACY_ARTICLE_MERGE` respecté.

**LIVRABLE**  
`lib/breaking-news.ts` + hook mis à jour

**VALIDATION**
- [ ] Flag OFF → comportement identique à avant
- [ ] Flag ON → tri priorité + URLs article slug
- [ ] Aucune erreur console

---

### PROMPT 6.2 — Refactor `BreakingNews.tsx` (ticker sacré)

**RÔLE**  
Tu es un développeur next-journal-numerique UI.

**CONTEXTE**  
Améliorer le ticker **sans changer** l'expérience visuelle principale : bandeau rouge, texte défilant, badge niveau, bouton fermer.

**RÉFÉRENCES**
- `BreakingNews.tsx` actuel (lire intégralement)
- PROMPT 6.1 hook
- Checklist non-régression PROMPT 1.1

**TÂCHE**  
1. Extraire items ticker dans sous-composant `BreakingTickerBar`
2. Conserver **exactement** :
   - `bg-[#F21F26]`, `h-9`, `animate-ticker`, duplication `[...newsItems, ...newsItems]`
   - Badge URGENT/ALERTE/INFO/FLASH
   - Séparateur `•` entre items
3. Améliorer : libellé item = `title || text`, lien = `resolveCtaUrl`
4. Si 0 items après fusion → `return null` (comportement actuel)
5. Ajouter commentaire en tête de fichier : `// TICKER LEGACY — ne pas supprimer l'animation`

**CONTRAINTES**  
- **Interdit** : remplacer le ticker par un bandeau statique dans ce prompt.
- **Interdit** : supprimer `useBreakingArticles()`.

**LIVRABLE**  
`BreakingNews.tsx` refactorisé

**VALIDATION**
- [ ] Checklist non-régression ticker (10 points PROMPT 1.1) — **tous cochés**
- [ ] Capture visuelle : défilement horizontal visible
- [ ] Plusieurs alertes séparées par `•`
- [ ] Fermeture X fonctionne (PROMPT 2.3)

---

### PROMPT 6.3 — Tests visuels ticker + build next-journal-numerique

**RÔLE**  
Tu es QA front.

**CONTEXTE**  
Gate obligatoire avant d'ajouter bandeau/hero/popup.

**RÉFÉRENCES**
- Checklist PROMPT 1.1
- `ct/next-journal-numerique/package.json`

**TÂCHE**  
1. `npm run build` next-journal-numerique — corriger erreurs TS
2. Documenter dans `documentation/breaking-news-test-report.md` section **Ticker** :

| Test | Résultat |
|---|---|
| Ticker visible avec ≥1 breaking actif | [ ] |
| Animation CSS défilement | [ ] |
| Clic item ouvre URL | [ ] |
| Article isBreaking fusionné dans ticker | [ ] |
| Badge niveau correct (urgent) | [ ] |
| Fermer X masque ticker | [ ] |
| Priorité tri correct | [ ] |
| Flag v2 ON/OFF | [ ] |
| Mobile responsive | [ ] |
| Pas de layout shift header | [ ] |

**CONTRAINTES**  
- Tester sur `:444` local ou staging.

**LIVRABLE**  
Test report section Ticker

**VALIDATION**
- [ ] Build passe
- [ ] 10/10 tests ticker documentés OK

---

## Phase 7 — Front : bandeau, hero, popup (canaux additionnels)

### PROMPT 7.1 — Composant `BreakingBanner.tsx`

**RÔLE**  
Tu es un développeur next-journal-numerique.

**CONTEXTE**  
Bandeau fixe **en plus du ticker** (pas remplacement). CDC §8.3.

**RÉFÉRENCES**
- CDC §8 Bandeau fixe
- `fetchActiveBreaking('banner')`

**TÂCHE**  
1. Créer `BreakingBanner.tsx` — une seule alerte (max priorité)
2. Afficher sous le ticker (ou au-dessus — documenter choix)
3. CTA « Lire » + dismiss localStorage `bn-banner-dismiss-{id}`
4. Intégrer dans `Header.tsx` **après** `<BreakingNews />`

**CONTRAINTES**  
- Si aucune alerte banner → ne rien rendre.
- **Ne pas modifier** l'intérieur de `BreakingTickerBar`.

**LIVRABLE**  
`BreakingBanner.tsx` + intégration Header

**VALIDATION**
- [ ] Ticker défile toujours en parallèle
- [ ] Une seule alerte bandeau visible
- [ ] Dismiss persiste session

---

### PROMPT 7.2 — Composant `BreakingHero.tsx` + intégration Home

**RÔLE**  
Tu es un développeur next-journal-numerique.

**CONTEXTE**  
Hero breaking pour priorité critique uniquement (CDC §9).

**RÉFÉRENCES**
- `ct/next-journal-numerique/src-pages/Home.tsx` (heroArticle logic)
- `fetchActiveBreaking('hero')`

**TÂCHE**  
1. `BreakingHero.tsx` — encadré 🔴 BREAKING NEWS, titre, sous-titre, CTA
2. Dans `Home.tsx` : si alerte hero active → `breakingHero ?? featuredPool[0]`
3. Style distinct du hero éditorial mais même zone layout

**CONTRAINTES**  
- Hero éditorial revient si pas de breaking hero.
- Ticker non impacté.

**LIVRABLE**  
BreakingHero + Home.tsx

**VALIDATION**
- [ ] Alerte critique + mode hero → hero breaking affiché
- [ ] Ticker toujours présent sous header
- [ ] Alerte expirée → hero éditorial revient

---

### PROMPT 7.3 — Composant `BreakingPopup.tsx`

**RÔLE**  
Tu es un développeur next-journal-numerique.

**CONTEXTE**  
Modale urgence CDC §10.

**RÉFÉRENCES**
- CDC §10 Popup
- `fetchActiveBreaking('popup')`

**TÂCHE**  
1. Modale centrée, focus trap, Esc ferme
2. Durée auto-close selon `popupDurationSec`
3. localStorage dismiss par id
4. Monter dans `app/layout.tsx` ou `Header.tsx` (client)

**CONTRAINTES**  
- z-index > header sticky.
- Ne pas bloquer le ticker.

**LIVRABLE**  
`BreakingPopup.tsx`

**VALIDATION**
- [ ] Popup s'affiche une fois par alerte
- [ ] Fermer → ne réapparaît pas (localStorage)
- [ ] Ticker visible derrière

---

## Phase 8 — API admin proxy + audit côté react-dashboard-journal-numerique

### PROMPT 8.1 — Routes `/api/admin/breaking-news/*`

**RÔLE**  
Tu es un développeur Next.js API routes.

**CONTEXTE**  
CDC §10.2 — centraliser mutations admin avec audit.

**RÉFÉRENCES**
- `react-dashboard-journal-numerique/app/api/strapi/[...path]/route.ts` (pattern existant)
- CDC §10.2

**TÂCHE**  
Créer `app/api/admin/breaking-news/route.ts` et `[id]/route.ts` :
- GET liste (tous statuts), POST create, PUT update
- Actions : `[id]/activate`, `[id]/deactivate`, `[id]/duplicate`, `[id]/archive`
- Chaque mutation → appel audit log Strapi
- Session admin requise

**CONTRAINTES**  
- Réutiliser auth session react-dashboard-journal-numerique existante.

**LIVRABLE**  
Routes API admin

**VALIDATION**
- [ ] POST create sans session → 401
- [ ] Duplicate crée brouillon avec « (copie) »
- [ ] Audit log entrée créée

---

## Phase 9 — Temps réel (SSE)

### PROMPT 9.1 — SSE `/api/breaking-news/stream` (strapi-journal-numerique)

**RÔLE**  
Tu es un développeur backend.

**CONTEXTE**  
CDC §M14 — propagation ≤ 30s. Optionnel si flag OFF.

**RÉFÉRENCES**
- CDC §11.3 événements
- lifecycle-runner (émettre events)

**TÂCHE**  
1. Route SSE Strapi ou react-dashboard-journal-numerique proxy
2. Events : `BREAKING_CREATED`, `BREAKING_UPDATED`, `BREAKING_EXPIRED`
3. Hook front `useBreakingNewsStream()` → invalidate / refetch ticker

**CONTRAINTES**  
- Derrière `BREAKING_WEBSOCKET_ENABLED`.
- Fallback polling 60s si SSE indisponible.

**LIVRABLE**  
SSE + hook client

**VALIDATION**
- [ ] Admin active alerte → ticker front se met à jour sans refresh manuel
- [ ] Expiration cron → event EXPIRED reçu

---

## Phase 10 — Push notifications (optionnel v2)

### PROMPT 10.1 — Web Push client (next-journal-numerique)

**RÔLE**  
Tu es un développeur PWA.

**CONTEXTE**  
CDC §M11 — opt-in navigateur.

**RÉFÉRENCES**
- CDC §11 Notification Web
- `next-journal-numerique/public/` (service worker)

**TÂCHE**  
1. `lib/breakingWebPush.ts` + prompt opt-in discret
2. SW `sw-breaking.js` ou extension SW existant
3. Déclenchement serveur à activation (PROMPT 10.2)

**CONTRAINTES**  
- Derrière `BREAKING_PUSH_ENABLED`.
- Ne pas demander permission au premier paint (UX).

**LIVRABLE**  
Web Push client

**VALIDATION**
- [ ] Permission accordée → notification reçue à activation test
- [ ] Ticker fonctionne sans accepter push

---

### PROMPT 10.2 — FCM dispatch (strapi-journal-numerique / abonnement)

**RÔLE**  
Tu es un développeur backend push.

**CONTEXTE**  
Firebase déjà configuré côté abonnement platform-setting.

**RÉFÉRENCES**
- CDC §M12
- `abonnement/lib/api.ts` (config Firebase)

**TÂCHE**  
1. Service `fcm-breaking-push.ts` — envoi topic `breaking-news`
2. À activation : si `mobile_push` ∈ displayModes et `pushSentAt` null → envoyer
3. Route admin resend-push

**CONTRAINTES**  
- Idempotent via `pushSentAt`.
- Secrets Firebase depuis env, pas hardcodés.

**LIVRABLE**  
Service FCM

**VALIDATION**
- [ ] Push test reçu sur device/emulateur
- [ ] Deuxième activation sans resend → pas de doublon

---

## Phase 11 — Intégration, nettoyage, non-régression

### PROMPT 11.1 — Compat layer API + documentation développeur

**RÔLE**  
Tu es un tech writer dev.

**CONTEXTE**  
Documenter les alias legacy pour l'équipe mobile et front.

**RÉFÉRENCES**
- Tous livrables phases 3–10
- `breaking-news-field-mapping.md`

**TÂCHE**  
Mettre à jour `breaking-news-field-mapping.md` section **API publique** :
1. Exemples curl `/api/breaking-news/active?channel=ticker`
2. Tableau champs legacy vs v2
3. Contrat mobile (reprise CDC §11)

**LIVRABLE**  
Documentation API à jour

**VALIDATION**
- [ ] Exemples curl testés et fonctionnels
- [ ] Mobile team peut consommer sans ambiguïté

---

### PROMPT 11.2 — Supprimer code mort + redirects final

**RÔLE**  
Tu es un développeur TypeScript.

**CONTEXTE**  
Nettoyage post-intégration.

**RÉFÉRENCES**
- Grep `breaking-news` dans react-dashboard-journal-numerique et next-journal-numerique
- Ancien path `/admin/breaking-news/` (garder redirects)

**TÂCHE**  
1. Supprimer doublons si pages old path vides (garder redirects only)
2. Imports morts
3. `npm run build` react-dashboard-journal-numerique + next-journal-numerique + strapi-journal-numerique

**CONTRAINTES**  
- Ne pas supprimer `BreakingNews.tsx` ni `useBreakingArticles`.

**LIVRABLE**  
Build propre 3 projets

**VALIDATION**
- [ ] Builds passent
- [ ] Aucun import cassé
- [ ] Redirects anciens paths OK

---

## Phase 12 — Tests E2E complets & déploiement

### PROMPT 12.1 — Test manuel E2E complet (checklist CDC §18)

**RÔLE**  
Tu es testeur QA senior.

**CONTEXTE**  
Validation finale avant prod. **Le ticker défilant est le test #1.**

**RÉFÉRENCES**
- CDC §13 critères d'acceptation
- `breaking-news-test-report.md`
- `plan-test-ct-complet.md` (ajouter section Breaking News)

**TÂCHE**  
Remplir `documentation/breaking-news-test-report.md` complet :

#### A. Ticker (obligatoire — bloquant)

| ID | Scénario | OK |
|---|---|---|
| T-01 | Ticker défilant visible sous header | [ ] |
| T-02 | Animation horizontal continue | [ ] |
| T-03 | Plusieurs alertes dans le ticker | [ ] |
| T-04 | Tri priorité (critique en premier) | [ ] |
| T-05 | Lien article associé fonctionne | [ ] |
| T-06 | URL externe fonctionne | [ ] |
| T-07 | Articles isBreaking fusionnés | [ ] |
| T-08 | Fermer X + réapparition nouvelle alerte | [ ] |
| T-09 | Expiration auto retire du ticker | [ ] |
| T-10 | Flag v2 OFF → legacy OK | [ ] |

#### B. Admin

| ID | Scénario | OK |
|---|---|---|
| A-01 | Création rapide liste | [ ] |
| A-02 | Formulaire complet | [ ] |
| A-03 | Programmation future | [ ] |
| A-04 | Activation manuelle | [ ] |
| A-05 | Dupliquer | [ ] |
| A-06 | Archiver / historique | [ ] |
| A-07 | Menu Actualité chaude | [ ] |

#### C. Canaux additionnels

| ID | Scénario | OK |
|---|---|---|
| C-01 | Bandeau seul max priorité | [ ] |
| C-02 | Hero critique | [ ] |
| C-03 | Popup + dismiss | [ ] |
| C-04 | SSE refresh ticker | [ ] |
| C-05 | Push web/mobile (si activé) | [ ] |

#### D. Critères CDC §18

| # | Critère | OK |
|---|---|---|
| CA-01 | Création depuis CMS | [ ] |
| CA-02 | Apparition site web | [ ] |
| CA-03 | Contrat mobile API | [ ] |
| CA-04 | Push envoyées | [ ] |
| CA-05 | Priorités respectées | [ ] |
| CA-06 | Expiration auto | [ ] |
| CA-07 | Temps réel ≤ 30s | [ ] |
| CA-08 | Historique conservé | [ ] |
| CA-09 | Sans intervention technique | [ ] |

**CONTRAINTES**  
- Documenter erreurs avec message exact + screenshot si possible.
- **Ne pas valider le déploiement si T-01 à T-06 échouent.**

**LIVRABLE**  
`breaking-news-test-report.md` complet

**VALIDATION**
- [ ] Section T ticker 10/10
- [ ] CA-01 à CA-09 cochés
- [ ] Aucun bug bloquant ouvert

---

### PROMPT 12.2 — Extension plan-test-ct-complet.md

**RÔLE**  
Tu es QA documentaliste.

**CONTEXTE**  
Intégrer breaking news au plan test CT global.

**RÉFÉRENCES**
- `ct/documentation/plan-test-ct-complet.md`
- `breaking-news-test-report.md`

**TÂCHE**  
Ajouter section **« 2.x Actualité chaude / Breaking News »** avec IDs `BN-*` reprenant tests critiques ticker + admin.

**CONTRAINTES**  
- Ne pas supprimer tests existants.

**LIVRABLE**  
`plan-test-ct-complet.md` mis à jour

**VALIDATION**
- [ ] Section BN ajoutée avec ≥15 cas

---

### PROMPT 12.3 — Déploiement VPS (ordre Strapi → admin → front → nginx reload)

**RÔLE**  
Tu es DevOps.

**CONTEXTE**  
Déployer sans régression 502 (nginx DNS). Ordre critique.

**RÉFÉRENCES**
- `ct/next-journal-numerique/scripts/deploy-vps.ps1` (inclut nginx reload)
- `ct/react-dashboard-journal-numerique` scripts deploy si existants
- `nginx.vps.conf` (resolver Docker)

**TÂCHE**  
1. Deploy **strapi-journal-numerique** Strapi (schema + migration script)
2. Exécuter migration breaking v2 sur VPS
3. Deploy **react-dashboard-journal-numerique**
4. Deploy **next-journal-numerique**
5. **`docker compose exec nginx nginx -s reload`** (obligatoire)
6. Activer `BREAKING_NEWS_V2_ENABLED=true` progressivement

**CONTRAINTES**  
- Vérifier `:444` retourne 200 après deploy.
- Rollback plan : désactiver flag v2.

**LIVRABLE**  
Prod à jour

**VALIDATION**
- [ ] https://srv1603650.hstgr.cloud:444 — ticker visible
- [ ] https://srv1603650.hstgr.cloud:446/admin/actualite-chaude — admin OK
- [ ] Pas de 502 nginx
- [ ] Test T-01 à T-06 re-validés en prod

---

## Annexe A — Ordre d'exécution recommandé

```
Phase 0 : 0.1 → 0.2
Phase 1 : 1.1 → 1.2 → 1.3          (audit, lecture seule)
Phase 2 : 2.1 → 2.2 → 2.3          (hotfix legacy — ticker doit marcher)
         ↓ GATE : valider ticker 10/10 avant Phase 3
Phase 3 : 3.1 → 3.2 → 3.3 → 3.4   (Strapi v2)
Phase 4 : 4.1 → 4.2                 (lifecycle + API active)
         ↓ GATE : PROMPT 6.3 ticker build
Phase 5 : 5.1 → 5.2 → 5.3 → 5.4   (admin hub)
Phase 6 : 6.1 → 6.2 → 6.3           (TICKER SACRÉ — gate bloquant)
Phase 7 : 7.1 → 7.2 → 7.3           (canaux additionnels)
Phase 8 : 8.1                       (API admin)
Phase 9 : 9.1                       (SSE — optionnel)
Phase 10: 10.1 → 10.2               (push — optionnel v2)
Phase 11: 11.1 → 11.2               (nettoyage)
Phase 12: 12.1 → 12.2 → 12.3        (E2E + deploy)
```

**Chemin critique** : Phase 2 (hotfix) → Phase 6 (ticker v2) **avant** Phase 7 (bandeau/hero).  
**Ne jamais sauter PROMPT 6.3** avant d'ajouter d'autres canaux.

---

## Annexe B — Checklist non-régression ticker (copie rapide)

À exécuter **après chaque prompt touchant next-journal-numerique** :

- [ ] `BreakingNews` monté dans `Header.tsx`
- [ ] Classe `animate-ticker` présente
- [ ] Fond rouge `#F21F26`, hauteur ~36px (`h-9`)
- [ ] Badge niveau (URGENT/ALERTE/INFO/FLASH) visible
- [ ] Texte défile horizontalement
- [ ] Séparateur `•` entre items
- [ ] Clic item → navigation URL
- [ ] `useBreakingArticles()` fusionne articles isBreaking
- [ ] Bouton X ferme le ticker
- [ ] Aucun chevauchement cassé avec header sticky

---

## Annexe C — Fichiers existants (ne pas supprimer)

| Fichier | Raison |
|---|---|
| `next-journal-numerique/components/BreakingNews.tsx` | Ticker principal — évolution, pas remplacement |
| `next-journal-numerique/lib/hooks.ts` → `useBreakingArticles` | Fusion legacy articles |
| `next-journal-numerique/components/Header.tsx` → `<BreakingNews />` | Point d'intégration |
| `strapi-journal-numerique/.../breaking-news/schema.json` | Content-type existant — migration additive |
| `react-dashboard-journal-numerique/.../breaking-news/*` | Base admin — redirects vers nouveau hub |

---

## Annexe D — Prompts IA rapides (copier-coller)

**Hotfix lien :**
> Exécute PROMPT 2.1 de `prompts-breaking-news-refactor.md`. Corrige url→link. Valide ticker :444.

**Ticker v2 :**
> Exécute PROMPTs 6.1 et 6.2. Contrainte : conserver animate-ticker et useBreakingArticles. Valide checklist Annexe B.

**Admin hub :**
> Exécute PROMPTs 5.1 à 5.4 selon CDC CT-DOC-BREAKING-001. Feature flag BREAKING_NEWS_V2_ENABLED.

**Deploy :**
> Exécute PROMPT 12.3. N'oublie pas nginx reload après next-journal-numerique recreate.

---

## Annexe E — Documents liés

| Document | Chemin |
|---|---|
| Cahier des charges | `ct/documentation/cahier-charges-breaking-news.md` |
| Plan test CT | `ct/documentation/plan-test-ct-complet.md` |
| Mapping champs (à créer Phase 1) | `react-dashboard-journal-numerique/documentation/breaking-news-field-mapping.md` |
| Spec formulaire (à créer Phase 1) | `react-dashboard-journal-numerique/documentation/breaking-news-form-spec.md` |
| Rapport tests (à remplir Phase 12) | `react-dashboard-journal-numerique/documentation/breaking-news-test-report.md` |
| Modèle prompts | `react-dashboard-journal-numerique/documentation/prompts-multimedia-refactor.md` |

---

*Dernière mise à jour : 2026-06-11 — Module Breaking News CT-DOC-BREAKING-001*
