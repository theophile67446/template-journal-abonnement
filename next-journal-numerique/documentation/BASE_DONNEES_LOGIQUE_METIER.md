# BASE DE DONNÉES & LOGIQUE MÉTIER
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-DEV-002  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence — basé sur les schémas réels de `strapi-journal-numerique/src/api/`  

---

## 1. VUE D'ENSEMBLE DU MODÈLE DE DONNÉES

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        NOYAU ÉDITORIAL                                     │
│                                                                            │
│   ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────────────┐   │
│   │ Category │◄───│ Article  │───►│  Author  │    │ Breaking News    │   │
│   └──────────┘    └────┬─────┘    └──────────┘    └──────────────────┘   │
│                        │                                                   │
│                   ┌────▼─────┐                                            │
│                   │  Rubric  │                                            │
│                   └──────────┘                                            │
└────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────────┐
│                    MODULE GOUVERNEMENT                                      │
│                                                                            │
│  ┌──────────────────────┐    ┌─────────────────┐    ┌─────────────────┐  │
│  │ GovernmentPersonality│───►│GovernmentMandate│◄───│GovernmentFunc.  │  │
│  └──────────────────────┘    └────────┬────────┘    └─────────────────┘  │
│                                       │                                   │
│                              ┌────────▼────────┐                         │
│                              │ GovernmentEvent │                         │
│                              └─────────────────┘                         │
└────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────────┐
│               MODULES INDÉPENDANTS                                         │
│                                                                            │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │KiosqueEdition│  │ Personality  │  │   Job    │  │ MultimediaItem   │  │
│  └─────────────┘  └──────────────┘  └──────────┘  └──────────────────┘  │
│                                                                            │
│  ┌─────────────┐  ┌──────────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │  FactCheck  │  │   Tender     │  │AdPackage │  │  SubscriptionPlan│  │
│  └─────────────┘  └──────────────┘  └──────────┘  └──────────────────┘  │
│                                                                            │
│  ┌──────────┐  ┌───────────────────┐  ┌──────────────────────────────┐   │
│  │PromoCode │  │ InstitutionalPage │  │ Global (Single Type)  About  │   │
│  └──────────┘  └───────────────────┘  └──────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. SCHÉMA ENTITÉ-RELATION (ERD)

```
ARTICLE                         AUTHOR
───────────────────────         ───────────────────────
PK  id (int)                    PK  id (int)
    title (string) REQ              name (string) REQ
    subtitle (text)                 slug (uid)
    description (text, 280c)        email (string)
    slug (uid) REQ                  bio (text)
    cover (media)                   initials (string)
    imageCaption (string)           avatar (media)
    imageUrl (string)           ──────────────────────
    body (CKEditor HTML)         1──────────────────────N
    isPremium (bool, false)          │
    isSponsored (bool, false)        │ author_id (FK)
    isBreaking (bool, false)         │
    isFeatured (bool, false)    ARTICLE
    readTime (int)              ──────────────────────
    views (int, 0)
    tags (json)                 CATEGORY
    publishedDate (datetime)    ───────────────────────
    blocks (dynamiczone)        PK  id (int)
FK  author_id ──────────────►      name (string)
FK  category_id ────────────►      slug (uid)
FK  rubric_id ──────────────►      description (text)
    published_at (Strapi)       ──────────────────────
    created_at                   1──────────────────────N
    updated_at                       │ category_id (FK)
                                     │
RUBRIC                          ARTICLE
───────────────────────         ──────────────────────
PK  id (int)
    slug (uid) REQ              RUBRIC
    title (string) REQ          ───────────────────────
    shortDescription (text)     PK  id (int)
    longDescription (text)          slug (uid) REQ
    primaryColor (string)           title (string) REQ
    secondaryColor (string)         primaryColor (string)
    accentColor (string)            secondaryColor (string)
    backgroundColor (string)        accentColor (string)
    textColor (string)              backgroundColor (string)
    heroStyle (enum)                textColor (string)
    newsletterTitle (string)        heroStyle (enum)
    newsletterDescription (text)    subRubrics (json)
    subRubrics (json)               topArticles (json)
    topArticles (json)              order (int, 0)
    order (int, 0)              ──────────────────────
                                 1──────────────────────N
                                     │ rubric_id (FK)
                                     │
                                ARTICLE
```

