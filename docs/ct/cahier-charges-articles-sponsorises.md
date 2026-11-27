# Cahier des charges modulaire — Articles sponsorisés (Version intégrale)

| Attribut | Valeur |
|----------|--------|
| **Référence** | `CT-DOC-SPONSOR-001` |
| **Version** | 1.1.0 |
| **Date** | 2026-06-11 |
| **Statut** | 📋 Spécification — prêt pour implémentation pas à pas |
| **Périmètre** | `strapi-journal-numerique` (Strapi) · `react-dashboard-journal-numerique` (admin) · `next-journal-numerique` (public) |
| **Hors périmètre v1** | Portail self-service annonceur externe (auth dédiée) — prévu M11 en mode admin-only, portail annonceur en M7 phase 2 |

---

## Table des matières

1. [Synthèse exécutive](#1-synthèse-exécutive)
2. [État existant & écarts](#2-état-existant--écarts)
3. [Principes directeurs & règles transverses](#3-principes-directeurs--règles-transverses)
4. [Architecture cible](#4-architecture-cible)
5. [Index des modules](#5-index-des-modules)
6. [Modèles de forfait (référence métier + grille tarifaire)](#6-modèles-de-forfait-référence-métier)
7. [Modules détaillés](#7-modules-détaillés)
8. [Matrice de dépendances & ordre d'implémentation](#8-matrice-de-dépendances--ordre-dimplémentation)
9. [Plan de tests par module](#9-plan-de-tests-par-module)
10. [Annexes](#10-annexes)

---

## 1. Synthèse exécutive

### 1.1 Objectif produit

Mettre en place un **module Articles sponsorisés** permettant à la rédaction et à la régie publicitaire de :

- Associer **obligatoirement** un article à un **annonceur** pour activer le sponsoring ;
- Gérer **4 modèles de diffusion** (evergreen, mise en avant temporaire, archivage auto, dépublication complète) ;
- **Découpler** badge sponsorisé, mise en avant (`isFeatured`) et visibilité publique ;
- **Mesurer** les performances (vues, clics sortants, temps de lecture) par article et par annonceur ;
- **Conserver à vie** les statistiques historiques, même après dépublication ou archivage ;
- Offrir un **Dashboard dédié** avec exports CSV/PDF.

### 1.2 Livrable utilisateur clé

Un nouvel item de menu principal dans `react-dashboard-journal-numerique` :

```
Articles sponsorisés  →  /admin/articles-sponsorises
```

Ce hub regroupe : liste des campagnes actives/passées, statistiques, exports, actions de re-boost (modèle 1).

### 1.3 Stack technique (rappel)

| Couche | Projet | Rôle |
|--------|--------|------|
| CMS | `ct/strapi-journal-numerique` | Schémas Strapi, API REST, jobs lifecycle |
| Admin | `ct/react-dashboard-journal-numerique` | Dashboard, formulaires, exports |
| Public | `ct/next-journal-numerique` | Affichage, tracking client, badges |

Entité **Annonceur** existante : `api::advertiser.advertiser` (régie display). **Réutiliser** — ne pas dupliquer.

---

## 2. État existant & écarts

### 2.1 Ce qui existe déjà

| Élément | Emplacement | Limitation actuelle |
|---------|-------------|---------------------|
| `isSponsored` (boolean) | `strapi-journal-numerique/.../article/schema.json` | Simple flag, sans annonceur obligatoire, sans forfait |
| `isFeatured` (boolean) | idem | Pas de timer, pas de découplage sponsoring |
| `isArchived` (boolean) | idem | Archivage manuel, non lié au cycle sponsoring |
| `views` (integer) | idem | Compteur global, non historisé par jour |
| Annonceur | `api::advertiser.advertiser` | Lié aux bannières/réservations display, pas aux articles |
| Badge « Sponsorisé » | `next-journal-numerique` (`Article.tsx`, `Home.tsx`) | Basé sur `isSponsored` statique |
| Featured homepage | `next-journal-numerique/lib/strapi.ts` → `getFeaturedArticles()` | Filtre `isFeatured: true` sans date |
| Switch « Sponsorisé » | `react-dashboard-journal-numerique/.../ArticleForm.tsx` | Pas de workflow forfait |

### 2.2 Écarts à combler

| # | Écart | Module correcteur |
|---|-------|-------------------|
| E1 | Pas de relation Article ↔ Annonceur | M1 |
| E2 | Pas de modèle de forfait / dates de campagne | M2 |
| E3 | Pas de job automatique fin de campagne | M3 |
| E4 | Pas de tracking événementiel (clics, temps lecture) | M4 |
| E5 | Pas d'agrégats + cache stats | M5 |
| E6 | Pas de Dashboard dédié | M6 |
| E7 | Pas d'exports CSV/PDF | M8 |
| E8 | Featured sans expiration | M3 + M9 |
| E9 | Stats perdues si article dépublié | M4 (règle immuabilité) |

---

## 3. Principes directeurs & règles transverses

### 3.1 Règles métier non négociables

| ID | Règle |
|----|-------|
| **R-01** | Un article **ne peut pas** être sponsorisé sans `advertiser` renseigné (relation obligatoire). |
| **R-02** | Les **statistiques historiques** ne sont **jamais supprimées** ni recalculées rétroactivement lors d'un changement de statut éditorial. |
| **R-03** | `isFeatured` et `isSponsored` (ou équivalent métier) sont **des booléens autonomes** — jamais couplés dans une seule variable. |
| **R-04** | La fin de campagne **ne doit pas** effacer les données analytics ; seules les règles de **visibilité publique** changent. |
| **R-05** | Toute action automatique (cron) doit produire une **entrée d'audit** (`sponsored-lifecycle-log`). |
| **R-06** | Les exports (CSV/PDF) incluent les articles **dépubliés/archivés** tant que l'admin/annonceur y a droit. |

### 3.2 Règles techniques

| ID | Règle |
|----|-------|
| **T-01** | Les événements analytics sont **append-only** (table/collection dédiée, pas de UPDATE destructif). |
| **T-02** | Les agrégats journaliers sont **pré-calculés** (cache) ; le temps réel n'incrémente que le **jour courant**. |
| **T-03** | Le front public **ne doit jamais** exposer les stats brutes annonceur. |
| **T-04** | Les jobs lifecycle s'exécutent via **cron Strapi** ou **route admin protégée** + scheduler VPS (minimum : toutes les 15 min). |
| **T-05** | Compatibilité ascendante : articles existants avec `isSponsored=true` sans campagne → traités comme **non conformes** ; migration les rattache à un annonceur « Legacy » ou désactive le flag. |

### 3.3 Glossaire

| Terme | Définition |
|-------|------------|
| **Campagne sponsoring** | Enregistrement `sponsored-campaign` liant article + annonceur + forfait + dates |
| **Boost** | Période où `isFeatured=true` (mise en avant zones fort trafic) |
| **Badge sponsorisé** | Label visuel « Sponsorisé » + éventuellement mention annonceur |
| **Re-boost** | Réactivation manuelle du boost sur un article evergreen |
| **Longue traîne** | Article publié, non featured, toujours indexable (modèle 1 phase 3) |

---

## 4. Architecture cible

### 4.1 Diagramme de flux de données

```mermaid
flowchart TB
  subgraph Admin["react-dashboard-journal-numerique"]
    Menu["Menu Articles sponsorisés"]
    Dash["Dashboard stats"]
    Form["Formulaire campagne"]
    Export["Export CSV/PDF"]
  end

  subgraph Strapi["strapi-journal-numerique Strapi"]
    SC["sponsored-campaign"]
    ART["article"]
    ADV["advertiser"]
    EVT["sponsored-analytics-event"]
    AGG["sponsored-analytics-daily"]
    LOG["sponsored-lifecycle-log"]
    CRON["Lifecycle cron"]
  end

  subgraph Public["next-journal-numerique"]
    Track["Beacon tracking"]
    Display["Affichage badge/featured"]
    ArticlePage["Page article"]
  end

  Menu --> Form
  Form --> SC
  SC --> ART
  SC --> ADV
  Dash --> AGG
  Export --> AGG
  ArticlePage --> Track
  Track --> EVT
  CRON --> SC
  CRON --> ART
  CRON --> LOG
  EVT --> AGG
  Display --> ART
  Display --> SC
```

### 4.2 Modèle conceptuel (relations)

```
advertiser 1 ──< sponsored-campaign >── 1 article
                      │
                      ├── sponsorshipModel (enum: evergreen | featured_window | auto_archive | full_unpublish)
                      ├── startAt, endAt (nullable selon modèle)
                      ├── boostDays, boostEndsAt
                      ├── isPermanentBadge (bool)
                      ├── rebroadcasts[] (re-boost history)
                      └── status (draft | scheduled | active | boost_ended | completed | cancelled)

sponsored-campaign 1 ──< sponsored-analytics-event (many, append-only)
sponsored-campaign 1 ──< sponsored-analytics-daily (one per day, aggregated)
```

---

## 5. Index des modules

| Module | Nom | Priorité | Dépend de | Livrable principal |
|--------|-----|----------|-----------|-------------------|
| **M0** | Fondations & conventions | P0 | — | Conventions nommage, env, feature flag |
| **M1** | Données Strapi — entités core | P0 | M0 | Content-types + migrations |
| **M2** | Forfaits & modèles (4 types) | P0 | M1 | Enum, validation, règles par modèle |
| **M3** | Moteur lifecycle (cron) | P0 | M2 | Jobs fin boost, fin campagne, archivage |
| **M4** | Tracking événementiel | P0 | M1 | API collecte + events immuables |
| **M5** | Agrégats & cache stats | P1 | M4 | Rollup journalier, lecture dashboard |
| **M6** | Dashboard admin | P0 | M2, M5 | Menu + pages `/admin/articles-sponsorises/*` |
| **M7** | Vue annonceur (dashboard) | P2 | M6 | Filtre par annonceur, accès restreint |
| **M8** | Exports CSV/PDF | P1 | M5, M6 | Routes export + templates PDF |
| **M9** | Front public — affichage | P0 | M2, M3 | Badges, featured, 404/archivé |
| **M10** | Re-boost (evergreen) | P2 | M3, M6 | Action admin + timer boost |
| **M11** | Permissions & sécurité | P0 | M1 | Rôles admin vs régie vs annonceur |
| **M12** | Tests & recette | P0 | Tous | Checklist QA par module |

---

## 6. Modèles de forfait (référence métier)

### 6.1 Tableau comparatif

| Modèle | Code enum | Badge après fin | Featured après fin | Visibilité publique après fin | URL directe après fin |
|--------|-----------|-----------------|--------------------|------------------------------|----------------------|
| **1 — Evergreen** | `evergreen` | ✅ Permanent | ❌ Auto OFF après boost | ✅ Publié, flux + SEO | ✅ |
| **2 — Mise en avant temporaire** | `featured_window` | ❌ OFF | ❌ OFF | ✅ Article normal | ✅ |
| **3 — Archivage auto** | `auto_archive` | ❌ OFF | ❌ OFF | ❌ Retiré listes/catégories | ✅ Lien direct seulement |
| **4 — Dépublication complète** | `full_unpublish` | ❌ OFF | ❌ OFF | ❌ 404 / redirect | ❌ |

### 6.2 Machine à états — Modèle 1 (Evergreen)

```
[scheduled] ──(startAt)──> [active + boost ON]
                                │
                    (boostEndsAt = startAt + boostDays)
                                │
                                v
                         [active + boost OFF]  ← phase longue traîne
                                │
                    (option: admin re-boost) ──> [active + boost ON] (timer reset)
                                │
                         (fin contrat optionnelle si endAt défini — rare pour evergreen)
```

**Champs clés modèle 1 :**

| Champ | Type | Rôle |
|-------|------|------|
| `isPermanentBadge` | boolean | = `true` → badge sponsorisé à vie |
| `boostDays` | integer | Durée boost initial (3, 5, 7…) |
| `boostEndsAt` | datetime | Calculé à la publication |
| `isFeatured` (sur article) | boolean | Piloté par cron / re-boost, **indépendant** du badge |

### 6.3 Machine à états — Modèle 2 (Featured window)

```
[scheduled] ──(startAt)──> [active: badge ON + featured ON]
                                │
                           (endAt)
                                │
                                v
                         [completed: badge OFF + featured OFF, article published]
```

### 6.4 Machine à états — Modèle 3 (Auto archive)

```
[scheduled] ──(startAt)──> [active: badge ON + featured ON + lists visible]
                                │
                           (endAt)
                                │
                                v
                         [completed: badge OFF + isArchived=true + hidden from lists]
```

### 6.5 Machine à états — Modèle 4 (Full unpublish)

```
[scheduled] ──(startAt)──> [active: badge ON + featured ON + published]
                                │
                           (endAt)
                                │
                                v
                         [completed: unpublished (draft) + badge OFF + 404 public]
```

---

### 6.6 Grille tarifaire par modèle (tarifs indicatifs HT)

> **Note :** Ces tarifs sont des valeurs de référence configurées dans l'admin (`adPackage`). Ils pré-remplissent le wizard étape 4 mais restent modifiables avant validation. La grille est stockée dans `api::ad-package.ad-package` (entité existante régie display).

| Modèle | Code | Boost | Durée campagne | Tarif indicatif HT | Renouvellement |
|--------|------|-------|----------------|--------------------|----------------|
| **1 — Evergreen** | `evergreen` | 3 j | Permanent (sans `endAt`) | **75 000 XAF** | Re-boost +3j = **25 000 XAF** |
| **1 — Evergreen** | `evergreen` | 7 j | Permanent | **120 000 XAF** | Re-boost +7j = **50 000 XAF** |
| **2 — Mise en avant temporaire** | `featured_window` | Toute la durée | 7 jours | **60 000 XAF** | — |
| **2 — Mise en avant temporaire** | `featured_window` | Toute la durée | 14 jours | **100 000 XAF** | — |
| **2 — Mise en avant temporaire** | `featured_window` | Toute la durée | 30 jours | **180 000 XAF** | — |
| **3 — Archivage auto** | `auto_archive` | 5 j | 30 jours puis archivé | **90 000 XAF** | — |
| **4 — Dépublication complète** | `full_unpublish` | 3 j | 14 jours puis 404 | **50 000 XAF** | — |

**Règles tarifaires :**

- Tous les prix sont **HT en FCFA (XAF)**. TVA applicable selon réglementation camerounaise.
- Tarif **dégressif** si l'annonceur a ≥ 3 campagnes actives simultanément : **−10 %** sur toute nouvelle campagne.
- **`adPackage`** à créer pour chaque ligne du tableau ci-dessus — le wizard sélectionne le package à l'étape 3 et pré-remplit `priceAmount`, `boostDays`, `endAt` calculé.
- Le champ `priceAmount` sur `sponsored-campaign` est la **valeur contractuelle finale** (peut différer du tarif indicatif après négociation).

#### 6.6.1 Forfaits `adPackage` à créer dans Strapi

```
Evergreen Boost 3j       → boostDays: 3,  endAt: null,      price: 75000,  currency: XAF
Evergreen Boost 7j       → boostDays: 7,  endAt: null,      price: 120000, currency: XAF
Featured 7j              → boostDays: 7,  duration: 7d,     price: 60000,  currency: XAF
Featured 14j             → boostDays: 14, duration: 14d,    price: 100000, currency: XAF
Featured 30j             → boostDays: 30, duration: 30d,    price: 180000, currency: XAF
Archive 30j              → boostDays: 5,  duration: 30d,    price: 90000,  currency: XAF
Full Unpublish 14j       → boostDays: 3,  duration: 14d,    price: 50000,  currency: XAF
```

---

## 7. Modules détaillés

---

### M0 — Fondations & conventions

**Objectif :** Aligner l'équipe et préparer l'implémentation sans régression.

#### M0.1 Feature flag

| Variable | Défaut | Usage |
|----------|--------|-------|
| `SPONSORED_ARTICLES_ENABLED` | `false` | Active menu dashboard + tracking front |
| `SPONSORED_LIFECYCLE_CRON_ENABLED` | `false` | Active jobs Strapi |

Fichiers : `.env` strapi-journal-numerique, react-dashboard-journal-numerique, next-journal-numerique + `docker-compose.vps.yml`.

#### M0.2 Conventions de nommage

| Couche | Convention | Exemple |
|--------|------------|---------|
| Strapi UID | `api::sponsored-*` | `api::sponsored-campaign.sponsored-campaign` |
| Routes admin | `/admin/articles-sponsorises/...` | kebab-case français |
| API custom | `/api/sponsored/...` | proxy react-dashboard-journal-numerique |
| Events | `sponsored.{view\|click\|read_time}` | — |

#### M0.3 Critères d'acceptation M0

- [ ] Feature flags documentés dans ce CDC et `.env.example` de chaque projet
- [ ] Branche Git `feat/sponsored-articles` + label PR `module/Mx`

---

### M1 — Données Strapi — entités core

**Objectif :** Créer le modèle de données persistant, compatible Strapi 5.

**Fichiers cibles :**

```
strapi-journal-numerique/src/api/sponsored-campaign/content-types/sponsored-campaign/schema.json
strapi-journal-numerique/src/api/sponsored-analytics-event/content-types/.../schema.json
strapi-journal-numerique/src/api/sponsored-analytics-daily/content-types/.../schema.json
strapi-journal-numerique/src/api/sponsored-lifecycle-log/content-types/.../schema.json
strapi-journal-numerique/src/api/sponsored-reboost/content-types/.../schema.json  (option M10, prévoir dès M1)
strapi-journal-numerique/src/api/article/content-types/article/schema.json  (extensions)
strapi-journal-numerique/src/api/advertiser/content-types/advertiser/schema.json  (extensions)
```

#### M1.1 Content-type `sponsored-campaign`

```json
{
  "attributes": {
    "article": { "type": "relation", "relation": "oneToOne", "target": "api::article.article", "required": true },
    "advertiser": { "type": "relation", "relation": "manyToOne", "target": "api::advertiser.advertiser", "required": true },
    "sponsorshipModel": {
      "type": "enumeration",
      "enum": ["evergreen", "featured_window", "auto_archive", "full_unpublish"],
      "required": true
    },
    "status": {
      "type": "enumeration",
      "enum": ["draft", "scheduled", "active", "boost_ended", "completed", "cancelled"],
      "default": "draft"
    },
    "startAt": { "type": "datetime", "required": true },
    "endAt": { "type": "datetime" },
    "boostDays": { "type": "integer", "min": 0, "default": 0 },
    "boostEndsAt": { "type": "datetime" },
    "isPermanentBadge": { "type": "boolean", "default": false },
    "contractReference": { "type": "string" },
    "commercialPackage": { "type": "string" },
    "priceAmount": { "type": "decimal", "min": 0 },
    "priceCurrency": { "type": "string", "default": "XAF" },
    "adPackage": {
      "type": "relation",
      "relation": "manyToOne",
      "target": "api::ad-package.ad-package"
    },
    "notes": { "type": "text" },
    "createdByAdmin": { "type": "string" },
    "lastLifecycleRunAt": { "type": "datetime" }
  }
}
```

**Contraintes DB (service layer) :**

- Un seul `sponsored-campaign` **actif** (`status in [scheduled, active, boost_ended]`) par `article` à la fois.
- `endAt` **obligatoire** sauf si `sponsorshipModel = evergreen` (endAt nullable).
- `boostDays > 0` obligatoire si modèle ∈ `{evergreen, featured_window, auto_archive, full_unpublish}` et boost souhaité.
- `priceAmount` recommandé (non bloquant) — si absent, wizard étape 3 affiche prix suggéré depuis grille tarifaire (Annexe G) sans l'écrire.
- Si `adPackage` renseigné, le wizard pré-remplit `priceAmount` et `boostDays` avec les valeurs du forfait choisi.

#### M1.2 Extensions `article`

Ajouter (sans supprimer l'existant en v1) :

| Champ | Type | Notes |
|-------|------|-------|
| `sponsoredCampaign` | relation oneToOne → sponsored-campaign | Inverse de `article` |
| `sponsoredBadgeActive` | boolean, default false | **Source de vérité affichage badge** (découple de `isSponsored` legacy) |
| `featuredUntil` | datetime, nullable | Timer fin de `isFeatured` |
| `outboundLinks` | json | Liste `{url, label, trackId}` pour tracking clics |

**Migration legacy :** `isSponsored=true` → `sponsoredBadgeActive=true` si campagne créée ; sinon désactiver et alerter admin.

#### M1.3 Content-type `sponsored-analytics-event` (append-only)

| Champ | Type |
|-------|------|
| `campaign` | relation manyToOne → sponsored-campaign (required) |
| `articleDocumentId` | string (required, dénormalisé) |
| `advertiserDocumentId` | string (required, dénormalisé) |
| `eventType` | enum: `page_view`, `outbound_click`, `read_progress`, `read_complete` |
| `eventAt` | datetime |
| `sessionId` | string (hash anonyme) |
| `payload` | json `{ url?, progressPct?, dwellSeconds?, referrer? }` |

**Index recommandés :** `(campaign, eventAt)`, `(advertiserDocumentId, eventAt)`, `(articleDocumentId, eventAt)`.

#### M1.4 Content-type `sponsored-analytics-daily` (cache agrégats)

| Champ | Type |
|-------|------|
| `campaign` | relation |
| `date` | date (YYYY-MM-DD) |
| `pageViews` | integer |
| `uniqueSessions` | integer |
| `outboundClicks` | integer |
| `avgDwellSeconds` | float |
| `readCompleteCount` | integer |
| `isFrozen` | boolean (true = jour clôturé, plus recalculé) |
| `topReferrers` | json `[{ url: string, count: number }]` — top 5 sources de trafic du jour |
| `conversionCount` | integer — clics vers URL objectif annonceur (`outboundLinks[trackId=primary]`) |
| `ctr` | float — `outboundClicks / pageViews × 100` (calculé au rollup) |

#### M1.5 Content-type `sponsored-lifecycle-log`

| Champ | Type |
|-------|------|
| `campaign` | relation |
| `action` | string (ex: `boost_expired`, `campaign_completed`, `article_archived`) |
| `previousStatus` | string |
| `newStatus` | string |
| `metadata` | json |
| `executedAt` | datetime |

#### M1.6 Critères d'acceptation M1

- [ ] CRUD Strapi admin natif fonctionnel sur toutes les collections
- [ ] Validation service : impossible de créer campagne sans annonceur
- [ ] Script migration articles legacy documenté
- [ ] Tests unitaires validation `sponsored-campaign` service

---

### M2 — Forfaits & modèles (logique métier)

**Objectif :** Encapsuler les 4 modèles dans un service réutilisable par admin, cron et front.

**Fichier cible :** `strapi-journal-numerique/src/api/sponsored-campaign/services/lifecycle-rules.ts`

#### M2.1 API service — méthodes

| Méthode | Description |
|---------|-------------|
| `validateCampaignPayload(data)` | Règles par modèle (dates, boost) |
| `computeBoostEndsAt(campaign)` | `startAt + boostDays` |
| `applyCampaignStart(campaign, article)` | Active badge, featured, publication |
| `applyBoostEnd(campaign, article)` | `isFeatured=false`, status → `boost_ended` (M1) |
| `applyCampaignEnd(campaign, article)` | Logique selon modèle (§6) |
| `getPublicVisibility(campaign, article)` | `{ listed, badge, featured, directUrl }` |

#### M2.2 Matrice d'effets — fin de boost (commun)

| Action | `article.isFeatured` | `article.featuredUntil` | `campaign.status` |
|--------|---------------------|-------------------------|-------------------|
| Boost expire | `false` | null | `boost_ended` (evergreen) ou inchangé |

#### M2.3 Matrice d'effets — fin de campagne

| Modèle | `sponsoredBadgeActive` | `isFeatured` | `isArchived` | Strapi publish state |
|--------|------------------------|--------------|--------------|---------------------|
| evergreen | true | false | false | published |
| featured_window | false | false | false | published |
| auto_archive | false | false | true | published |
| full_unpublish | false | false | false | **unpublished** |

#### M2.4 Critères d'acceptation M2

- [ ] Table de tests unitaires couvrant les 4 modèles × (start, boost end, campaign end)
- [ ] Impossible de sauver `featured_window` sans `endAt`
- [ ] Evergreen : `isPermanentBadge=true` forcé à la création

---

### M3 — Moteur lifecycle (cron)

**Objectif :** Automatiser boost, fin de campagne, archivage et dépublication.

**Fichiers cibles :**

```
strapi-journal-numerique/src/index.ts  (register cron)
strapi-journal-numerique/src/api/sponsored-campaign/services/lifecycle-runner.ts
strapi-journal-numerique/src/api/sponsored-campaign/controllers/lifecycle.ts  (manual trigger admin)
strapi-journal-numerique/src/api/sponsored-campaign/routes/custom-lifecycle.ts
```

#### M3.1 Job `sponsored-lifecycle-tick` (toutes les 15 min)

Pseudo-algorithme :

```
POUR chaque campaign WHERE status IN (scheduled, active, boost_ended):
  SI now >= startAt ET status == scheduled → applyCampaignStart()
  SI boostEndsAt ET now >= boostEndsAt ET article.isFeatured → applyBoostEnd()
  SI endAt ET now >= endAt ET status NOT IN (completed, cancelled) → applyCampaignEnd()
```

#### M3.2 Idempotence

- Chaque transition vérifie l'état actuel avant mutation.
- Si déjà appliqué → skip + log debug (pas de double archivage).

#### M3.3 Déclenchement manuel

`POST /api/sponsored-campaigns/run-lifecycle` (admin token) — pour debug et rattrapage.

#### M3.4 Critères d'acceptation M3

- [ ] Campagne test modèle 2 : badge disparaît à `endAt` sans intervention manuelle
- [ ] Campagne test modèle 4 : article retourne 404 sur front après `endAt`
- [ ] Logs `sponsored-lifecycle-log` créés à chaque transition
- [ ] Job désactivable via `SPONSORED_LIFECYCLE_CRON_ENABLED`

---

### M4 — Tracking événementiel

**Objectif :** Collecter vues, clics sortants et temps de lecture sans bloquer le rendu.

#### M4.1 Endpoints

| Route | Méthode | Émetteur |
|-------|---------|----------|
| `POST /api/sponsored-analytics/collect` | POST | next-journal-numerique (beacon) |
| Proxy admin | `react-dashboard-journal-numerique/app/api/sponsored/analytics/...` | dashboard |

**Payload collect (public) :**

```json
{
  "campaignId": "docId",
  "eventType": "page_view | outbound_click | read_progress | read_complete",
  "sessionId": "uuid-v4-anonyme",
  "payload": { "url": "https://...", "progressPct": 75, "dwellSeconds": 42 }
}
```

#### M4.2 Implémentation next-journal-numerique

**Fichiers :**

```
next-journal-numerique/lib/sponsoredTracking.ts
next-journal-numerique/components/SponsoredArticleTracker.tsx
next-journal-numerique/src-pages/Article.tsx  (intégration)
next-journal-numerique/components/ArticleBody.tsx  (clics liens sortants)
```

| Événement | Déclencheur |
|-----------|-------------|
| `page_view` | Montage page article sponsorisé (1× par session) |
| `read_progress` | Scroll 25 / 50 / 75 % (debounce) |
| `read_complete` | Scroll ≥ 90 % ou temps ≥ `readTime` estimé |
| `outbound_click` | Clic `<a href>` externe dans body (delegation) |

Utiliser `navigator.sendBeacon` avec fallback `fetch keepalive`.

#### M4.3 Immuabilité (R-02)

- Les events référencent `campaignId` + `articleDocumentId` **dénormalisés**.
- Si campagne passe à `completed` : collecte **stop** mais **lecture** historique OK.
- **Ne jamais** CASCADE DELETE events quand article supprimé → soft-delete article ou interdire delete si events > 0.

#### M4.4 Critères d'acceptation M4

- [ ] Vue comptabilisée sur article sponsorisé actif
- [ ] Clic lien externe dans corps incrémente `outbound_click`
- [ ] Article dépublié (modèle 4) : plus de collecte, events passés intacts
- [ ] Rate limit : max 60 events/min/session (anti-spam)

---

### M5 — Agrégats & cache statistiques

**Objectif :** Performance dashboard — pas de recalcul full-history à chaque ouverture.

#### M5.1 Job rollup journalier

` sponsered-analytics-rollup-daily` — exécution 00:05 UTC :

```
POUR date D = hier:
  POUR chaque campaign:
    SI daily(D) existe ET isFrozen → skip
    SINON agréger events WHERE eventAt in D → upsert sponsored-analytics-daily
    isFrozen = true
```

#### M5.2 Lecture temps réel (jour J)

```
totalViews = SUM(daily.pageViews WHERE date < today) + COUNT(events today)
```

#### M5.3 Service lecture dashboard

`getCampaignStats(campaignId, from, to)` → merge daily + today live, inclut `ctr`, `topReferrers`, `conversionCount`.

`getAdvertiserStats(advertiserId, from, to)` → sum campaigns, inclut classement campagnes par CTR.

`getCampaignBenchmark(campaignId)` → compare la campagne aux médianes de son modèle (même `sponsorshipModel`) sur la même période — retourne `{ pageViews: { campaign, median, percentile }, ctr: { campaign, median } }`.

#### M5.4 Alertes proactives

| Condition | Action |
|-----------|--------|
| CTR < 0.5 % depuis 3 jours consécutifs | Créer alerte `sponsored-lifecycle-log` type `low_ctr_alert` |
| `endAt` dans ≤ 7 jours ET campagne active | Flag `expiringsSoon=true` dans la réponse `getCampaignStats` |
| Aucun `page_view` depuis 24h sur campagne active | Alerte `no_traffic_alert` |

Les alertes sont visibles dans le widget "Expirations et alertes" du dashboard M6.3 (section étendue ci-dessous).

#### M5.5 Critères d'acceptation M5

- [ ] Dashboard ouverture < 2s avec campagne 3 ans d'historique (seed test 10k events)
- [ ] Rollup idempotent relançable
- [ ] Chiffres cohérents ± events du jour non encore rollup
- [ ] `topReferrers` présent dans les agrégats journaliers
- [ ] `ctr` calculé correctement (0 si pageViews = 0)
- [ ] `getCampaignBenchmark` retourne percentile pour une campagne active

---

### M6 — Dashboard admin (react-dashboard-journal-numerique)

**Objectif :** Hub « Articles sponsorisés » — cœur UX de la régie.

#### M6.1 Navigation

**Fichier :** `react-dashboard-journal-numerique/components/AdminSidebar.tsx`

Ajouter section **Régie & Sponsoring** (ou sous-section Éditorial) :

| Label | Route |
|-------|-------|
| Articles sponsorisés | `/admin/articles-sponsorises` |
| └─ Tableau de bord | `/admin/articles-sponsorises` |
| └─ Campagnes | `/admin/articles-sponsorises/campagnes` |
| └─ Nouvelle campagne | `/admin/articles-sponsorises/campagnes/nouveau` |
| └─ Statistiques | `/admin/articles-sponsorises/statistiques` |
| └─ Exports | `/admin/articles-sponsorises/exports` |

#### M6.2 Pages à créer

```
react-dashboard-journal-numerique/app/admin/articles-sponsorises/page.tsx                    → Dashboard KPI
react-dashboard-journal-numerique/app/admin/articles-sponsorises/campagnes/page.tsx          → Liste
react-dashboard-journal-numerique/app/admin/articles-sponsorises/campagnes/nouveau/page.tsx  → Wizard création
react-dashboard-journal-numerique/app/admin/articles-sponsorises/campagnes/[id]/page.tsx     → Détail + stats
react-dashboard-journal-numerique/app/admin/articles-sponsorises/statistiques/page.tsx       → Vue globale
react-dashboard-journal-numerique/app/admin/articles-sponsorises/exports/page.tsx            → Centre exports
react-dashboard-journal-numerique/components/pages/sponsored/*                               → Composants
```

#### M6.3 Dashboard KPI (page accueil module)

Widgets :

| Widget | Métriques |
|--------|-----------|
| Campagnes actives | count by status |
| Vues 30 jours | sum pageViews |
| Clics sortants 30j | sum outboundClicks |
| **CTR moyen 30j** | `outboundClicks / pageViews × 100` — toutes campagnes actives |
| **Conversions 30j** | sum conversionCount — clics vers URL objectif |
| Top 5 articles | par vues |
| Top 5 annonceurs | par vues consolidées + CTR moyen |
| **Top 5 sources de trafic** | merge `topReferrers` 30j — domaines référents |
| Expirations et alertes | campagnes `endAt < J+7` + alertes `low_ctr` + `no_traffic` |
| **Revenus période** | sum priceAmount WHERE status IN (active, completed) — filtre par modèle |

#### M6.4 Wizard création campagne (étapes)

| Étape | Contenu |
|-------|---------|
| 1 | Sélection article (autocomplete) OU création article inline |
| 2 | Sélection annonceur (**obligatoire**) — lien `/admin/publicites/annonceurs` si absent |
| 3 | Choix modèle (4 cartes illustrées — §6) + **affichage prix suggéré** depuis grille Annexe G selon modèle sélectionné |
| 4 | Dates + boost (champs dynamiques selon modèle) + champs **Montant HT** (pré-rempli grille, modifiable) + **Référence contrat** |
| 5 | Récap complet : article, annonceur, modèle, dates, boost, **montant** + bouton Valider |

#### M6.5 Fiche campagne (détail)

- Onglets : **Résumé** · **Statistiques** · **Historique lifecycle** · **Re-boost** (M10)
- Graphique linéaire vues/clics/CTR (30/90/365 jours) — 3 courbes superposables
- Bloc **Benchmark** : position percentile vs médiane du même modèle (depuis `getCampaignBenchmark`)
- Table sources de trafic (top 5 referrers de la période)
- Table événements récents (100 derniers)
- Bloc **Informations commerciales** : Montant HT · Référence contrat · Forfait lié (`adPackage`)
- Actions : Annuler campagne · Re-boost · Export PDF · Modifier montant

#### M6.6 Modifications ArticleForm existant

**Fichier :** `react-dashboard-journal-numerique/components/pages/ArticleForm.tsx`

- Remplacer switch `isSponsored` isolé par :
  - Si pas de campagne → lien « Configurer le sponsoring » → wizard
  - Si campagne → badge statut + lien fiche campagne
- Interdire `isSponsored=true` sans campagne (validation form).

#### M6.7 Critères d'acceptation M6

- [ ] Menu visible si `SPONSORED_ARTICLES_ENABLED=true`
- [ ] CRUD campagne complet sans Strapi admin natif
- [ ] Liste filtrable : annonceur, modèle, statut, dates
- [ ] Stats article + annonceur accessibles depuis dashboard

---

### M7 — Vue annonceur (phase 2)

**Objectif :** Permettre à un contact annonceur de consulter **ses** stats (lecture seule).

#### M7.1 Authentification (options)

| Option | Complexité | Recommandation |
|--------|------------|----------------|
| A — Compte admin avec rôle `regie_annonceur` filtré | Faible | **v1** |
| B — Magic link email par annonceur | Moyenne | v2 |
| C — Portail externe | Élevée | v3 |

#### M7.2 Périmètre v1

- Rôle Strapi/custom : `advertiser_viewer` lié à `advertiserDocumentId`
- Routes dashboard identiques à M6 mais filtrées `WHERE advertiser = me`
- Pas d'édition campagne

#### M7.3 Critères d'acceptation M7

- [ ] Annonceur A ne voit pas stats annonceur B
- [ ] Export CSV limité à ses campagnes

---

### M8 — Exports CSV/PDF

**Objectif :** Téléchargement rapports pour clients et comptabilité.

#### M8.1 Routes

```
GET /api/sponsored/exports/campaign/:id.csv
GET /api/sponsored/exports/campaign/:id.pdf
GET /api/sponsored/exports/advertiser/:id.csv
GET /api/sponsored/exports/advertiser/:id.pdf
GET /api/sponsored/exports/global.csv?from=&to=
```

Query params : `from`, `to`, `includeCompleted=true` (default true — R-06).

#### M8.2 Contenu CSV campagne

Colonnes : `date, pageViews, uniqueSessions, outboundClicks, ctr, conversionCount, avgDwellSeconds, readCompleteCount, topReferrer1, topReferrer2, campaignStatus`.

#### M8.2b Contenu CSV annonceur (vue consolidée)

Colonnes : `campaignId, articleTitle, sponsorshipModel, startAt, endAt, priceAmountXAF, totalPageViews, totalOutboundClicks, avgCTR, totalConversions, campaignStatus`.

#### M8.3 Template PDF

- En-tête Cameroon Tribune + logo
- Bloc annonceur + référence contrat + **Montant HT + devise**
- Titre article + période campagne + modèle de forfait
- **Résumé commercial** : Modèle, durée boost, tarif contractuel, référence facture
- Graphique vues + CTR (image chart server-side ou tableau)
- Totaux période : vues totales, clics, conversions, CTR moyen, temps de lecture moyen
- **Top sources de trafic** (top 3 referrers sur la période)
- Pied : date génération + utilisateur admin + mention légale "Données confidentielles - usage interne annonceur"

**Lib suggérée :** `pdfkit` ou `@react-pdf/renderer` côté react-dashboard-journal-numerique API route.

#### M8.4 Critères d'acceptation M8

- [ ] Export campagne terminée (modèle 4) contient historique complet
- [ ] CSV UTF-8 BOM pour Excel FR
- [ ] PDF généré < 5 Mo pour 1 an de daily stats

---

### M9 — Front public (next-journal-numerique)

**Objectif :** Affichage correct badge, featured, archivage et 404 selon modèle.

#### M9.1 Fichiers impactés

```
next-journal-numerique/lib/strapi.ts              → filtres listes (exclure archived sauf direct)
next-journal-numerique/lib/article.ts           → map sponsoredBadgeActive, campaign meta
next-journal-numerique/src-pages/Home.tsx         → hero/une : featured + not archived
next-journal-numerique/src-pages/Article.tsx      → badge, tracker, paywall inchangé
next-journal-numerique/app/article/[slug]/page.tsx → metadata robots si archived
next-journal-numerique/components/SponsoredBadge.tsx  (nouveau composant unifié)
```

#### M9.2 Règles affichage badge

Afficher badge **si et seulement si** `sponsoredBadgeActive === true` (pas `isSponsored` legacy seul).

Texte : **« Sponsorisé »** + tooltip optionnel nom annonceur (configurable admin).

#### M9.3 Règles listes & homepage

| Contexte | Filtre Strapi |
|----------|---------------|
| Homepage hero/une | `isFeatured=true` AND `isArchived=false` AND published |
| Listes rubrique | `isArchived=false` AND published |
| Recherche | `isArchived=false` (modèle 3 exclu) |
| URL directe modèle 3 | Article accessible, badge OFF, bannière « Contenu archivé » optionnelle |

#### M9.4 Modèle 4 — 404

Dans `app/article/[slug]/page.tsx` :

- Si article unpublished / campagne `full_unpublish` completed → `notFound()`
- Les events analytics restent en base (R-02)

#### M9.5 Liens sortants (backlinks)

- Parser `body` HTML pour liens externes OU utiliser `outboundLinks` json admin
- Attribut `data-sponsored-track="trackId"` pour corrélation clic

#### M9.6 Critères d'acceptation M9

- [ ] Evergreen post-boost : plus en une, toujours badge, toujours accessible
- [ ] Modèle 3 : absent rubrique, accessible par URL
- [ ] Modèle 4 : 404 public, stats admin OK
- [ ] Badge disparait modèle 2 à endAt

---

### M10 — Re-boost (evergreen)

**Objectif :** Réactivation manuelle mise en avant pour articles permanents.

#### M10.1 Content-type `sponsored-reboost`

| Champ | Type |
|-------|------|
| `campaign` | relation |
| `startedAt` | datetime |
| `durationHours` | integer (ex: 48) |
| `endsAt` | datetime |
| `triggeredBy` | string (admin email) |

#### M10.2 Action admin

Bouton **« Re-boost »** sur fiche campagne evergreen :

- Durée : 24h / 48h / 72h / custom
- Effet : `article.isFeatured=true`, `featuredUntil=now+duration`, log lifecycle

#### M10.3 Cron

Le tick M3 désactive featured quand `featuredUntil` atteint (sans toucher badge permanent).

#### M10.4 Critères d'acceptation M10

- [ ] Re-boost repositionne article en une homepage
- [ ] Fin re-boost automatique sans intervention
- [ ] Historique re-boosts visible onglet campagne

---

### M11 — Permissions & sécurité

#### M11.1 Rôles

| Rôle | Campagnes | Stats | Exports | Lifecycle manual |
|------|-----------|-------|---------|------------------|
| `super_admin` | CRUD | Toutes | Tous | Oui |
| `regie` | CRUD | Toutes | Tous | Oui |
| `redacteur` | Read | Read articles propres | Non | Non |
| `annonceur_viewer` | Read own | Own advertiser | Own | Non |

#### M11.2 API collect (M4)

- Public sans auth MAIS : `campaignId` valide + campagne `status=active|boost_ended` + article published
- CORS restreint domaines CT
- Honeypot / rate limit IP

#### M11.3 Critères d'acceptation M11

- [ ] Routes export refusées sans rôle adéquat
- [ ] Collect rejeté si campagne completed

---

### M12 — Tests & recette

Voir [§9 Plan de tests](#9-plan-de-tests-par-module) + extension du fichier `plan-test-ct-complet.md` (section 2.x Articles sponsorisés).

---

## 8. Matrice de dépendances & ordre d'implémentation

### 8.1 Graphe (simplifié)

```
M0 → M1 → M2 → M3 → M9
          ↘ M4 → M5 → M6 → M8
                    ↘ M7
          M2 → M10
M11 transversal dès M1
M12 en continu
```

### 8.2 Sprints recommandés

| Sprint | Modules | Durée indicative |
|--------|---------|------------------|
| **S1** | M0, M1, M11 (base) | 1 semaine |
| **S2** | M2, M3 | 1 semaine |
| **S3** | M4, M9 (affichage + track) | 1 semaine |
| **S4** | M5, M6 (dashboard MVP) | 1,5 semaine |
| **S5** | M8, M10, M7 | 1 semaine |
| **S6** | M12 recette + durcissement perf | 0,5 semaine |

**Durée totale estimée :** 6 semaines (1 dev full-stack + revues).

### 8.3 Ordre strict minimum viable (MVP)

1. M1 → M2 → M3 (cycle de vie fonctionnel backend)
2. M9 (front affichage cohérent)
3. M4 (tracking basique page_view + clicks)
4. M6 dashboard liste + fiche sans graphiques avancés
5. M5 + M8 exports CSV
6. M10 re-boost + PDF exports

---

## 9. Plan de tests par module

### 9.1 Tests Modèle 1 (Evergreen)

| ID | Scénario | Résultat attendu |
|----|----------|------------------|
| SP-M1-01 | Publication evergreen boost 3j | 3j en une + badge |
| SP-M1-02 | J+4 post-boost | Plus en une, badge reste, article en flux |
| SP-M1-03 | Re-boost 48h | Retour une 48h puis descente auto |
| SP-M1-04 | Stats J+30 | Vues cumulées OK, export CSV |

### 9.2 Tests Modèle 2

| ID | Scénario | Résultat attendu |
|----|----------|------------------|
| SP-M2-01 | Fin campagne | Badge OFF, plus featured, article normal listed |
| SP-M2-02 | Stats post-fin | Historique intact dashboard |

### 9.3 Tests Modèle 3

| ID | Scénario | Résultat attendu |
|----|----------|------------------|
| SP-M3-01 | Fin campagne | Badge OFF, absent listes, URL directe OK |
| SP-M3-02 | Recherche site | Article non trouvé |

### 9.4 Tests Modèle 4

| ID | Scénario | Résultat attendu |
|----|----------|------------------|
| SP-M4-01 | Fin campagne | 404 public |
| SP-M4-02 | Admin stats | Campagne completed, metrics téléchargeables |
| SP-M4-03 | Google cache | Hors scope — documenter comportement SEO |

### 9.5 Tests non-fonctionnels

| ID | Scénario | Seuil |
|----|----------|-------|
| SP-NF-01 | Dashboard 100 campagnes | TTFB < 2s |
| SP-NF-02 | Rollup 100k events | Job < 10 min |
| SP-NF-03 | Beacon flood | Rate limit actif |

---

## 10. Annexes

### Annexe A — Mapping champs legacy → cible

| Legacy | Cible | Action migration |
|--------|-------|------------------|
| `article.isSponsored` | `sponsoredBadgeActive` + campagne | Créer campagne rétroactive ou OFF |
| `article.isFeatured` | piloté par campagne + `featuredUntil` | Recalcul via lifecycle |
| `article.views` | reste compteur éditorial global | Ne pas fusionner avec sponsored analytics |

### Annexe B — Endpoints API (récapitulatif)

| Endpoint | Module |
|----------|--------|
| `GET/POST /api/sponsored-campaigns` | M1 |
| `POST /api/sponsored-campaigns/run-lifecycle` | M3 |
| `POST /api/sponsored-analytics/collect` | M4 |
| `GET /api/sponsored-analytics/campaign/:id` | M5 |
| `GET /api/sponsored-analytics/advertiser/:id` | M5 |
| `GET /api/sponsored/exports/*` | M8 |
| `POST /api/sponsored-campaigns/:id/reboost` | M10 |

### Annexe C — Variables d'environnement

| Variable | Projet | Description |
|----------|--------|-------------|
| `SPONSORED_ARTICLES_ENABLED` | tous | Feature flag |
| `SPONSORED_LIFECYCLE_CRON_ENABLED` | strapi-journal-numerique | Active cron |
| `SPONSORED_ANALYTICS_RATE_LIMIT` | strapi-journal-numerique | Default 60/min |
| `SPONSORED_EXPORT_MAX_ROWS` | react-dashboard-journal-numerique | Default 10000 |

### Annexe D — Maquettes écrans (références)

À produire lors de S4 (M6) — aligner sur charte `CHARTE_UX_UI_DESIGN_SYSTEM.md` :

1. Dashboard KPI articles sponsorisés
2. Wizard 5 étapes
3. Fiche campagne onglet statistiques
4. Centre exports
5. Badge + bandeau archivé front

### Annexe G — Grille tarifaire complète (référence régie)

> Voir §6.6 pour la grille simplifiée intégrée au workflow wizard. Cette annexe détaille la politique tarifaire complète.

#### G.1 Structure tarifaire par modèle

| Code forfait (`adPackage.name`) | Modèle | Boost | Durée campagne | Prix HT (XAF) | Prix HT (EUR ~) |
|----------------------------------|--------|-------|----------------|---------------|-----------------|
| `EVER-3J` | Evergreen | 3 jours | Permanent | 75 000 | ~115 € |
| `EVER-7J` | Evergreen | 7 jours | Permanent | 120 000 | ~183 € |
| `FEAT-7J` | Featured window | 7 jours | 7 jours | 60 000 | ~92 € |
| `FEAT-14J` | Featured window | 14 jours | 14 jours | 100 000 | ~153 € |
| `FEAT-30J` | Featured window | 30 jours | 30 jours | 180 000 | ~275 € |
| `ARCH-30J` | Auto archive | 5 jours | 30 jours | 90 000 | ~137 € |
| `UNPUB-14J` | Full unpublish | 3 jours | 14 jours | 50 000 | ~76 € |
| `REBOOST-3J` | Re-boost (M10) | +3 jours | — | 25 000 | ~38 € |
| `REBOOST-7J` | Re-boost (M10) | +7 jours | — | 50 000 | ~76 € |

*Taux de référence : 1 EUR ≈ 655,957 XAF (taux fixe FCFA/EUR)*

#### G.2 Règles de remise

| Condition | Remise | Calcul |
|-----------|--------|--------|
| ≥ 3 campagnes actives simultanément | −10 % | Sur `priceAmount` de la nouvelle campagne |
| Annonceur partenaire Gold (tag `advertiser.tier = gold`) | −15 % | Sur tous les forfaits |
| Engagement 6 mois (`contractReference` couvre ≥ 6 campagnes) | −20 % | Remise globale contrat |
| Combinaison remises | Max −25 % | Plafond non cumulatif |

#### G.3 Comportement du wizard (étape 3 → 4)

Quand l'admin sélectionne un modèle à l'étape 3 :
1. Charger les `adPackage` correspondant au `sponsorshipModel` choisi.
2. Afficher les options tarifaires disponibles (ex. pour `featured_window` : 3 options — 7j, 14j, 30j).
3. Pré-remplir `boostDays`, durée → `endAt` calculé = `startAt + duration`.
4. Afficher le prix HT de la grille avec mention "(modifiable après négociation)".
5. À l'étape 4 : champ `Montant contractuel HT` pré-rempli, éditable, devise XAF par défaut.

#### G.4 Critères d'acceptation Grille tarifaire

- [ ] Tous les `adPackage` de G.1 créés en base avant activation `SPONSORED_ARTICLES_ENABLED`
- [ ] Wizard étape 3 affiche le prix selon le modèle sélectionné
- [ ] `priceAmount` sauvegardé dans `sponsored-campaign` après validation wizard
- [ ] Export CSV annonceur inclut `priceAmountXAF` par campagne
- [ ] PDF rapport contient bloc "Informations commerciales" avec montant et modèle

---

### Annexe E — Documents liés

| Document | Chemin |
|----------|--------|
| Plan test CT complet | `ct/documentation/plan-test-ct-complet.md` |
| Spec formulaires (modèle) | `ct/react-dashboard-journal-numerique/documentation/multimedia-form-spec.md` |
| Architecture technique | `ct/next-journal-numerique/documentation/ARCHITECTURE_TECHNIQUE.md` |
| Schéma article actuel | `ct/strapi-journal-numerique/src/api/article/content-types/article/schema.json` |
| Annonceur actuel | `ct/strapi-journal-numerique/src/api/advertiser/content-types/advertiser/schema.json` |

### Annexe F — Prompts d'implémentation IA (par module)

Utiliser ces prompts dans Cursor pour implémenter module par module :

**Prompt M1 :**
> Implémente le module M1 du CDC `CT-DOC-SPONSOR-001` : crée les content-types Strapi `sponsored-campaign`, `sponsored-analytics-event`, `sponsored-analytics-daily`, `sponsored-lifecycle-log` dans `strapi-journal-numerique`, étends `article` et `advertiser`, ajoute validations service (annonceur obligatoire, un seul campagne active par article).

**Prompt M3 :**
> Implémente M3 lifecycle-runner + cron 15min selon CDC SPONSOR-001 §M3, avec idempotence et logs, pour les 4 modèles §6.

**Prompt M6 :**
> Implémente M6 dashboard react-dashboard-journal-numerique : menu Articles sponsorisés, pages liste/wizard/fiche/stats selon CDC SPONSOR-001 §M6. Feature flag `SPONSORED_ARTICLES_ENABLED`.

*(Répéter pattern pour M4, M5, M8, M9, M10.)*

---

## Historique des versions

| Version | Date | Auteur | Changements |
|---------|------|--------|-------------|
| 1.1.0 | 2026-06-11 | Équipe CT | Ajout grille tarifaire §6.6 + Annexe G — 9 forfaits avec prix HT XAF/EUR, règles de remise, intégration wizard étape 3→4. Extension M1.1 (`priceAmount`, `priceCurrency`, `adPackage`). Extension M1.4 (`topReferrers`, `conversionCount`, `ctr`). Extension M5 : `getCampaignBenchmark`, alertes proactives CTR/trafic. Extension M6.3 : +4 widgets (CTR, conversions, sources trafic, revenus). Extension M8 : CSV colonnes CTR/conversions, CSV annonceur, PDF bloc commercial. |
| 1.0.0 | 2026-06-11 | Équipe CT | Version initiale intégrale — 4 modèles, stats immuables, dashboard modulaire |

---

*Fin du cahier des charges `CT-DOC-SPONSOR-001`.*
