# Cahier des charges modulaire — Breaking News (Version intégrale)

| Attribut | Valeur |
|----------|--------|
| **Référence** | `CT-DOC-BREAKING-001` |
| **Version** | 1.0.0 |
| **Date** | 2026-06-11 |
| **Statut** | 📋 Spécification — prêt pour implémentation pas à pas |
| **Périmètre** | `strapi-journal-numerique` · `react-dashboard-journal-numerique` · `next-journal-numerique` · intégrations push (abonnement / Firebase) · app mobile (contrat API) |
| **Document lié** | `CT-DOC-SPONSOR-001` (articles sponsorisés — module distinct) |

---

## Table des matières

1. [Synthèse exécutive](#1-synthèse-exécutive)
2. [État existant & écarts (audit d'intégration)](#2-état-existant--écarts-audit-dintégration)
3. [Positionnement fonctionnel](#3-positionnement-fonctionnel)
4. [Principes directeurs & règles transverses](#4-principes-directeurs--règles-transverses)
5. [Architecture cible](#5-architecture-cible)
6. [Index des modules](#6-index-des-modules)
7. [Modèle de données cible](#7-modèle-de-données-cible)
8. [Priorités & modes d'affichage](#8-priorités--modes-daffichage)
9. [Modules détaillés](#9-modules-détaillés)
10. [API Backend (contrat)](#10-api-backend-contrat)
11. [Application mobile & temps réel](#11-application-mobile--temps-réel)
12. [Matrice de dépendances & sprints](#12-matrice-de-dépendances--sprints)
13. [Plan de tests & critères d'acceptation](#13-plan-de-tests--critères-dacceptation)
14. [Annexes](#14-annexes)

---

## 1. Synthèse exécutive

### 1.1 Objectif produit

Le module **Breaking News** permet à la rédaction de diffuser rapidement des **informations urgentes ou prioritaires** sur l'ensemble des canaux de la plateforme Cameroon Tribune :

| Canal | Description |
|-------|-------------|
| Site web | Ticker, bandeau, Hero, popup |
| Application mobile | Bandeau + push + sync temps réel |
| Notifications | Web Push + Mobile Push (Firebase) |

Le système est **indépendant des articles** tout en pouvant **optionnellement** pointer vers un article existant ou une URL externe.

### 1.2 Cycle de vie complet

```
création → programmation → activation → diffusion multi-canal → expiration auto -> priorité → archivage → historique
```

Aucune intervention technique ne doit être requise pour publier ou retirer une alerte une fois configurée.

### 1.3 Menu CMS cible

Restructuration du menu admin `react-dashboard-journal-numerique` :

```
Actualité chaude
 ├─ Breaking News          → /admin/actualite-chaude/breaking-news
 ├─ Alertes programmées    → /admin/actualite-chaude/programmees
 └─ Historique             → /admin/actualite-chaude/historique
```

**Migration UX :** l'entrée actuelle `/admin/breaking-news` redirige vers le nouveau hub (compatibilité bookmarks).

### 1.4 Stack technique

| Couche | Projet | Rôle |
|--------|--------|------|
| CMS | `ct/strapi-journal-numerique` | Schéma, API publique + admin, cron expiration |
| Admin | `ct/react-dashboard-journal-numerique` | CRUD, programmation, duplication, historique |
| Public web | `ct/next-journal-numerique` | Ticker, bandeau, Hero, popup, Web Push client |
| Push mobile | `abonnement` (Firebase existant) ou micro-service dédié | FCM Android/iOS |
| Temps réel | `strapi-journal-numerique` WebSocket/SSE + contrat mobile | Canal `breaking-news` |

---

## 2. État existant & écarts (audit d'intégration)

### 2.1 Inventaire code actuel (2026-06-11)

| Composant | Fichier / emplacement | État |
|-----------|----------------------|------|
| **Schéma Strapi** | `strapi-journal-numerique/src/api/breaking-news/.../schema.json` | Minimal : `text`, `link`, `level`, `isActive`, `order`, `publishedDate` |
| **API REST** | Route Strapi standard `/api/breaking-news-items` | CRUD basique, pas de routes admin dédiées |
| **Admin liste** | `react-dashboard-journal-numerique/app/admin/breaking-news/page.tsx` | Liste + création rapide |
| **Admin formulaire** | `BreakingNewsForm.tsx` | 3 champs : texte, url, actif |
| **Admin client** | `BreakingNewsClient.tsx` | Toggle actif, edit, delete |
| **Menu sidebar** | `AdminSidebar.tsx` → « Breaking News » sous Éditorial | Pas de hub « Actualité chaude » |
| **Badge sidebar** | `admin/layout.tsx` | Compte des breaking actifs |
| **Front ticker** | `next-journal-numerique/components/BreakingNews.tsx` | Ticker défilant sous header uniquement |
| **Hook front** | `next-journal-numerique/lib/hooks.ts` → `useBreakingNews()` | Filtre `isActive=true`, tri `order` |
| **Articles breaking** | `useBreakingArticles()` | Fusionne articles `isBreaking=true` dans le ticker |
| **Hero homepage** | `next-journal-numerique/src-pages/Home.tsx` | Basé sur `isFeatured`, **pas** sur breaking |
| **Badge article** | `Article.tsx` | Badge si `article.isBreaking` (contenu éditorial) |

### 2.2 Bugs & incohérences détectés (à corriger en M1)

| ID | Problème | Impact |
|----|----------|--------|
| **BUG-BN-01** | Formulaire admin envoie `url` ; schéma Strapi attend `link` | Le lien n'est **pas persisté** correctement |
| **BUG-BN-02** | Niveaux `level` (urgent/major/info/minor) non exposés dans le formulaire admin | Toujours défaut `info` |
| **BUG-BN-03** | Pas de `startAt` / `expiresAt` | Expiration manuelle uniquement |
| **BUG-BN-04** | Pas de tri par priorité côté front (hook trie par `order` seulement) | Priorité ignorée |
| **BUG-BN-05** | Fermeture ticker = state local (`visible=false`) | Réapparaît au refresh — pas de cookie/session |

### 2.3 Matrice écarts fonctionnels

| Exigence métier | Intégration actuelle | Module correcteur |
|-----------------|---------------------|-------------------|
| Titre / sous-titre / résumé / image | Un seul champ `text` | M1, M6 |
| Article associé optionnel | Lien texte libre seulement | M1, M6 |
| 3 niveaux priorité (critique/élevée/normale) | 4 niveaux enum non utilisés en admin | M2, M6 |
| 6 modes d'affichage | Ticker seulement | M7–M11 |
| Bandeau (1 seule alerte) | Absent | M8 |
| Hero breaking | Absent | M9 |
| Popup urgence | Absent | M10 |
| Notification Web | Absent | M11 |
| Notification Mobile | Absent (Firebase existe côté abonnement) | M12 |
| Planification / expiration auto | Absent | M3 |
| Historique audit | Absent | M4 |
| Menu Actualité chaude | Menu plat « Breaking News » | M5 |
| API admin dédiée | Proxy Strapi générique | M13 |
| WebSocket mobile | Absent | M14 |
| Dupliquer / Archiver | Partiel (delete seulement) | M6 |

### 2.4 Taux de couverture estimé

| Domaine | Couverture actuelle | Cible v1 |
|---------|--------------------|---------|
| Données CMS | ~15 % | 100 % |
| Admin CRUD | ~25 % | 100 % |
| Affichage web | ~20 % (ticker basique) | 100 % |
| Push & mobile | 0 % | 80 % (Web Push + FCM ; app native = contrat API) |
| Lifecycle auto | 0 % | 100 % |
| Temps réel | 0 % | 100 % (SSE/WebSocket) |

---

## 3. Positionnement fonctionnel

### 3.1 Distinction des contenus

| Type | Nature | Badge / signal | Gestion |
|------|--------|----------------|---------|
| **Article** | Contenu éditorial classique | Rubrique, auteur | `/admin/articles` |
| **Article Premium** | Réservé abonnés | Premium | `isPremium` sur article |
| **Article Sponsorisé** | Financé annonceur | Sponsorisé | Module `CT-DOC-SPONSOR-001` |
| **Breaking News** | Alerte urgente / info prioritaire | 🔴 Breaking | Module présent document |
| **Article `isBreaking`** (legacy) | Flag éditorial sur article | Breaking sur page article | **Conserver** mais ne plus confondre avec entité Breaking News |

### 3.2 Règle de coexistence

- Une **Breaking News** peut exister **sans** article (alerte autonome).
- Une **Breaking News** peut **référencer** un article (`article` relation) — le CTA « Lire l'article » utilise son slug.
- Le flag **`article.isBreaking`** reste utilisable pour le badge sur la page article, mais **ne remplace pas** le module Breaking News pour ticker/bandeau/Hero/push.
- Le ticker front **continue** d'afficher les deux sources en v1 (legacy + entités dédiées), avec bascule progressive via feature flag.

---

## 4. Principes directeurs & règles transverses

### 4.1 Règles métier

| ID | Règle |
|----|-------|
| **R-BN-01** | Une alerte **active** respecte : `startAt ≤ now < expiresAt` (ou `expiresAt` null = manuel) |
| **R-BN-02** | **Bandeau** : une seule alerte visible → la plus **prioritaire**, puis la plus récente |
| **R-BN-03** | **Hero breaking** : réservé priorité **critique** + mode `hero` coché |
| **R-BN-04** | **Ticker** : plusieurs alertes ; tri priorité DESC, date DESC |
| **R-BN-05** | À **expiration** : retrait automatique de tous les canaux ; statut → `expired` |
| **R-BN-06** | **Historique** : jamais supprimer physiquement — archiver (`status=archived`) |
| **R-BN-07** | Push envoyé **une fois** par alerte à l'activation (pas à chaque page view) |
| **R-BN-08** | Modification alerte active → propagation temps réel ≤ 30 s |

### 4.2 Règles techniques

| ID | Règle |
|----|-------|
| **T-BN-01** | API publique `/api/breaking-news` ne retourne que `status=active` dans fenêtre temporelle |
| **T-BN-02** | Routes admin protégées par session `react-dashboard-journal-numerique` |
| **T-BN-03** | Cache CDN public TTL **≤ 60 s** ou invalidation à chaque mutation |
| **T-BN-04** | WebSocket/SSE authentification optionnelle côté mobile ; canal public lecture seule |
| **T-BN-05** | Image breaking : formats jpg/png/webp, max 2 Mo, CDN Strapi uploads |

### 4.3 Feature flags

| Variable | Défaut | Usage |
|----------|--------|-------|
| `BREAKING_NEWS_V2_ENABLED` | `false` | Active nouveau schéma + UI |
| `BREAKING_LEGACY_ARTICLE_MERGE` | `true` | Fusionne `isBreaking` articles dans ticker |
| `BREAKING_PUSH_ENABLED` | `false` | Active envoi FCM + Web Push |
| `BREAKING_WEBSOCKET_ENABLED` | `false` | Active canal temps réel |

---

## 5. Architecture cible

### 5.1 Diagramme

```mermaid
flowchart TB
  subgraph Admin["react-dashboard-journal-numerique"]
    Menu["Actualité chaude"]
    Form["Formulaire breaking"]
    Sched["Alertes programmées"]
    Hist["Historique"]
  end

  subgraph Strapi["strapi-journal-numerique"]
    BN["breaking-news (enrichi)"]
    Log["breaking-news-audit-log"]
    CRON["Expiration cron"]
    WS["SSE / WebSocket hub"]
    PushJob["Push dispatch job"]
  end

  subgraph Web["next-journal-numerique"]
    Ticker["BreakingTicker"]
    Banner["BreakingBanner"]
    Hero["BreakingHero"]
    Popup["BreakingPopup"]
    WebPush["Service Worker"]
  end

  subgraph Mobile["App mobile"]
    Listener["Canal breaking-news"]
    FCM["FCM handler"]
  end

  subgraph Firebase["Firebase / abonnement"]
    FCMCloud["FCM API"]
  end

  Menu --> Form
  Form --> BN
  CRON --> BN
  BN --> Ticker
  BN --> Banner
  BN --> Hero
  BN --> Popup
  PushJob --> FCMCloud
  FCMCloud --> Mobile
  WS --> Listener
  WS --> Web
  BN --> Log
  Sched --> BN
  Hist --> Log
```

### 5.2 Flux activation

```
Admin sauvegarde (status=scheduled, startAt futur)
    → Cron détecte startAt ≤ now → status=active
    → Invalide cache front
    → Émet WS: BREAKING_CREATED
    → Si displayModes inclut mobile_push → PushJob FCM
    → Si web_push → enqueue clients abonnés Web Push

expiresAt atteint
    → Cron → status=expired
    → Retire tous canaux
    → WS: BREAKING_EXPIRED
    → Log audit
```

---

## 6. Index des modules

| Module | Nom | Priorité | Dépend de |
|--------|-----|----------|-----------|
| **M0** | Fondations & correction bugs legacy | P0 | — |
| **M1** | Schéma Strapi enrichi + migration | P0 | M0 |
| **M2** | Priorités & matrice canaux | P0 | M1 |
| **M3** | Lifecycle (programmation, expiration) | P0 | M1 |
| **M4** | Historique & audit log | P0 | M1 |
| **M5** | Menu « Actualité chaude » + routing admin | P0 | M1 |
| **M6** | Admin — liste, création, édition complète | P0 | M2, M5 |
| **M7** | Front — Ticker v2 | P0 | M2, M3 |
| **M8** | Front — Bandeau fixe | P0 | M2 |
| **M9** | Front — Hero breaking | P1 | M2 |
| **M10** | Front — Popup urgence | P1 | M2 |
| **M11** | Notification Web (browser) | P2 | M3 |
| **M12** | Notification Mobile (FCM) | P2 | M3, Firebase |
| **M13** | API admin dédiée + cache public | P0 | M1 |
| **M14** | Temps réel WebSocket/SSE | P1 | M3 |
| **M15** | Tests & recette | P0 | Tous |

---

## 7. Modèle de données cible

### 7.1 Content-type `breaking-news` (enrichissement)

**Fichier :** `strapi-journal-numerique/src/api/breaking-news/content-types/breaking-news/schema.json`

#### Migration depuis schéma actuel

| Champ actuel | Champ cible | Action |
|--------------|-------------|--------|
| `text` | `title` | Renommer + conserver données (`text` → `title`) |
| `link` | `externalUrl` | Renommer ; corriger bug `url` admin |
| `level` | `priority` | Remapper enum (§8.1) |
| `isActive` | `status` | Mapper : true→`active`, false→`disabled` |
| `order` | `sortOrder` | Renommer |
| `publishedDate` | `startAt` | Renommer si présent, sinon `createdAt` |

#### Schéma cible (attributs)

```json
{
  "title": { "type": "string", "required": true, "maxLength": 200 },
  "subtitle": { "type": "string", "maxLength": 300 },
  "summary": { "type": "string", "maxLength": 250 },
  "image": { "type": "media", "allowedTypes": ["images"] },
  "article": {
    "type": "relation",
    "relation": "manyToOne",
    "target": "api::article.article"
  },
  "externalUrl": { "type": "string" },
  "priority": {
    "type": "enumeration",
    "enum": ["critical", "elevated", "normal"],
    "default": "normal",
    "required": true
  },
  "displayModes": {
    "type": "json",
    "default": ["ticker"]
  },
  "status": {
    "type": "enumeration",
    "enum": ["draft", "scheduled", "active", "expired", "archived", "disabled"],
    "default": "draft"
  },
  "startAt": { "type": "datetime" },
  "expiresAt": { "type": "datetime" },
  "popupDurationSec": {
    "type": "enumeration",
    "enum": ["5", "10", "15", "permanent"],
    "default": "10"
  },
  "pushSentAt": { "type": "datetime" },
  "webPushSentAt": { "type": "datetime" },
  "sortOrder": { "type": "integer", "default": 0 },
  "createdByAdmin": { "type": "string" },
  "activatedAt": { "type": "datetime" },
  "expiredAt": { "type": "datetime" },
  "archivedAt": { "type": "datetime" }
}
```

**Validation service :**

- `title` obligatoire (200 car. max).
- Au moins **un** mode d'affichage dans `displayModes`.
- Si `priority=critical` et `hero` ∈ displayModes → OK ; si `priority≠critical` et `hero` coché → **rejeter** ou retirer auto `hero`.
- Résolution URL CTA : `article.slug` → `/article/{slug}` ; sinon `externalUrl` ; sinon pas de lien.
- `summary` obligatoire si `mobile_push` ou `web_push` ∈ displayModes.

### 7.2 Content-type `breaking-news-audit-log`

| Champ | Type |
|-------|------|
| `breakingNews` | relation manyToOne |
| `action` | enum: `created`, `updated`, `activated`, `deactivated`, `expired`, `archived`, `duplicated`, `push_sent`, `deleted_soft` |
| `actorEmail` | string |
| `previousSnapshot` | json |
| `newSnapshot` | json |
| `occurredAt` | datetime |

### 7.3 Payload JSON public (réponse API)

Aligné sur spec utilisateur §17 :

```json
{
  "id": "documentId",
  "title": "Le Président s'adresse à la nation ce soir à 20h",
  "subtitle": "Une allocution spéciale…",
  "summary": "Texte court notifications",
  "image": "https://…",
  "articleId": "docId-or-null",
  "articleSlug": "slug-or-null",
  "externalUrl": "https://…",
  "ctaUrl": "/article/slug-or-external",
  "priority": "critical",
  "displayModes": ["ticker", "banner", "hero", "popup", "web_push", "mobile_push"],
  "status": "active",
  "startAt": "2026-06-11T18:00:00.000Z",
  "expiresAt": "2026-06-11T22:00:00.000Z",
  "popupDurationSec": "10",
  "createdBy": "admin@cameroon-tribune.cm",
  "createdAt": "…",
  "updatedAt": "…"
}
```

---

## 8. Priorités & modes d'affichage

### 8.1 Mapping priorité legacy → cible

| Legacy (`level`) | Cible (`priority`) | Label UI |
|------------------|-------------------|----------|
| `urgent` | `critical` | Critique |
| `major` | `elevated` | Élevée |
| `info` | `normal` | Normale |
| `minor` | `normal` | Normale (ou tag « Flash » interne) |

### 8.2 Matrice priorité × canaux autorisés

| Priorité | Ticker | Bandeau | Hero | Popup | Web Push | Mobile Push |
|----------|--------|---------|------|-------|----------|-------------|
| **Critique** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Élevée** | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ |
| **Normale** | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

L'admin peut **décocher** des canaux autorisés ; il ne peut **pas** cocher un canal interdit par la matrice.

### 8.3 Règles d'affichage par canal

#### Ticker (§7 spec)

- Position : sous header principal (`Header.tsx` → `<BreakingNews />` existant).
- Plusieurs alertes ; séparateur `|`.
- Tri : `priorityWeight DESC`, `startAt DESC`.
- Animation CSS `animate-ticker` (existant).

#### Bandeau fixe (§8 spec)

- **Une seule** alerte : `max(priority)` puis `max(startAt)`.
- Composant nouveau : `BreakingBanner.tsx`.
- Affichage : titre + CTA « Lire ».
- Masquable session (localStorage clé `bn-banner-dismiss-{id}`).

#### Hero breaking (§9 spec)

- Remplace temporairement le Hero `Home.tsx` si alerte critique active avec mode `hero`.
- Composant : `BreakingHero.tsx`.
- Fallback hero éditorial si aucune alerte hero active.

#### Popup urgence (§10 spec)

- Modale centrée ; durée `popupDurationSec` (5/10/15/permanent).
- Une popup à la fois (priorité max).
- Boutons : Lire / Fermer.
- Ne pas réafficher si fermée (localStorage).

#### Notification Web (§11 spec)

- Permission `Notification.requestPermission()` (opt-in).
- Service Worker enregistré (`next-journal-numerique/public/sw-breaking.js` ou extension SW existant).
- Payload : titre + summary + icône CT.

#### Notification Mobile (§12 spec)

- Firebase Cloud Messaging via config `platform-setting` abonnement (déjà présente : `firebaseProjectId`, `firebaseVapidKey`, etc.).
- Topic FCM : `breaking-news-all` ou tokens enregistrés app mobile.
- Payload : `{ title, summary, ctaUrl, breakingId }`.

---

## 9. Modules détaillés

---

### M0 — Fondations & correction bugs legacy

**Objectif :** Stabiliser l'existant avant migration majeure.

#### M0.1 Correctifs immédiats (hotfix)

| Fichier | Correction |
|---------|------------|
| `BreakingNewsForm.tsx` | Envoyer `link` au lieu de `url` (ou alias côté API) |
| `BreakingNewsClient.tsx` | Idem création rapide |
| `useBreakingNews()` | Tri secondaire : `level` priority puis `order` |

#### M0.2 Critères d'acceptation

- [ ] Lien URL persisté et visible dans le ticker front
- [ ] Niveau `urgent` affiche badge URGENT (déjà OK)

---

### M1 — Schéma Strapi enrichi + migration

**Fichiers :**

```
strapi-journal-numerique/src/api/breaking-news/content-types/breaking-news/schema.json
strapi-journal-numerique/src/api/breaking-news/services/breaking-news.ts  (validations)
strapi-journal-numerique/scripts/migrate-breaking-news-v2.js
strapi-journal-numerique/src/api/breaking-news-audit-log/...
```

#### M1.1 Script migration

1. `text` → `title`
2. `link` → `externalUrl`
3. `level` → `priority` (table §8.1)
4. `isActive=true` + pas de dates → `status=active`, `startAt=now`
5. `isActive=false` → `status=disabled`

#### M1.2 Critères d'acceptation

- [ ] Migration idempotente sur VPS staging
- [ ] API Strapi retourne nouveaux champs sans casser front legacy (compat layer)

---

### M2 — Priorités & matrice canaux

**Fichier :** `strapi-journal-numerique/src/api/breaking-news/services/display-rules.ts`

```typescript
export function allowedDisplayModes(priority: Priority): DisplayMode[]
export function sanitizeDisplayModes(priority: Priority, modes: DisplayMode[]): DisplayMode[]
export function priorityWeight(p: Priority): number  // critical=3, elevated=2, normal=1
```

**Admin :** cases à cocher dynamiques (grisées si interdites).

---

### M3 — Lifecycle (programmation, expiration)

**Cron :** `breaking-lifecycle-tick` (toutes les **5 min** — breaking = temps réel)

```
scheduled + startAt ≤ now → active, activatedAt=now, trigger push/WS
active + expiresAt ≤ now → expired, expiredAt=now, WS BREAKING_EXPIRED
```

**Fichiers :**

```
strapi-journal-numerique/src/api/breaking-news/services/lifecycle-runner.ts
strapi-journal-numerique/src/index.ts  (register cron)
react-dashboard-journal-numerique/.../programmees/page.tsx  (liste status=scheduled)
```

**Activation manuelle admin :** bouton « Activer maintenant » → force `startAt=now`, `status=active`.

**Désactivation :** → `status=disabled` (retrait immédiat canaux).

---

### M4 — Historique & audit log

**Page :** `/admin/actualite-chaude/historique`

Colonnes : titre, priorité, statut final, auteur, créé le, activé le, expiré le, durée active, modes utilisés.

Filtres : date, priorité, auteur, statut.

Chaque mutation admin → entrée `breaking-news-audit-log`.

**Règle :** pas de DELETE physique — soft archive uniquement.

---

### M5 — Menu « Actualité chaude »

**Fichier :** `react-dashboard-journal-numerique/components/AdminSidebar.tsx`

Remplacer entrée isolée par section :

```typescript
{
  label: "Actualité chaude",
  icon: Flame,
  children: [
    { href: "/admin/actualite-chaude/breaking-news", label: "Breaking News" },
    { href: "/admin/actualite-chaude/programmees", label: "Alertes programmées" },
    { href: "/admin/actualite-chaude/historique", label: "Historique" },
  ],
}
```

**Redirects :**

- `/admin/breaking-news` → `/admin/actualite-chaude/breaking-news`
- `/admin/breaking-news/nouveau` → `/admin/actualite-chaude/breaking-news/nouveau`

---

### M6 — Admin CRUD complet

#### M6.1 Liste (`BreakingNewsClient` v2)

| Colonne | Source |
|---------|--------|
| Titre | `title` |
| Priorité | badge coloré |
| Statut | draft/scheduled/active/expired/archived |
| Date début | `startAt` |
| Date expiration | `expiresAt` |
| Auteur | `createdByAdmin` |
| Modes | chips ticker/bandeau/… |

**Actions :** Consulter · Modifier · Dupliquer · Activer · Désactiver · Archiver · Supprimer (soft)

#### M6.2 Formulaire création / édition

**Sections :**

1. **Informations générales** — titre*, sous-titre, résumé*, image
2. **Lien** — article associé (autocomplete) OU URL externe
3. **Priorité** — radio Critique / Élevée / Normale
4. **Modes d'affichage** — checkboxes (matrice M2)
5. **Planification** — startAt*, expiresAt, statut
6. **Popup** — durée (si popup coché)

**Dupliquer :** clone avec `status=draft`, titre suffixé « (copie) », dates vides.

#### M6.3 Fichiers cibles

```
react-dashboard-journal-numerique/app/admin/actualite-chaude/breaking-news/...
react-dashboard-journal-numerique/components/pages/breaking/BreakingNewsForm.tsx
react-dashboard-journal-numerique/components/pages/breaking/BreakingNewsTable.tsx
react-dashboard-journal-numerique/components/pages/breaking/BreakingPrioritySelect.tsx
react-dashboard-journal-numerique/components/pages/breaking/DisplayModesCheckboxes.tsx
react-dashboard-journal-numerique/components/pages/breaking/ArticlePicker.tsx
```

---

### M7 — Front Ticker v2

**Fichier :** `next-journal-numerique/components/BreakingNews.tsx` (refactor)

- Source : `GET /api/breaking-news?channel=ticker` (ou hook enrichi)
- Filtre : `displayModes` contient `ticker`, `status=active`, fenêtre dates
- Tri priorité + date
- Label 🔴 **BREAKING NEWS** si ≥1 critical
- Conserve merge legacy `useBreakingArticles()` si flag `BREAKING_LEGACY_ARTICLE_MERGE`

**Dismiss persistant :** localStorage `bn-ticker-hidden-until` (session 24h ou par alerte).

---

### M8 — Front Bandeau fixe

**Nouveau :** `next-journal-numerique/components/BreakingBanner.tsx`

Intégration : entre `<Header />` et contenu page (ou dans Header niveau 2).

```tsx
// app/layout.tsx ou Header.tsx
<BreakingBanner />
<BreakingNews />  // ticker en dessous si les deux actifs
```

Règle une seule alerte (§8.2).

---

### M9 — Front Hero breaking

**Nouveau :** `next-journal-numerique/components/BreakingHero.tsx`

**Fichier :** `next-journal-numerique/src-pages/Home.tsx`

```typescript
const breakingHero = useBreakingHero(); // critical + hero mode
const heroArticle = breakingHero ?? featuredPool[0] ?? …
```

UI spec §9 : encadré rouge, titre, sous-titre, CTA « Lire l'article ».

---

### M10 — Front Popup urgence

**Nouveau :** `next-journal-numerique/components/BreakingPopup.tsx`

- Portail React (`createPortal`)
- Timer auto-close sauf `permanent`
- Accessibilité : focus trap, Esc ferme
- z-index > modales existantes

---

### M11 — Notification Web

**Prérequis :** HTTPS, Service Worker, VAPID key (Firebase ou standalone).

**Fichiers :**

```
next-journal-numerique/public/sw-breaking.js
next-journal-numerique/lib/breakingWebPush.ts
next-journal-numerique/components/BreakingPushPrompt.tsx  (opt-in discret)
react-dashboard-journal-numerique → déclenchement côté serveur à activation
```

**Flow :**

1. Utilisateur accepte notifications navigateur
2. Token/souscription stocké (localStorage ou API préférences utilisateur)
3. À activation breaking avec `web_push` → backend envoie notification

**Note v1 :** si pas de compte utilisateur CT, broadcast via Service Worker + API Push standard limitée ; documenter fallback « notification in-app » toast.

---

### M12 — Notification Mobile (FCM)

**Réutilisation infra abonnement :**

- Config Firebase dans `platform-setting` (`pushNotificationsEnabled`, clés Firebase)
- Nouveau job : `strapi-journal-numerique` ou `react-dashboard-journal-numerique` appelle FCM HTTP v1

**Fichiers :**

```
strapi-journal-numerique/src/services/fcm-breaking-push.ts
strapi-journal-numerique/src/api/breaking-news/services/push-dispatch.ts
```

**Payload FCM :**

```json
{
  "notification": {
    "title": "🔴 Cameroon Tribune",
    "body": "{{summary}}"
  },
  "data": {
    "type": "BREAKING_NEWS",
    "breakingId": "{{id}}",
    "ctaUrl": "{{ctaUrl}}"
  },
  "topic": "breaking-news"
}
```

**Idempotence :** `pushSentAt` non null → ne pas renvoyer sauf action admin « Renvoyer push ».

---

### M13 — API Backend (contrat)

Voir [§10](#10-api-backend-contrat) pour détail routes.

**Cache :** route publique avec header `Cache-Control: public, max-age=60` + tag invalidation.

**Proxy admin :** `react-dashboard-journal-numerique/app/api/breaking-news/[...path]/route.ts` — validation session admin.

---

### M14 — Temps réel WebSocket/SSE

**Canal :** `breaking-news`

**Événements :**

```json
{ "type": "BREAKING_CREATED", "payload": { /* BreakingNewsPublic */ } }
{ "type": "BREAKING_UPDATED", "payload": { /* … */ } }
{ "type": "BREAKING_EXPIRED", "payload": { "id": "…" } }
```

**Implémentation recommandée v1 :** SSE (`GET /api/breaking-news/stream`) — plus simple derrière nginx.

**Front :** `useBreakingNewsStream()` invalidates SWR/React Query cache.

**Mobile :** client écoute SSE ou WebSocket natif ; reconnect exponential backoff.

**Fichiers :**

```
strapi-journal-numerique/src/api/breaking-news/controllers/stream.ts
next-journal-numerique/lib/breakingStream.ts
```

---

### M15 — Tests & recette

Voir [§13](#13-plan-de-tests--critères-dacceptation).

---

## 10. API Backend (contrat)

### 10.1 Routes publiques (front + mobile)

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/breaking-news` | Liste alertes **actives** (fenêtre temporelle) |
| GET | `/api/breaking-news/:id` | Détail une alerte |
| GET | `/api/breaking-news/active/by-channel/:channel` | Filtre `ticker\|banner\|hero\|popup` |
| GET | `/api/breaking-news/stream` | SSE temps réel (M14) |

**Query params liste :**

- `channel` — filtre displayModes
- `priority` — filtre optionnel
- `limit` — default 20

### 10.2 Routes admin (react-dashboard-journal-numerique proxy)

| Méthode | Route | Description |
|---------|-------|-------------|
| GET | `/api/admin/breaking-news` | Liste complète (tous statuts) |
| GET | `/api/admin/breaking-news/:id` | Détail + audit trail |
| POST | `/api/admin/breaking-news` | Création |
| PUT | `/api/admin/breaking-news/:id` | Modification |
| DELETE | `/api/admin/breaking-news/:id` | Soft archive |
| POST | `/api/admin/breaking-news/:id/activate` | Activation immédiate |
| POST | `/api/admin/breaking-news/:id/deactivate` | Désactivation |
| POST | `/api/admin/breaking-news/:id/duplicate` | Dupliquer |
| POST | `/api/admin/breaking-news/:id/resend-push` | Renvoyer push (M12) |

**Note :** les routes admin peuvent proxifier Strapi avec enrichissement audit, ou utiliser controllers Strapi custom avec middleware auth.

### 10.3 Compatibilité Strapi existante

Pendant transition :

- `/api/breaking-news-items` reste actif (alias deprecated)
- Mapping champs legacy dans controller custom

---

## 11. Application mobile & temps réel

### 11.1 État actuel

- Pas d'app mobile native dans le monorepo CT (`next-journal-numerique/app/mobile` = page institutionnelle).
- Firebase configuré côté **abonnement** (notifications éditions / abonnés).
- **Contrat API** ci-dessous pour équipe mobile externe.

### 11.2 Contrat consommation mobile

| Besoin | Endpoint / canal |
|--------|------------------|
| Liste active | `GET /api/breaking-news` |
| Détail | `GET /api/breaking-news/{id}` |
| Temps réel | SSE `/api/breaking-news/stream` ou WS `wss://…/breaking-news` |
| Push | FCM topic `breaking-news` |

### 11.3 Événements synchronisation

| Event | Action app mobile |
|-------|-----------------|
| `BREAKING_CREATED` | Afficher bandeau + notification locale si app foreground |
| `BREAKING_UPDATED` | Rafraîchir bandeau / cache |
| `BREAKING_EXPIRED` | Retirer bandeau, retirer de la liste active |

### 11.4 UI mobile recommandée

- Bandeau rouge persistant sous status bar (équivalent web bandeau).
- Tap → ouvre `ctaUrl` in-app WebView ou deep link article.
- Centre notifications : historique 7 derniers jours (API historique admin filtrée par token app si auth).

---

## 12. Matrice de dépendances & sprints

### 12.1 Graphe

```
M0 → M1 → M2 → M3 → M13
          ↘ M4 → M5 → M6
M2 → M7 → M8 → M9 → M10
M3 → M11, M12, M14
M15 transversal
```

### 12.2 Sprints (5 semaines)

| Sprint | Modules | Livrable |
|--------|---------|----------|
| **S1** | M0, M1, M13 (API publique) | Schéma + migration + API liste active |
| **S2** | M2, M3, M4, M5, M6 | Admin complet + lifecycle + historique |
| **S3** | M7, M8, M9, M10 | Tous affichages web |
| **S4** | M14, M11, M12 | Temps réel + push |
| **S5** | M15 | Recette + durcissement prod |

### 12.3 MVP (3 semaines)

1. M0 hotfix lien + M1 schéma
2. M3 expiration auto + M6 formulaire complet
3. M7 ticker v2 + M8 bandeau + M9 hero critique
4. Reporter push mobile et popup en S4

---

## 13. Plan de tests & critères d'acceptation

### 13.1 Critères d'acceptation globaux (spec §18)

| # | Critère | Module test |
|---|---------|-------------|
| CA-01 | Création breaking depuis CMS | M6 |
| CA-02 | Apparition automatique site web (ticker minimum) | M7 |
| CA-03 | Apparition app mobile (API + bandeau contractuel) | M14 + contrat §11 |
| CA-04 | Notifications push envoyées | M12 |
| CA-05 | Priorités respectées (bandeau = max priority) | M2, M8 |
| CA-06 | Expiration automatique fonctionne | M3 |
| CA-07 | Mises à jour propagées temps réel ≤ 30 s | M14 |
| CA-08 | Historique conservé | M4 |
| CA-09 | Aucune intervention technique pour publier/retirer | M3, M6 |

### 13.2 Scénarios détaillés

#### Priorité critique + Hero

| ID | Étapes | Résultat |
|----|--------|----------|
| BN-C01 | Créer alerte critique, modes hero+ticker, activer | Hero homepage remplacé |
| BN-C02 | Expirer alerte | Hero redevient éditorial featured |

#### Bandeau unique

| ID | Étapes | Résultat |
|----|--------|----------|
| BN-B01 | 2 alertes élevées actives | Bandeau affiche la plus récente si même priorité |
| BN-B02 | 1 critique + 1 élevée | Bandeau affiche critique |

#### Expiration

| ID | Étapes | Résultat |
|----|--------|----------|
| BN-E01 | expiresAt dans 2 min | Disparition auto ticker+bandeau+hero |
| BN-E02 | Statut → expired dans admin | Visible historique, invisible public |

#### Push

| ID | Étapes | Résultat |
|----|--------|----------|
| BN-P01 | Activer avec mobile_push | 1 notification FCM, `pushSentAt` renseigné |
| BN-P02 | Réactiver sans resend | Pas de second push |

#### Temps réel

| ID | Étapes | Résultat |
|----|--------|----------|
| BN-R01 | Client SSE connecté, admin active alerte | Event BREAKING_CREATED reçu < 30 s |
| BN-R02 | Expiration cron | Event BREAKING_EXPIRED |

### 13.3 Non-régression legacy

| ID | Test |
|----|------|
| BN-L01 | Articles `isBreaking=true` toujours visibles ticker si flag legacy ON |
| BN-L02 | Badge breaking sur page article inchangé |
| BN-L03 | Redirect `/admin/breaking-news` fonctionne |

---

## 14. Annexes

### Annexe A — Fichiers existants (référence implémentation)

| Fichier | Rôle |
|---------|------|
| `strapi-journal-numerique/.../breaking-news/schema.json` | Schéma actuel à migrer |
| `react-dashboard-journal-numerique/app/admin/breaking-news/*` | Admin actuel |
| `next-journal-numerique/components/BreakingNews.tsx` | Ticker actuel |
| `next-journal-numerique/lib/hooks.ts` | `useBreakingNews`, `useBreakingArticles` |
| `next-journal-numerique/components/Header.tsx` | Intègre `<BreakingNews />` |
| `react-dashboard-journal-numerique/components/AdminSidebar.tsx` | Menu à restructurer |

### Annexe B — Variables d'environnement

| Variable | Projet | Description |
|----------|--------|-------------|
| `BREAKING_NEWS_V2_ENABLED` | tous | Feature flag principal |
| `BREAKING_LEGACY_ARTICLE_MERGE` | next-journal-numerique | Fusion articles isBreaking |
| `BREAKING_PUSH_ENABLED` | strapi-journal-numerique | Active FCM |
| `BREAKING_WEBSOCKET_ENABLED` | strapi-journal-numerique | Active SSE |
| `FIREBASE_*` | strapi-journal-numerique / abonnement | Réutiliser clés platform-setting |

### Annexe C — Mapping UI admin ↔ spec utilisateur

| Spec § | Champ spec | Champ implémentation |
|--------|------------|---------------------|
| 4.2 | Titre | `title` |
| 4.2 | Sous-titre | `subtitle` |
| 4.2 | Résumé | `summary` |
| 4.2 | Image | `image` |
| 4.2 | Article associé | `article` (relation) |
| 4.2 | URL personnalisée | `externalUrl` |
| 5 | Priorité | `priority` |
| 6 | Modes d'affichage | `displayModes[]` |
| 13 | Date début / expiration | `startAt`, `expiresAt` |
| 10 | Durée popup | `popupDurationSec` |

### Annexe D — Prompts d'implémentation IA (par module)

**Prompt M1 :**
> Implémente M1 du CDC `CT-DOC-BREAKING-001` : migre le content-type `breaking-news` dans `strapi-journal-numerique` selon §7, script migration `text→title`, `link→externalUrl`, corrige BUG-BN-01, ajoute `breaking-news-audit-log`.

**Prompt M6 :**
> Implémente M6 : hub Actualité chaude dans `react-dashboard-journal-numerique` avec formulaire complet (§6.2), liste colonnes §4.1, actions dupliquer/archiver, redirects depuis `/admin/breaking-news`.

**Prompt M7-M10 :**
> Implémente affichages front breaking selon CDC BREAKING-001 §8.3 : refactor ticker, ajoute BreakingBanner, BreakingHero (override Home), BreakingPopup.

**Prompt M14 :**
> Implémente SSE `/api/breaking-news/stream` et hook `useBreakingNewsStream` avec events BREAKING_CREATED/UPDATED/EXPIRED.

### Annexe E — Documents liés

| Document | Chemin |
|----------|--------|
| Plan test CT | `ct/documentation/plan-test-ct-complet.md` |
| Articles sponsorisés | `ct/documentation/cahier-charges-articles-sponsorises.md` |
| Architecture CT | `ct/next-journal-numerique/documentation/ARCHITECTURE_TECHNIQUE.md` |
| Spec admin (modèle) | `ct/react-dashboard-journal-numerique/documentation/multimedia-form-spec.md` |

### Annexe F — Extension plan test CT

Ajouter section **2.x Actualité chaude / Breaking News** dans `plan-test-ct-complet.md` avec IDs `BN-*` du §13.2.

---

## Historique des versions

| Version | Date | Changements |
|---------|------|-------------|
| 1.0.0 | 2026-06-11 | Version initiale — audit intégration + 15 modules + contrat API/mobile |

---

*Fin du cahier des charges `CT-DOC-BREAKING-001`.*