```
GOVERNMENT_PERSONALITY          GOVERNMENT_MANDATE
───────────────────────         ────────────────────────────────
PK  id (int)                    PK  id (int)
    slug (uid)                      mandateId (string) REQ UNIQUE
    name (string) REQ               startDate (date) REQ
    function (string)               endDate (date)
    institution (string)            startLabel (string)
    branch (enum)                   endLabel (string)
    badge (string)                  context (text)
    badgeColor (string)             isCurrent (bool, false)
    category (enum)             FK  governmentFunction_id ──────────►GOVERNMENT_FUNCTION
    photo (string)              FK  personality_id ────────────────►GOVERNMENT_PERSONALITY
    avatar (media)              FK  event_id ───────────────────────►GOVERNMENT_EVENT
    birthDate (string)
    birthPlace (string)         GOVERNMENT_FUNCTION
    nationality (string)        ───────────────────────
    bio (json)                  PK  id (int)
    tags (json)                     functionId (string) REQ UNIQUE
    articlesCount (int, 0)          title (string) REQ
    views (int, 0)                  institution (string)
    relatedArticleSlugs (json)      branch (enum)
                                    groupName (string)
GOVERNMENT_EVENT                    order (int, 0)
───────────────────────             shortLabel (string)
PK  id (int)
    eventId (string) REQ UNIQUE
    title (string) REQ
    type (enum)
    date (date) REQ
    summary (text)
    highlight (text)
    relatedSearch (string)
    relatedArticleSlug (string)
```

---

## 3. DÉTAIL DES ENTITÉS

### 3.1 Article *(collection principale)*

**Table** : `articles`

| Champ | Type | Requis | Défaut | Description |
|---|---|---|---|---|
| `title` | string | ✅ | — | Titre H1 de l'article |
| `subtitle` | text | — | — | Sous-titre / chapeau |
| `description` | text (280c) | — | — | Meta description SEO et aperçu paywall |
| `slug` | uid → title | ✅ | auto | URL unique de l'article |
| `cover` | media (img) | — | — | Image de couverture (Strapi Upload) |
| `imageCaption` | string | — | — | Légende de l'image |
| `imageUrl` | string | — | — | URL externe alternative |
| `body` | CKEditor HTML | — | — | Corps de l'article (éditeur riche) |
| `isPremium` | boolean | — | `false` | Verrou paywall |
| `isSponsored` | boolean | — | `false` | Article sponsorisé (mention commerciale) |
| `isBreaking` | boolean | — | `false` | Article urgent (lié au Breaking News) |
| `isFeatured` | boolean | — | `false` | Mise en avant sur la page d'accueil |
| `readTime` | integer | — | — | Durée de lecture estimée (minutes) |
| `views` | integer | — | `0` | Compteur de vues (incrémenté côté API) |
| `tags` | json | — | — | Tableau de mots-clés libres |
| `publishedDate` | datetime | — | — | Date de publication éditoriale |
| `blocks` | dynamiczone | — | — | Blocs enrichis : media, quote, rich-text, slider |
| `author_id` | FK → Author | — | — | Auteur de l'article |
| `category_id` | FK → Category | — | — | Rubrique principale |
| `rubric_id` | FK → Rubric | — | — | Sous-rubrique |
| `subRubric` | string | — | — | Étiquette de sous-rubrique libre |
| `published_at` | datetime | — | Strapi | Contrôle publication Strapi (null = brouillon) |

**Règles métier :**
- `slug` est auto-généré depuis `title` mais éditable manuellement
- `description` limité à 280 caractères (contrainte DB)
- `isPremium: true` → paywall activé côté front
- `isFeatured: true` → article mis en hero sur l'accueil (un seul à la fois recommandé)
- `published_at = null` → brouillon, invisible via l'API publique
- `views` incrémenté à chaque consultation via API custom ou middleware

---

### 3.2 Author *(collection)*

**Table** : `authors`

| Champ | Type | Requis | Défaut |
|---|---|---|---|
| `name` | string | ✅ | — |
| `slug` | uid → name | — | auto |
| `email` | string | — | — |
| `bio` | text | — | — |
| `initials` | string | — | — |
| `avatar` | media (img) | — | — |
| `articles` | relation oneToMany → Article | — | — |

**Règle :** Un article peut n'avoir aucun auteur (ex. dépêches d'agence). `initials` sert de fallback pour l'avatar.

---

### 3.3 Category *(collection)*

**Table** : `categories`

| Champ | Type | Requis |
|---|---|---|
| `name` | string | — |
| `slug` | uid | — |
| `description` | text | — |
| `articles` | oneToMany → Article | — |

**Catégories standards du projet :**

| Slug | Nom | Couleur |
|---|---|---|
| `politique` | Politique | `#F21F26` |
| `economie` | Économie | `#1FA9E1` |
| `societe` | Société | `#475467` |
| `sports` | Sports | `#D97706` |
| `presidentiel` | Présidentiel | `#066833` |
| `regions` | Régions | — |
| `international` | International | — |
| `culture` | Culture | — |

---

### 3.4 Rubric *(collection)*

**Table** : `rubrics`

| Champ | Type | Description |
|---|---|---|
| `slug` | uid REQ | URL de la rubrique (`/politique`, `/economie`) |
| `title` | string REQ | Libellé affiché |
| `primaryColor` | string | Couleur principale (hex) |
| `secondaryColor` | string | Couleur secondaire |
| `accentColor` | string | Couleur accent |
| `backgroundColor` | string | Fond bannière héros |
| `textColor` | string | Couleur texte sur bannière |
| `heroStyle` | enum | `institutional \| immersive \| dynamic \| data-driven \| visual \| timeline` |
| `subRubrics` | json | Liste des sous-rubriques `[{slug, label}]` |
| `topArticles` | json | IDs articles mis en avant dans la rubrique |
| `order` | integer | Ordre d'affichage dans le menu |
| `articles` | oneToMany → Article | Articles liés |

**Règle :** `heroStyle` détermine le template de la bannière de la page rubrique.

---

### 3.5 Breaking News *(collection)*

**Table** : `breaking_news_items`

| Champ | Type | Requis | Défaut |
|---|---|---|---|
| `text` | string | ✅ | — |
| `link` | string | — | — |
| `level` | enum | — | `info` |
| `isActive` | boolean | — | `true` |
| `order` | integer | — | `0` |
| `publishedDate` | datetime | — | — |

**Niveaux d'alerte :**

| Valeur | Affichage | Couleur |
|---|---|---|
| `minor` | Discret, fond gris | `#475467` |
| `info` | Standard, fond bleu | `#1FA9E1` |
| `major` | Proéminent, fond orange | `#D97706` |
| `urgent` | Très visible, fond rouge | `#F21F26` |

**Règle :** Seuls les items avec `isActive: true` et `published_at != null` sont affichés. Triés par `order` ASC.

---

### 3.6 Kiosque Edition *(collection)*

**Table** : `kiosque_editions`

| Champ | Type | Requis | Défaut | Description |
|---|---|---|---|---|
| `editionId` | string | ✅ UNIQUE | — | Identifiant métier (ex. `CT-2026-05-23`) |
| `editionNumber` | string | ✅ | — | Numéro du journal (ex. `N° 14521`) |
| `publishDate` | date | ✅ | — | Date de parution |
| `pages` | integer | — | `32` | Nombre de pages |
| `price` | integer | — | `400` | Prix unitaire (FCFA) |
| `publication` | string | — | `Cameroon Tribune` | `Cameroon Tribune \| Nyanga \| CT Weekend` |
| `fileSize` | string | — | — | Taille du PDF (ex. `4.2 MB`) |
| `isPremium` | boolean | — | `true` | Accès réservé aux abonnés kiosque |
| `coverImage` | string | — | — | URL externe de la couverture |
| `cover` | media (img) | — | — | Image couverture uploadée |
| `pdf` | media (files) | — | — | Fichier PDF de l'édition |

**Règle métier accès :**

```
isPremium = true
    └── {Abonnement Kiosque ou Combiné actif ?}
        ├── Oui → Lecture + téléchargement PDF autorisés
        └── Non → Aperçu couverture uniquement + CTA achat unitaire (price)
```

---

### 3.7 Government Personality *(collection)*

**Table** : `government_personalities`

| Champ | Type | Description |
|---|---|---|
| `name` | string REQ | Nom complet |
| `slug` | uid | URL du profil |
| `function` | string | Titre de la fonction actuelle |
| `institution` | string | Ministère ou institution |
| `branch` | enum | `presidence \| primature \| ministeres \| assemblee \| senat \| judiciaire \| regional` |
| `badge` | string | Étiquette colorée (ex. "Ministre") |
| `badgeColor` | string | Couleur du badge (hex) |
| `category` | enum | `politique \| economie \| international \| societe \| sports \| culture` |
| `photo` | string | URL externe photo |
| `avatar` | media (img) | Photo uploadée |
| `bio` | json | Biographie structurée `{paragraphs: [...]}` |
| `tags` | json | Mots-clés associés |
| `articlesCount` | integer | Compteur articles CT mentionnant la personnalité |
| `views` | integer | Compteur de vues du profil |
| `relatedArticleSlugs` | json | Slugs d'articles CT liés |

---

### 3.8 Government Mandate *(collection — table de jointure enrichie)*

**Table** : `government_mandates`

Cette entité matérialise l'affectation d'une **personnalité** à une **fonction** pendant une **période** donnée, éventuellement déclenchée par un **événement**.

| Champ | Type | Description |
|---|---|---|
| `mandateId` | string REQ UNIQUE | Identifiant métier (ex. `MAN-001`) |
| `startDate` | date REQ | Date de début de la fonction |
| `endDate` | date | Date de fin (null si mandat en cours) |
| `startLabel` | string | Texte contextuel du début (ex. "Nommé par décret présidentiel") |
| `endLabel` | string | Texte contextuel de la fin (ex. "Remplacé lors du remaniement") |
| `context` | text | Description du contexte politique |
| `isCurrent` | boolean | Mandat encore actif |
| `governmentFunction_id` | FK | → GovernmentFunction |
| `personality_id` | FK | → GovernmentPersonality |
| `event_id` | FK | → GovernmentEvent (optionnel) |

**Diagramme d'exemple :**
```
GovernmentPersonality "Jean NOM"
    │
    ├── Mandat 1 (2015-2020)  → Fonction "Directeur général de X"
    ├── Mandat 2 (2020-2024)  → Fonction "Secrétaire d'État chargé de Y"  ← Event "Remaniement 2020"
    └── Mandat 3 (2024-...)   → Fonction "Ministre de Z" ← Event "Remaniement 2024" isCurrent=true
```

---

### 3.9 Subscription Plan *(collection)*

**Table** : `subscription_plans`

| Champ | Type | Description |
|---|---|---|
| `code` | string REQ UNIQUE | Identifiant plan (ex. `NUMERIQUE`, `KIOSQUE`, `COMBINE`, `CORPORATE`) |
| `name` | string REQ | Libellé commercial |
| `tagline` | string | Accroche courte |
| `type` | enum | `individual \| team \| corporate` |
| `maxUsers` | integer | Nb max utilisateurs (1 pour individual) |
| `pricingUnit` | integer | Prix achat unitaire (FCFA) |
| `pricingMonthly` | integer | Prix mensuel (FCFA) |
| `pricingSemester` | integer | Prix semestriel (FCFA) |
| `pricingAnnual` | integer | Prix annuel (FCFA) |
| `highlights` | json | Points forts `["Articles premium", "Kiosque PDF", ...]` |
| `popular` | boolean | Badge "Recommandé" sur le plan |
| `order` | integer | Ordre d'affichage dans la grille |

**Plans standards :**

| Code | Type | Accès articles | Accès kiosque | Multi-users |
|---|---|---|---|---|
| `NUMERIQUE` | individual | ✅ Premium | ❌ | ❌ |
| `KIOSQUE` | individual | ❌ | ✅ PDF | ❌ |
| `COMBINE` | individual | ✅ Premium | ✅ PDF | ❌ |
| `TEAM` | team | ✅ Premium | ✅ PDF | ✅ (≤ maxUsers) |
| `CORPORATE` | corporate | ✅ Premium | ✅ PDF | ✅ illimité |

---

### 3.10 Ad Package *(collection)*

**Table** : `ad_packages`

| Champ | Type | Description |
|---|---|---|
| `code` | string REQ UNIQUE | Identifiant placement (ex. `HEADER_LEADERBOARD`) |
| `name` | string REQ | Nom commercial |
| `placement` | string | Zone de la page (ex. `home-top`, `article-sidebar`) |
| `placementKey` | string | Clé technique utilisée côté front |
| `format` | string | Dimensions (ex. `970x90`, `300x250`) |
| `pricingMonthly` | integer | Tarif mensuel (FCFA) |
| `pricingWeekly` | integer | Tarif hebdomadaire (FCFA) |
| `cpm` | integer | Coût pour mille impressions (FCFA) |
| `isPremium` | boolean | Emplacement premium |
| `isActive` | boolean | Campagne en cours |
| `advertiser` | string | Nom de l'annonceur |
| `headline` | string | Titre de la publicité |
| `body` | text | Texte publicitaire |
| `ctaLabel` | string | Libellé du bouton (ex. "En savoir plus") |
| `ctaUrl` | string | URL cible du clic |
| `imageUrl` | string | URL de la bannière |
| `startsAt` | datetime | Début de diffusion |
| `endsAt` | datetime | Fin de diffusion |
| `impressions` | integer | Compteur d'affichages |

**Règle de diffusion :**
```
isActive = true
  AND published_at != null
  AND (startsAt IS NULL OR startsAt <= NOW())
  AND (endsAt IS NULL OR endsAt >= NOW())
  → Publicité affichée sur le placement correspondant
```

---

### 3.11 Promo Code *(collection)*

**Table** : `promo_codes`

| Champ | Type | Description |
|---|---|---|
| `code` | string REQ UNIQUE | Code saisi par l'utilisateur (insensible à la casse) |
| `discountPercent` | integer | Réduction en % (ex. `20` = -20%) |
| `description` | string | Description interne (non affichée) |
| `isActive` | boolean | Code utilisable |
| `scope` | enum | `all \| first-period \| annual-only` |
| `validUntil` | date | Date d'expiration du code |

**Règle de validation (côté API) :**
```
isActive = true
  AND published_at != null
  AND (validUntil IS NULL OR validUntil >= TODAY)
  → Code valide → retourner discountPercent
```

---

### 3.12 Fact Check *(collection)*

**Table** : `fact_checks`

| Champ | Type | Description |
|---|---|---|
| `claim` | string REQ | Affirmation à vérifier |
| `slug` | uid → claim | URL |
| `verdict` | enum | `vrai \| faux \| trompeur \| en-contexte \| non-verifie` |
| `summary` | text | Résumé du verdict (2-3 phrases) |
| `explanation` | richtext | Analyse détaillée avec sources |
| `sources` | json | Liste des sources `[{label, url}]` |
| `publishedDate` | datetime | Date de publication |
| `tags` | json | Mots-clés |
| `image` | media (img) | Image d'illustration |

**Couleurs des verdicts :**

| Verdict | Couleur | Icône |
|---|---|---|
| `vrai` | `#0A8A43` vert | ✅ |
| `faux` | `#F21F26` rouge | ❌ |
| `trompeur` | `#D97706` orange | ⚠️ |
| `en-contexte` | `#1FA9E1` bleu | ℹ️ |
| `non-verifie` | `#667085` gris | ⏳ |

---

## 4. RELATIONS COMPLÈTES

```
Article (N) ──── manyToOne ────► (1) Author
Article (N) ──── manyToOne ────► (1) Category
Article (N) ──── manyToOne ────► (1) Rubric

Author (1) ────── oneToMany ───► (N) Article  [inverse]
Category (1) ──── oneToMany ───► (N) Article  [inverse]
Rubric (1) ─────── oneToMany ──► (N) Article  [inverse]

GovernmentMandate (N) ── manyToOne ──► (1) GovernmentPersonality
GovernmentMandate (N) ── manyToOne ──► (1) GovernmentFunction
GovernmentMandate (N) ── manyToOne ──► (1) GovernmentEvent  [optionnel]

GovernmentPersonality (1) ── oneToMany ──► (N) GovernmentMandate [inverse]
GovernmentFunction (1) ───── oneToMany ──► (N) GovernmentMandate [inverse]
GovernmentEvent (1) ─────── oneToMany ──► (N) GovernmentMandate [inverse]

[Toutes les autres collections sont autonomes — pas de relations directes]
KiosqueEdition, Personality, Job, Tender, AdPackage,
SubscriptionPlan, PromoCode, FactCheck, MultimediaItem,
InstitutionalPage, Global, About → indépendants
```

---

## 5. WORKFLOWS ET STATUTS

### 5.1 Cycle de vie d'un Article

```
┌─────────────────────────────────────────────────────────────────────────┐
│                     WORKFLOW ARTICLE                                    │
│                                                                         │
│   ┌──────────┐      ┌──────────┐      ┌──────────┐     ┌──────────┐   │
│   │  CRÉATION │─────►│ BROUILLON│─────►│ EN RELECT│────►│  PUBLIÉ  │   │
│   └──────────┘      └──────────┘      └──────────┘     └──────────┘   │
│                           │                │                  │         │
│                           │           (refus)            (dépublier)   │
│                           │                │                  │         │
│                           └────────────────┘            ┌──────────┐   │
│                                                          │ ARCHIVÉ  │   │
│                                                          └──────────┘   │
└─────────────────────────────────────────────────────────────────────────┘

État Strapi    Champ                  Visible API publique
─────────────────────────────────────────────────────────
BROUILLON      published_at = null   ❌ Non
PUBLIÉ         published_at = NOW()  ✅ Oui
ARCHIVÉ        published_at = null   ❌ Non (dépublié manuellement)
```

**Transitions :**
- `CRÉATION → BROUILLON` : rédacteur crée et sauvegarde
- `BROUILLON → PUBLIÉ` : rédacteur clique "Publier" dans Strapi → `published_at` posé
- `PUBLIÉ → ARCHIVÉ` : rédacteur clique "Dépublier" → `published_at = null`
- `ARCHIVÉ → PUBLIÉ` : republication possible à tout moment

**Champs qui déclenchent des comportements front :**

| Champ | Valeur | Comportement |
|---|---|---|
| `isPremium` | `true` | Paywall activé — accès conditionné à l'abonnement |
| `isFeatured` | `true` | Article en hero sur l'accueil |
| `isBreaking` | `true` | Peut être référencé dans un Breaking News |
| `isSponsored` | `true` | Mention "Contenu sponsorisé" affichée |

---

### 5.2 Cycle de vie d'une Édition Kiosque

```
┌─────────────────────────────────────────────────────────────────────────┐
│                  WORKFLOW KIOSQUE EDITION                               │
│                                                                         │
│  Rédaction                                                              │
│  ┌──────────┐    ┌───────────┐    ┌──────────┐    ┌──────────────┐    │
│  │ PDF reçu │───►│ Saisie CMS│───►│ Upload   │───►│  Publication │    │
│  │ de l'imp.│    │(métadonnée│    │ Cover+PDF│    │  (Strapi)    │    │
│  └──────────┘    └───────────┘    └──────────┘    └──────┬───────┘    │
│                                                           │             │
│                                                    ┌──────▼───────┐    │
│                                                    │  Visible sur │    │
│                                                    │  le Kiosque  │    │
│                                                    │  next-journal-numerique    │    │
│                                                    └──────────────┘    │
└─────────────────────────────────────────────────────────────────────────┘

Délai cible : Edition publiée sur le site dans les 2h suivant la réception du PDF
```

---

### 5.3 Cycle de vie d'un Breaking News

```
                    DURÉE DE VIE D'UNE ALERTE
                    ──────────────────────────
  
  Création (isActive=true) ─► Visible en bandeau défilant
          │
          ▼
  Événement terminé ─► isActive=false ─► Invisible (mais conservé)
          │
          ▼
  Archivage après 30j ─► Dépublication Strapi
  
  Règles :
  ─ Plusieurs alertes actives → triées par `order` ASC
  ─ Niveau `urgent` : bandeau rouge clignotant
  ─ Champ `link` → clic sur l'alerte ouvre l'article associé
```

---

### 5.4 Cycle de vie d'un Mandat Gouvernemental

```
  GovernmentEvent (Remaniement)
          │
          │ déclenche
          ▼
  GovernmentMandate (nouveau)
    ├── isCurrent = true
    ├── startDate = date du décret
    └── endDate = null
  
  Concurrent :
  GovernmentMandate (précédent)
    ├── isCurrent = false  ← mis à jour manuellement
    └── endDate = date du décret
  
  Règle front :
  ─ Afficher uniquement les mandats isCurrent=true sur la fiche personnalité
  ─ Onglet "Historique" → tous les mandats triés par startDate DESC
```

---

### 5.5 Workflow Publicité (Ad Package)

```
  Contrat annonceur signé
          │
          ▼
  AdPackage créé dans Strapi
    ├── isActive = false
    ├── startsAt = date début campagne
    └── endsAt = date fin campagne
          │
          ▼  (J-1 ou J0 de la campagne)
  isActive = true  ← activé manuellement par l'admin
          │
          ▼
  next-journal-numerique lit le package actif via :
  GET /api/ad-packages?filters[isActive][$eq]=true
                      &filters[placementKey][$eq]=home-top
          │
  ✦ (startsAt <= NOW <= endsAt) ?
  ├── Oui → Publicité affichée, impressions++ à chaque affichage
  └── Non → Publicité masquée (déclenchement/expiration automatique côté front)
          │
          ▼  (date endsAt passée)
  isActive = false  ← désactivé manuellement
          └── Archivage du package (conserver les stats)
```

---

## 6. RÈGLES MÉTIER

### 6.1 Règles d'accès au contenu (Paywall)

```
RÈGLE P-01 — Article standard (isPremium=false)
  → Accessible à TOUS les profils sans condition

RÈGLE P-02 — Article premium (isPremium=true)
  Vérification :
    1. L'utilisateur est-il authentifié ? (JWT valide)
       Non → Afficher aperçu + paywall CTA
    2. Son abonnement inclut-il les articles premium ?
       (plan = NUMERIQUE | COMBINE | TEAM | CORPORATE)
       Non → Afficher aperçu + CTA upgrade
       Oui → Afficher l'article complet

RÈGLE P-03 — Aperçu paywall
  → Afficher les 2-3 premiers paragraphes du body
  → Utiliser `description` (280c) si body vide
  → NE PAS tronquer le titre (SEO)

RÈGLE P-04 — Kiosque PDF (isPremium=true par défaut)
  → Plan KIOSQUE | COMBINE | TEAM | CORPORATE → Lecture + téléchargement
  → Plan NUMERIQUE → Aperçu couverture uniquement
  → Non abonné → Aperçu couverture + CTA achat unitaire (`price` FCFA)
```

### 6.2 Règles de publication éditoriale

```
RÈGLE E-01 — Article publié
  → published_at != null ET date <= NOW()

RÈGLE E-02 — Un seul article isFeatured=true à la fois (recommandation)
  → Plusieurs autorisés techniquement mais front prend le premier

RÈGLE E-03 — Breaking News actif
  → isActive=true ET published_at != null
  → Plusieurs actifs possibles → triés par order ASC

RÈGLE E-04 — Edition du jour
  → Dernière kiosque_edition par publishDate DESC
  → Utilisée sur l'accueil et la page kiosque hero

RÈGLE E-05 — slug unique par type
  → Généré automatiquement depuis title/claim/name
  → Modifiable manuellement (attention aux redirections 301)
```

### 6.3 Règles de l'état gouvernemental

```
RÈGLE G-01 — Mandat courant
  → isCurrent=true → affiché dans le bloc principal
  → Obligation : un seul mandat isCurrent=true par personnalité

RÈGLE G-02 — Cohérence des dates
  → endDate > startDate (si renseigné)
  → Si isCurrent=true → endDate doit être null

RÈGLE G-03 — Mise à jour lors d'un remaniement
  1. Créer le GovernmentEvent (type=remaniement, date)
  2. Fermer l'ancien mandat (isCurrent=false, endDate=date du décret)
  3. Créer le nouveau mandat (isCurrent=true, event_id → nouvel événement)

RÈGLE G-04 — Personnalité sans mandat courant
  → Toujours affichée dans le catalogue "Personnalités"
  → Exclue du "Tableau de bord gouvernemental" actuel
```

### 6.4 Règles des codes promo

```
RÈGLE PR-01 — Validation d'un code
  Conditions cumulatives :
    1. isActive = true
    2. published_at != null
    3. validUntil IS NULL OU validUntil >= TODAY
  → Toutes vraies → code valide, retourner discountPercent

RÈGLE PR-02 — Portée du code (scope)
  all          → Applicable à tous les plans, durées
  first-period → Applicable uniquement à la première période
  annual-only  → Applicable uniquement aux abonnements annuels

RÈGLE PR-03 — Insensibilité à la casse
  → Normaliser en MAJUSCULES avant validation
```

### 6.5 Règles des offres d'emploi / appels d'offres

```
RÈGLE J-01 — Offre expirée
  → deadline < TODAY → offre grisée mais conservée en ligne
  → Comportement recommandé : masquer les candidatures

RÈGLE J-02 — Emploi premium
  → isPremium=true → aperçu titre+société seulement pour visiteurs non connectés

RÈGLE J-03 — Appel d'offres avec document
  → Si `document` (média) est présent → lien de téléchargement PDF
  → Sinon → lien externe `documentsUrl`
```

---

## 7. INDEX ET PERFORMANCES

### 7.1 Index recommandés (MySQL)

```sql
-- Articles — requêtes les plus fréquentes
CREATE INDEX idx_articles_category     ON articles(category_id);
CREATE INDEX idx_articles_rubric       ON articles(rubric_id);
CREATE INDEX idx_articles_published    ON articles(published_at DESC);
CREATE INDEX idx_articles_featured     ON articles(is_featured);
CREATE INDEX idx_articles_premium      ON articles(is_premium);
CREATE INDEX idx_articles_slug         ON articles(slug);

-- Kiosque — tri par date de parution
CREATE INDEX idx_editions_publish_date ON kiosque_editions(publish_date DESC);
CREATE INDEX idx_editions_publication  ON kiosque_editions(publication);

-- Breaking News — filtre actifs
CREATE INDEX idx_breaking_active       ON breaking_news_items(is_active, order);

-- Mandats — filtre courants
CREATE INDEX idx_mandates_current      ON government_mandates(is_current);
CREATE INDEX idx_mandates_personality  ON government_mandates(personality_id);

-- Ad Packages — filtre placement actif
CREATE INDEX idx_ads_active_placement  ON ad_packages(is_active, placement_key);

-- Codes promo — recherche par code
CREATE UNIQUE INDEX idx_promo_code     ON promo_codes(code);
```

### 7.2 Requêtes API les plus utilisées

```
Accueil :
  GET /api/articles?populate=cover,author,category&filters[isFeatured][$eq]=true&limit=1
  GET /api/articles?populate=cover,category&sort=publishedAt:desc&limit=10
  GET /api/breaking-news?filters[isActive][$eq]=true&sort=order:asc
  GET /api/kiosque-editions?sort=publishDate:desc&limit=1

Rubrique :
  GET /api/articles?populate=cover,author&filters[category][slug][$eq]=politique
      &sort=publishedAt:desc&pagination[limit]=12

Article :
  GET /api/articles?filters[slug][$eq]=[slug]&populate=cover,author,category,rubric

Gouvernement :
  GET /api/government-personalities?populate=avatar
  GET /api/government-mandates?filters[isCurrent][$eq]=true
      &populate=governmentFunction,personality
```

---

## 8. TYPES STRAPI — SINGLE VS COLLECTION

| Type | Catégorie Strapi | Description |
|---|---|---|
| `Global` | **Single Type** | Un seul enregistrement — config globale du site |
| `About` | **Single Type** | Un seul enregistrement — page À propos |
| Tous les autres | **Collection Type** | Plusieurs enregistrements |

---

## 9. CHAMPS COMMUNS (TOUS LES TYPES)

Strapi ajoute automatiquement sur chaque entité :

| Champ | Type | Description |
|---|---|---|
| `id` | integer (auto) | Clé primaire |
| `documentId` | string | ID unique Strapi v5 (remplace l'ancien `id` pour les API) |
| `createdAt` | datetime | Date de création |
| `updatedAt` | datetime | Dernière modification |
| `publishedAt` | datetime \| null | `null` = brouillon, datetime = publié |
| `locale` | string | Langue (si i18n activé) |

> **Important Strapi v5 :** L'API REST utilise `documentId` (string UUID) et non `id` (integer) pour les requêtes de type `GET /api/articles/[documentId]`.

---

*Document maintenu à jour avec les schémas réels de `strapi-journal-numerique/src/api/`. Toute modification des content types doit être reflétée ici.*
