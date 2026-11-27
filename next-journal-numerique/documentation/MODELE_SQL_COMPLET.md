# MODÈLE SQL COMPLET
## Plateforme Numérique Cameroon Tribune (CT)

**Référence** : CT-DOC-DB-001  
**Version** : 1.0  
**Date** : Mai 2026  
**Statut** : Document de référence — dérivé des schémas Strapi v5 réels  
**Sources** : `strapi-journal-numerique/src/api/*/content-types/*/schema.json` · `strapi-abonnement-numerique/src/api/*/content-types/*/schema.json`

> **Note Strapi v5** : Strapi v5 génère les tables automatiquement depuis les `schema.json`.  
> Chaque table inclut `id` (integer PK) **et** `document_id` (UUID, l'identifiant public).  
> Les relations many-to-many utilisent des tables de liaison suffixées `_lnk`.  
> Ne jamais modifier les tables Strapi directement — toujours passer par `schema.json`.

---

## TABLE DES MATIÈRES

1. [Conventions et architecture](#1-conventions-et-architecture)
2. [Base MySQL — strapi-journal-numerique (éditorial)](#2-base-mysql--strapi-journal-numerique-éditorial)
3. [Base PostgreSQL — strapi-abonnement-numerique](#3-base-postgresql--strapi-abonnement-numerique)
4. [Tables système Strapi](#4-tables-système-strapi)
5. [Index et performances](#5-index-et-performances)
6. [Contraintes et règles d'intégrité](#6-contraintes-et-règles-dintégrité)
7. [Patterns ORM Strapi v5](#7-patterns-orm-strapi-v5)
8. [Requêtes de référence](#8-requêtes-de-référence)
9. [Migrations et évolutions](#9-migrations-et-évolutions)

---

## 1. CONVENTIONS ET ARCHITECTURE

### 1.1 Deux bases de données indépendantes

```
VPS journal-numerique-net (Docker bridge)
│
├── ct-mysql-1     (MySQL 8.0)
│   └── strapi_ct           ← Base éditorial (strapi-journal-numerique)
│       21 content types    ← articles, rubriques, authors, ...
│
└── ct-postgres-1  (PostgreSQL 16)
    └── strapi_abonnement   ← Base abonnement (strapi-abonnement-numerique)
        6+ content types    ← subscribers, password_resets, ...
```

### 1.2 Conventions de nommage Strapi v5

| Concept | Convention | Exemple |
|---|---|---|
| Table principale | `collectionName` du schema.json | `articles`, `subscribers` |
| Table single type | `collectionName` + `_s` | `globals_s`, `breaking_news_s` |
| Colonne booléen (MySQL) | `TINYINT(1)` | `is_premium`, `is_active` |
| Colonne booléen (PG) | `BOOLEAN` | `is_premium`, `is_active` |
| Clé étrangère directe | `{relation}_id` | `author_id`, `rubric_id` |
| Table de liaison | `{table_a}_{field}_{table_b}_lnk` | `articles_author_lnk` |
| Champ document public | `document_id` (VARCHAR 255, UNIQUE) | UUID Strapi v5 |
| Timestamps | `created_at`, `updated_at` | DATETIME / TIMESTAMPTZ |
| Draft/Publish | `published_at` | NULL = brouillon |
| Soft delete | `deleted_at` | NULL = actif |
| Champ privé | Présent en DB, exclu du SELECT API | `password`, `token_hash` |

### 1.3 Mapping types Strapi → SQL

| Type Strapi | MySQL | PostgreSQL |
|---|---|---|
| `string` | `VARCHAR(255)` | `VARCHAR(255)` |
| `text` | `TEXT` | `TEXT` |
| `richtext` | `LONGTEXT` | `TEXT` |
| `integer` | `INT` | `INTEGER` |
| `biginteger` | `BIGINT` | `BIGINT` |
| `float` | `FLOAT` | `FLOAT` |
| `decimal` | `DECIMAL(10,2)` | `DECIMAL(10,2)` |
| `boolean` | `TINYINT(1) DEFAULT 0` | `BOOLEAN DEFAULT FALSE` |
| `date` | `DATE` | `DATE` |
| `datetime` | `DATETIME(6)` | `TIMESTAMPTZ` |
| `email` | `VARCHAR(255)` | `VARCHAR(255)` |
| `password` | `VARCHAR(255)` | `VARCHAR(255)` |
| `uid` | `VARCHAR(255) UNIQUE` | `VARCHAR(255) UNIQUE` |
| `json` | `JSON` | `JSONB` |
| `enumeration` | `VARCHAR(255)` | `VARCHAR(255)` |
| `media` | Relations → `strapi_files` | → `strapi_files` |
| `dynamiczone` | `JSON` | `JSONB` |
| `blocks` | `JSON` | `JSONB` |

---

## 2. BASE MYSQL — strapi-journal-numerique (ÉDITORIAL)

### 2.1 Table `articles`

```sql
CREATE TABLE `articles` (
  -- Strapi v5 standard columns
  `id`               INT            NOT NULL AUTO_INCREMENT,
  `document_id`      VARCHAR(255)   NOT NULL,

  -- Editorial fields
  `title`            VARCHAR(255)   NOT NULL,
  `subtitle`         TEXT           DEFAULT NULL,
  `description`      TEXT           DEFAULT NULL,          -- max 280c (validé app)
  `slug`             VARCHAR(255)   NOT NULL,
  `image_caption`    VARCHAR(255)   DEFAULT NULL,
  `image_url`        VARCHAR(255)   DEFAULT NULL,
  `body`             LONGTEXT       DEFAULT NULL,          -- CKEditor HTML
  `is_premium`       TINYINT(1)     NOT NULL DEFAULT 0,
  `is_sponsored`     TINYINT(1)     NOT NULL DEFAULT 0,
  `is_breaking`      TINYINT(1)     NOT NULL DEFAULT 0,
  `is_featured`      TINYINT(1)     NOT NULL DEFAULT 0,
  `read_time`        INT            DEFAULT NULL,          -- minutes
  `views`            INT            NOT NULL DEFAULT 0,
  `tags`             JSON           DEFAULT NULL,          -- ["tag1","tag2"]
  `published_date`   DATETIME(6)    DEFAULT NULL,          -- éditoriale
  `blocks`           JSON           DEFAULT NULL,          -- dynamiczone
  `sub_rubric`       VARCHAR(255)   DEFAULT NULL,

  -- Strapi i18n
  `locale`           VARCHAR(255)   NOT NULL DEFAULT 'fr',

  -- Strapi Draft/Publish (seul content type avec draftAndPublish: true)
  `published_at`     DATETIME(6)    DEFAULT NULL,          -- NULL = brouillon

  -- Strapi timestamps
  `created_at`       DATETIME(6)    NOT NULL,
  `updated_at`       DATETIME(6)    NOT NULL,

  -- Strapi creator tracking
  `created_by_id`    INT            DEFAULT NULL,          -- FK → strapi_users
  `updated_by_id`    INT            DEFAULT NULL,          -- FK → strapi_users

  PRIMARY KEY (`id`),
  UNIQUE KEY `articles_document_id_locale_unique` (`document_id`, `locale`),
  UNIQUE KEY `articles_slug_locale_unique` (`slug`, `locale`),
  KEY `articles_created_by_id_fk` (`created_by_id`),
  KEY `articles_updated_by_id_fk` (`updated_by_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.2 Table `rubriques`

```sql
CREATE TABLE `rubriques` (
  `id`                      INT            NOT NULL AUTO_INCREMENT,
  `document_id`             VARCHAR(255)   NOT NULL,
  `slug`                    VARCHAR(255)   NOT NULL,
  `title`                   VARCHAR(255)   NOT NULL,
  `short_description`       TEXT           DEFAULT NULL,
  `long_description`        TEXT           DEFAULT NULL,
  `primary_color`           VARCHAR(255)   DEFAULT NULL,   -- hex #0A8A43
  `secondary_color`         VARCHAR(255)   DEFAULT NULL,
  `accent_color`            VARCHAR(255)   DEFAULT NULL,
  `background_color`        VARCHAR(255)   DEFAULT NULL,
  `text_color`              VARCHAR(255)   DEFAULT NULL,
  `hero_style`              VARCHAR(255)   DEFAULT NULL,   -- enum: default|featured|minimal
  `newsletter_title`        VARCHAR(255)   DEFAULT NULL,
  `newsletter_description`  TEXT           DEFAULT NULL,
  `sub_rubrics`             JSON           DEFAULT NULL,
  `top_articles`            JSON           DEFAULT NULL,
  `order`                   INT            NOT NULL DEFAULT 0,
  `locale`                  VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at`            DATETIME(6)    DEFAULT NULL,
  `created_at`              DATETIME(6)    NOT NULL,
  `updated_at`              DATETIME(6)    NOT NULL,
  `created_by_id`           INT            DEFAULT NULL,
  `updated_by_id`           INT            DEFAULT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `rubriques_document_id_locale_unique` (`document_id`, `locale`),
  UNIQUE KEY `rubriques_slug_locale_unique` (`slug`, `locale`),
  KEY `rubriques_order_idx` (`order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.3 Table `authors`

```sql
CREATE TABLE `authors` (
  `id`           INT            NOT NULL AUTO_INCREMENT,
  `document_id`  VARCHAR(255)   NOT NULL,
  `name`         VARCHAR(255)   NOT NULL,
  `slug`         VARCHAR(255)   DEFAULT NULL,
  `email`        VARCHAR(255)   DEFAULT NULL,
  `bio`          TEXT           DEFAULT NULL,
  `initials`     VARCHAR(10)    DEFAULT NULL,
  `locale`       VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6)    DEFAULT NULL,
  `created_at`   DATETIME(6)    NOT NULL,
  `updated_at`   DATETIME(6)    NOT NULL,
  `created_by_id` INT           DEFAULT NULL,
  `updated_by_id` INT           DEFAULT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `authors_document_id_locale_unique` (`document_id`, `locale`),
  UNIQUE KEY `authors_slug_locale_unique` (`slug`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.4 Table `categories`

```sql
CREATE TABLE `categories` (
  `id`           INT            NOT NULL AUTO_INCREMENT,
  `document_id`  VARCHAR(255)   NOT NULL,
  `name`         VARCHAR(255)   NOT NULL,
  `slug`         VARCHAR(255)   DEFAULT NULL,
  `description`  TEXT           DEFAULT NULL,
  `color`        VARCHAR(255)   DEFAULT NULL,
  `locale`       VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6)    DEFAULT NULL,
  `created_at`   DATETIME(6)    NOT NULL,
  `updated_at`   DATETIME(6)    NOT NULL,
  `created_by_id` INT           DEFAULT NULL,
  `updated_by_id` INT           DEFAULT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `categories_document_id_locale_unique` (`document_id`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.5 Table `kiosque_editions`

```sql
CREATE TABLE `kiosque_editions` (
  `id`               INT            NOT NULL AUTO_INCREMENT,
  `document_id`      VARCHAR(255)   NOT NULL,
  `title`            VARCHAR(255)   NOT NULL,
  `issue_number`     VARCHAR(255)   NOT NULL,
  `publication_date` DATE           DEFAULT NULL,
  `pdf_url`          VARCHAR(255)   NOT NULL,
  `page_count`       INT            DEFAULT NULL,
  `is_available`     TINYINT(1)     NOT NULL DEFAULT 1,
  `locale`           VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at`     DATETIME(6)    DEFAULT NULL,
  `created_at`       DATETIME(6)    NOT NULL,
  `updated_at`       DATETIME(6)    NOT NULL,
  `created_by_id`    INT            DEFAULT NULL,
  `updated_by_id`    INT            DEFAULT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `kiosque_editions_document_id_locale_unique` (`document_id`, `locale`),
  KEY `kiosque_editions_publication_date_idx` (`publication_date`),
  KEY `kiosque_editions_is_available_idx` (`is_available`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.6 Tables module gouvernement

```sql
-- Personnalités gouvernementales
CREATE TABLE `government_personalities` (
  `id`                    INT            NOT NULL AUTO_INCREMENT,
  `document_id`           VARCHAR(255)   NOT NULL,
  `slug`                  VARCHAR(255)   DEFAULT NULL,
  `name`                  VARCHAR(255)   NOT NULL,
  `function`              VARCHAR(255)   DEFAULT NULL,
  `institution`           VARCHAR(255)   DEFAULT NULL,
  `branch`                VARCHAR(255)   DEFAULT NULL,   -- enum
  `badge`                 VARCHAR(255)   DEFAULT NULL,
  `badge_color`           VARCHAR(255)   DEFAULT NULL,
  `category`              VARCHAR(255)   DEFAULT NULL,   -- enum
  `photo`                 VARCHAR(255)   DEFAULT NULL,
  `birth_date`            VARCHAR(255)   DEFAULT NULL,
  `birth_place`           VARCHAR(255)   DEFAULT NULL,
  `nationality`           VARCHAR(255)   DEFAULT NULL,
  `bio`                   JSON           DEFAULT NULL,
  `tags`                  JSON           DEFAULT NULL,
  `articles_count`        INT            NOT NULL DEFAULT 0,
  `views`                 INT            NOT NULL DEFAULT 0,
  `related_article_slugs` JSON           DEFAULT NULL,
  `locale`                VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at`          DATETIME(6)    DEFAULT NULL,
  `created_at`            DATETIME(6)    NOT NULL,
  `updated_at`            DATETIME(6)    NOT NULL,
  `created_by_id`         INT            DEFAULT NULL,
  `updated_by_id`         INT            DEFAULT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `gov_personalities_document_id_locale_unique` (`document_id`, `locale`),
  UNIQUE KEY `gov_personalities_slug_locale_unique` (`slug`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Fonctions gouvernementales
CREATE TABLE `government_functions` (
  `id`           INT            NOT NULL AUTO_INCREMENT,
  `document_id`  VARCHAR(255)   NOT NULL,
  `function_id`  VARCHAR(255)   NOT NULL,               -- businessKey UNIQUE
  `title`        VARCHAR(255)   NOT NULL,
  `institution`  VARCHAR(255)   DEFAULT NULL,
  `branch`       VARCHAR(255)   DEFAULT NULL,           -- enum
  `group_name`   VARCHAR(255)   DEFAULT NULL,
  `order`        INT            NOT NULL DEFAULT 0,
  `short_label`  VARCHAR(255)   DEFAULT NULL,
  `locale`       VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6)    DEFAULT NULL,
  `created_at`   DATETIME(6)    NOT NULL,
  `updated_at`   DATETIME(6)    NOT NULL,
  `created_by_id` INT           DEFAULT NULL,
  `updated_by_id` INT           DEFAULT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `gov_functions_document_id_locale_unique` (`document_id`, `locale`),
  UNIQUE KEY `gov_functions_function_id_unique` (`function_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Événements gouvernementaux
CREATE TABLE `government_events` (
  `id`                   INT            NOT NULL AUTO_INCREMENT,
  `document_id`          VARCHAR(255)   NOT NULL,
  `event_id`             VARCHAR(255)   NOT NULL,       -- businessKey UNIQUE
  `title`                VARCHAR(255)   NOT NULL,
  `type`                 VARCHAR(255)   DEFAULT NULL,   -- enum
  `date`                 DATE           NOT NULL,
  `summary`              TEXT           DEFAULT NULL,
  `highlight`            TEXT           DEFAULT NULL,
  `related_search`       VARCHAR(255)   DEFAULT NULL,
  `related_article_slug` VARCHAR(255)   DEFAULT NULL,
  `locale`               VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at`         DATETIME(6)    DEFAULT NULL,
  `created_at`           DATETIME(6)    NOT NULL,
  `updated_at`           DATETIME(6)    NOT NULL,
  `created_by_id`        INT            DEFAULT NULL,
  `updated_by_id`        INT            DEFAULT NULL,

  PRIMARY KEY (`id`),
  UNIQUE KEY `gov_events_document_id_locale_unique` (`document_id`, `locale`),
  UNIQUE KEY `gov_events_event_id_unique` (`event_id`),
  KEY `gov_events_date_idx` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Mandats (lie Personnalité, Fonction et Événement)
CREATE TABLE `government_mandates` (
  `id`              INT            NOT NULL AUTO_INCREMENT,
  `document_id`     VARCHAR(255)   NOT NULL,
  `mandate_id`      VARCHAR(255)   NOT NULL,           -- businessKey UNIQUE
  `start_date`      DATE           NOT NULL,
  `end_date`        DATE           DEFAULT NULL,
  `start_label`     VARCHAR(255)   DEFAULT NULL,
  `end_label`       VARCHAR(255)   DEFAULT NULL,
  `context`         TEXT           DEFAULT NULL,
  `is_current`      TINYINT(1)     NOT NULL DEFAULT 0,
  `locale`          VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at`    DATETIME(6)    DEFAULT NULL,
  `created_at`      DATETIME(6)    NOT NULL,
  `updated_at`      DATETIME(6)    NOT NULL,
  `created_by_id`   INT            DEFAULT NULL,
  `updated_by_id`   INT            DEFAULT NULL,

  -- Relations (FK via tables _lnk Strapi)
  -- government_mandates_personality_lnk  → government_personalities
  -- government_mandates_function_lnk     → government_functions
  -- government_mandates_event_lnk        → government_events

  PRIMARY KEY (`id`),
  UNIQUE KEY `gov_mandates_document_id_locale_unique` (`document_id`, `locale`),
  UNIQUE KEY `gov_mandates_mandate_id_unique` (`mandate_id`),
  KEY `gov_mandates_is_current_idx` (`is_current`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.7 Autres content types (structure condensée)

```sql
-- personalities (personnalités hors gouvernement)
CREATE TABLE `personalities` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `document_id` VARCHAR(255) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) DEFAULT NULL,
  `category` VARCHAR(255) DEFAULT NULL,
  `bio` TEXT DEFAULT NULL,
  `birth_date` VARCHAR(255) DEFAULT NULL,
  `nationality` VARCHAR(255) DEFAULT NULL,
  `tags` JSON DEFAULT NULL,
  `views` INT NOT NULL DEFAULT 0,
  `locale` VARCHAR(255) NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6) DEFAULT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `personalities_document_id_locale_unique` (`document_id`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- jobs (offres d'emploi)
CREATE TABLE `jobs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `document_id` VARCHAR(255) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `company` VARCHAR(255) DEFAULT NULL,
  `location` VARCHAR(255) DEFAULT NULL,
  `contract_type` VARCHAR(255) DEFAULT NULL,           -- enum: CDI|CDD|Stage|...
  `deadline` DATE DEFAULT NULL,
  `description` LONGTEXT DEFAULT NULL,
  `requirements` TEXT DEFAULT NULL,
  `salary_range` VARCHAR(255) DEFAULT NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `locale` VARCHAR(255) NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6) DEFAULT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `jobs_document_id_locale_unique` (`document_id`, `locale`),
  KEY `jobs_deadline_idx` (`deadline`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- tenders (appels d'offres)
CREATE TABLE `tenders` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `document_id` VARCHAR(255) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `reference` VARCHAR(255) DEFAULT NULL,
  `authority` VARCHAR(255) DEFAULT NULL,
  `deadline` DATE DEFAULT NULL,
  `description` LONGTEXT DEFAULT NULL,
  `category` VARCHAR(255) DEFAULT NULL,
  `locale` VARCHAR(255) NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6) DEFAULT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `tenders_document_id_locale_unique` (`document_id`, `locale`),
  KEY `tenders_deadline_idx` (`deadline`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- multimedia_items
CREATE TABLE `multimedia_items` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `document_id` VARCHAR(255) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `type` VARCHAR(255) DEFAULT NULL,                    -- enum: video|audio|gallery
  `url` VARCHAR(255) DEFAULT NULL,
  `thumbnail_url` VARCHAR(255) DEFAULT NULL,
  `duration` INT DEFAULT NULL,                         -- seconds
  `description` TEXT DEFAULT NULL,
  `rubric` VARCHAR(255) DEFAULT NULL,
  `tags` JSON DEFAULT NULL,
  `views` INT NOT NULL DEFAULT 0,
  `locale` VARCHAR(255) NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6) DEFAULT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `multimedia_items_document_id_locale_unique` (`document_id`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- fact_checks
CREATE TABLE `fact_checks` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `document_id` VARCHAR(255) NOT NULL,
  `claim` TEXT NOT NULL,
  `verdict` VARCHAR(255) DEFAULT NULL,                 -- enum: vrai|faux|trompeur|...
  `explanation` LONGTEXT DEFAULT NULL,
  `sources` JSON DEFAULT NULL,
  `related_article_slug` VARCHAR(255) DEFAULT NULL,
  `locale` VARCHAR(255) NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6) DEFAULT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `fact_checks_document_id_locale_unique` (`document_id`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ad_packages (publicité)
CREATE TABLE `ad_packages` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `document_id` VARCHAR(255) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `format` VARCHAR(255) DEFAULT NULL,
  `placement` VARCHAR(255) DEFAULT NULL,
  `price` DECIMAL(10,2) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `is_available` TINYINT(1) NOT NULL DEFAULT 1,
  `locale` VARCHAR(255) NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6) DEFAULT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ad_packages_document_id_locale_unique` (`document_id`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- subscription_plans (plans strapi-journal-numerique, séparé du strapi-abonnement-numerique)
CREATE TABLE `subscription_plans` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `document_id` VARCHAR(255) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `price` DECIMAL(10,2) DEFAULT NULL,
  `duration_months` INT DEFAULT NULL,
  `features` JSON DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `locale` VARCHAR(255) NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6) DEFAULT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `subscription_plans_document_id_locale_unique` (`document_id`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- promo_codes
CREATE TABLE `promo_codes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `document_id` VARCHAR(255) NOT NULL,
  `code` VARCHAR(255) NOT NULL,
  `discount_type` VARCHAR(255) DEFAULT NULL,           -- enum: percent|fixed
  `discount_value` DECIMAL(10,2) DEFAULT NULL,
  `valid_from` DATE DEFAULT NULL,
  `valid_until` DATE DEFAULT NULL,
  `max_uses` INT DEFAULT NULL,
  `used_count` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `locale` VARCHAR(255) NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6) DEFAULT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `promo_codes_document_id_locale_unique` (`document_id`, `locale`),
  UNIQUE KEY `promo_codes_code_unique` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- institutional_pages (pages statiques institutionnelles)
CREATE TABLE `institutional_pages` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `document_id` VARCHAR(255) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `content` LONGTEXT DEFAULT NULL,
  `meta_description` VARCHAR(255) DEFAULT NULL,
  `locale` VARCHAR(255) NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6) DEFAULT NULL,
  `created_at` DATETIME(6) NOT NULL,
  `updated_at` DATETIME(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `institutional_pages_document_id_locale_unique` (`document_id`, `locale`),
  UNIQUE KEY `institutional_pages_slug_locale_unique` (`slug`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.8 Single types

```sql
-- breaking_news_s (single type — une seule entrée)
CREATE TABLE `breaking_news_s` (
  `id`           INT            NOT NULL AUTO_INCREMENT,
  `document_id`  VARCHAR(255)   NOT NULL,
  `title`        VARCHAR(255)   DEFAULT NULL,
  `content`      TEXT           DEFAULT NULL,
  `is_active`    TINYINT(1)     NOT NULL DEFAULT 0,
  `link`         VARCHAR(255)   DEFAULT NULL,
  `locale`       VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at` DATETIME(6)    DEFAULT NULL,
  `created_at`   DATETIME(6)    NOT NULL,
  `updated_at`   DATETIME(6)    NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `breaking_news_s_document_id_locale_unique` (`document_id`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- globals_s (paramètres globaux du site)
CREATE TABLE `globals_s` (
  `id`             INT            NOT NULL AUTO_INCREMENT,
  `document_id`    VARCHAR(255)   NOT NULL,
  `site_name`      VARCHAR(255)   DEFAULT NULL,
  `site_url`       VARCHAR(255)   DEFAULT NULL,
  `description`    TEXT           DEFAULT NULL,
  `keywords`       TEXT           DEFAULT NULL,
  `twitter_handle` VARCHAR(255)   DEFAULT NULL,
  `locale`         VARCHAR(255)   NOT NULL DEFAULT 'fr',
  `published_at`   DATETIME(6)    DEFAULT NULL,
  `created_at`     DATETIME(6)    NOT NULL,
  `updated_at`     DATETIME(6)    NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `globals_s_document_id_locale_unique` (`document_id`, `locale`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.9 Tables de liaison (relations many-to-many)

```sql
-- Articles → Author (belongsTo, mais Strapi crée une table lnk)
CREATE TABLE `articles_author_lnk` (
  `id`          INT  NOT NULL AUTO_INCREMENT,
  `article_id`  INT  NOT NULL,
  `author_id`   INT  NOT NULL,
  `article_ord` DOUBLE DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `articles_author_lnk_uq` (`article_id`, `author_id`),
  KEY `articles_author_lnk_fk` (`article_id`),
  KEY `articles_author_inv_fk` (`author_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Articles → Rubric
CREATE TABLE `articles_rubric_lnk` (
  `id`          INT  NOT NULL AUTO_INCREMENT,
  `article_id`  INT  NOT NULL,
  `rubric_id`   INT  NOT NULL,
  `article_ord` DOUBLE DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `articles_rubric_lnk_uq` (`article_id`, `rubric_id`),
  KEY `articles_rubric_lnk_fk` (`article_id`),
  KEY `articles_rubric_inv_fk` (`rubric_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Articles → Category
CREATE TABLE `articles_category_lnk` (
  `id`          INT  NOT NULL AUTO_INCREMENT,
  `article_id`  INT  NOT NULL,
  `category_id` INT  NOT NULL,
  `article_ord` DOUBLE DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `articles_category_lnk_uq` (`article_id`, `category_id`),
  KEY `articles_category_lnk_fk` (`article_id`),
  KEY `articles_category_inv_fk` (`category_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Government Mandates → Personality
CREATE TABLE `government_mandates_personality_lnk` (
  `id`                       INT  NOT NULL AUTO_INCREMENT,
  `government_mandate_id`    INT  NOT NULL,
  `government_personality_id` INT NOT NULL,
  `government_mandate_ord`   DOUBLE DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `gov_mandates_personality_lnk_uq`
    (`government_mandate_id`, `government_personality_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Government Mandates → Function
CREATE TABLE `government_mandates_function_lnk` (
  `id`                      INT  NOT NULL AUTO_INCREMENT,
  `government_mandate_id`   INT  NOT NULL,
  `government_function_id`  INT  NOT NULL,
  `government_mandate_ord`  DOUBLE DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `gov_mandates_function_lnk_uq`
    (`government_mandate_id`, `government_function_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 3. BASE POSTGRESQL — strapi-abonnement-numerique

### 3.1 Table `subscribers` (principale)

```sql
CREATE TABLE subscribers (
  -- Strapi v5 standard
  id                      SERIAL PRIMARY KEY,
  document_id             VARCHAR(255)  NOT NULL,

  -- Identité
  name                    VARCHAR(255)  NOT NULL,
  email                   VARCHAR(254)  NOT NULL,
  phone                   VARCHAR(255)  DEFAULT NULL,
  phone_number            VARCHAR(255)  DEFAULT NULL,
  preferred_reset_channel VARCHAR(255)  NOT NULL DEFAULT 'email',
                          -- CHECK preferred_reset_channel IN ('email','sms','whatsapp')
  company                 VARCHAR(255)  DEFAULT NULL,
  category                VARCHAR(255)  NOT NULL DEFAULT 'personnel',

  -- Abonnement
  account_status          VARCHAR(255)  NOT NULL DEFAULT 'actif',
  subscription            VARCHAR(255)  DEFAULT NULL,   -- nom de la formule
  expiry                  VARCHAR(255)  DEFAULT NULL,   -- date expiration (string)
  registered_at           VARCHAR(255)  DEFAULT NULL,
  last_access             VARCHAR(255)  DEFAULT NULL,
  is_active               BOOLEAN       NOT NULL DEFAULT TRUE,
  must_change_password    BOOLEAN       NOT NULL DEFAULT TRUE,

  -- Données utilisateur
  reading_progress        JSONB         DEFAULT NULL,   -- {"slug": position}
  reading_bookmarks       JSONB         DEFAULT NULL,   -- ["slug1","slug2",...]
  last_device_revocation_at TIMESTAMPTZ DEFAULT NULL,

  -- Sécurité — champs PRIVÉS (exclus des réponses API via "private": true)
  password                VARCHAR(255)  DEFAULT NULL,   -- bcrypt hash cost 12
  password_history_hashes JSONB         DEFAULT NULL,   -- [hash1, hash2, hash3]
  failed_login_attempts   INTEGER       NOT NULL DEFAULT 0,
  locked_until            TIMESTAMPTZ   DEFAULT NULL,
  default_password_hash   VARCHAR(255)  DEFAULT NULL,
  reset_token             VARCHAR(255)  DEFAULT NULL,   -- legacy (remplacé par password_resets)
  reset_token_expiry      VARCHAR(255)  DEFAULT NULL,

  -- Soft delete
  deleted_at              TIMESTAMPTZ   DEFAULT NULL,

  -- Strapi timestamps
  created_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  created_by_id           INTEGER       DEFAULT NULL,
  updated_by_id           INTEGER       DEFAULT NULL,

  CONSTRAINT subscribers_document_id_unique UNIQUE (document_id),
  CONSTRAINT subscribers_email_unique       UNIQUE (email)
);

-- Contraintes métier (commentaires car Strapi gère ces règles applicativement)
-- email format : validé par Strapi (type: "email")
-- preferred_reset_channel : enum ['email','sms','whatsapp'] validé Strapi
-- password : JAMAIS en clair — toujours bcrypt hash cost 12
```

### 3.2 Table `password_resets`

```sql
CREATE TABLE password_resets (
  id                      SERIAL PRIMARY KEY,
  document_id             VARCHAR(255)  NOT NULL,

  -- Token sécurisé
  token_hash              VARCHAR(255)  NOT NULL,
    -- bcrypt(token_hex_96_chars, 12) — champ PRIVÉ, jamais exposé via API

  -- Métadonnées reset
  method                  VARCHAR(255)  NOT NULL DEFAULT 'email',
    -- CHECK method IN ('email','code','sms','whatsapp')
  status                  VARCHAR(255)  NOT NULL DEFAULT 'pending',
    -- CHECK status IN ('pending','used','expired')
  expires_at              TIMESTAMPTZ   NOT NULL,
    -- email reset: now + 24h | code reset: now + 72h
  used_at                 TIMESTAMPTZ   DEFAULT NULL,

  -- Audit trail (admin qui a créé le reset)
  created_by_admin        VARCHAR(255)  DEFAULT NULL,
  created_by_admin_email  VARCHAR(255)  DEFAULT NULL,
  created_by_admin_name   VARCHAR(255)  DEFAULT NULL,

  -- Strapi timestamps
  created_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  created_by_id           INTEGER       DEFAULT NULL,
  updated_by_id           INTEGER       DEFAULT NULL,

  CONSTRAINT password_resets_document_id_unique UNIQUE (document_id)
);

-- Table de liaison (Strapi v5 — relation subscriber → password_resets)
CREATE TABLE password_resets_subscriber_lnk (
  id                    SERIAL PRIMARY KEY,
  password_reset_id     INTEGER NOT NULL,
  subscriber_id         INTEGER NOT NULL,
  password_reset_ord    FLOAT   DEFAULT NULL,
  CONSTRAINT password_resets_subscriber_lnk_uq UNIQUE (password_reset_id, subscriber_id)
);
```

### 3.3 Table `blacklists`

```sql
CREATE TABLE blacklists (
  id           SERIAL PRIMARY KEY,
  document_id  VARCHAR(255)  NOT NULL,
  email        VARCHAR(254)  NOT NULL,   -- l'adresse bloquée
  reason       TEXT          DEFAULT NULL,
  blocked_by   VARCHAR(255)  DEFAULT NULL,
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT blacklists_document_id_unique UNIQUE (document_id),
  CONSTRAINT blacklists_email_unique       UNIQUE (email)
);
```

### 3.4 Table `renewal_intents`

```sql
CREATE TABLE renewal_intents (
  id            SERIAL PRIMARY KEY,
  document_id   VARCHAR(255)  NOT NULL,
  status        VARCHAR(255)  NOT NULL DEFAULT 'pending',
    -- CHECK status IN ('pending','confirmed','expired')
  plan_id       INTEGER       DEFAULT NULL,
  requested_at  TIMESTAMPTZ   DEFAULT NULL,
  expires_at    TIMESTAMPTZ   DEFAULT NULL,
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT renewal_intents_document_id_unique UNIQUE (document_id)
);

-- Table de liaison → subscriber
CREATE TABLE renewal_intents_subscriber_lnk (
  id                   SERIAL PRIMARY KEY,
  renewal_intent_id    INTEGER NOT NULL,
  subscriber_id        INTEGER NOT NULL,
  renewal_intent_ord   FLOAT   DEFAULT NULL,
  CONSTRAINT renewal_intents_subscriber_lnk_uq UNIQUE (renewal_intent_id, subscriber_id)
);
```

### 3.5 Table `subscription_plans` (strapi-abonnement-numerique)

```sql
CREATE TABLE subscription_plans (
  id               SERIAL PRIMARY KEY,
  document_id      VARCHAR(255)   NOT NULL,
  name             VARCHAR(255)   NOT NULL,
  price            DECIMAL(10,2)  DEFAULT NULL,
  duration_months  INTEGER        DEFAULT NULL,
  features         JSONB          DEFAULT NULL,
  is_active        BOOLEAN        NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

  CONSTRAINT subscription_plans_document_id_unique UNIQUE (document_id)
);
```

---

## 4. TABLES SYSTÈME STRAPI

Ces tables sont créées et gérées automatiquement par Strapi. Ne pas les modifier manuellement.

```sql
-- Présentes dans les deux bases (MySQL strapi-journal-numerique et PostgreSQL strapi-abonnement-numerique)

-- Utilisateurs admin Strapi
-- strapi_users (id, firstname, lastname, username, email, password, reset_password_token,
--               registration_token, is_active, blocked, prefered_language, created_at, ...)

-- Rôles et permissions Strapi
-- strapi_roles, admin_permissions, admin_permissions_role_lnk

-- Fichiers uploadés (médias)
-- strapi_files (id, document_id, name, alternative_text, caption, width, height,
--               formats, hash, ext, mime, size, url, preview_url, provider,
--               provider_metadata, folder_path, created_at, updated_at, ...)
-- strapi_files_related_morphs (file_id, related_id, related_type, field, order)
-- strapi_files_folder_lnk (file_id, folder_id)
-- strapi_upload_folders (id, name, path_id, path)

-- Tokens API
-- strapi_api_tokens (id, name, description, type, access_key, last_used_at,
--                    expires_at, lifespan, created_at, updated_at)
-- strapi_api_token_permissions (id, action, token_id)

-- Transfer tokens (import/export)
-- strapi_transfer_tokens, strapi_transfer_token_permissions

-- Webhooks
-- strapi_webhooks (id, name, url, headers, events, enabled)
```

---

## 5. INDEX ET PERFORMANCES

### 5.1 Index critiques MySQL (strapi-journal-numerique)

```sql
-- Articles : requêtes fréquentes
CREATE INDEX idx_articles_published_at     ON articles (published_at);
CREATE INDEX idx_articles_is_premium       ON articles (is_premium);
CREATE INDEX idx_articles_is_featured      ON articles (is_featured);
CREATE INDEX idx_articles_is_breaking      ON articles (is_breaking);
CREATE INDEX idx_articles_published_date   ON articles (published_date);
CREATE INDEX idx_articles_locale           ON articles (locale);
CREATE INDEX idx_articles_views            ON articles (views DESC);

-- Combiné (requête la plus fréquente : articles publiés par rubrique)
CREATE INDEX idx_articles_published_locale ON articles (published_at, locale);

-- Kiosque : tri par date
CREATE INDEX idx_kiosque_pub_date          ON kiosque_editions (publication_date DESC);
CREATE INDEX idx_kiosque_available         ON kiosque_editions (is_available, publication_date);

-- Gouvernement : mandats actifs
CREATE INDEX idx_gov_mandates_current      ON government_mandates (is_current);
CREATE INDEX idx_gov_mandates_dates        ON government_mandates (start_date, end_date);

-- Jobs / Tenders : deadline
CREATE INDEX idx_jobs_deadline             ON jobs (deadline);
CREATE INDEX idx_tenders_deadline          ON tenders (deadline);
```

### 5.2 Index critiques PostgreSQL (strapi-abonnement-numerique)

```sql
-- Subscribers : recherche par email (login — requête critique)
CREATE UNIQUE INDEX idx_subscribers_email
  ON subscribers (email)
  WHERE deleted_at IS NULL;

-- Subscribers : filtrage actifs
CREATE INDEX idx_subscribers_active_status
  ON subscribers (is_active, account_status)
  WHERE deleted_at IS NULL;

-- Subscribers : abonnements qui expirent (cron quotidien)
CREATE INDEX idx_subscribers_expiry
  ON subscribers (expiry)
  WHERE is_active = TRUE AND deleted_at IS NULL;

-- Subscribers : comptes verrouillés
CREATE INDEX idx_subscribers_locked
  ON subscribers (locked_until)
  WHERE locked_until IS NOT NULL;

-- Password resets : recherche par status + expiry (cron horaire)
CREATE INDEX idx_password_resets_status_expiry
  ON password_resets (status, expires_at)
  WHERE status = 'pending';

-- Blacklist : vérification rapide à chaque login
CREATE UNIQUE INDEX idx_blacklists_email
  ON blacklists (email);

-- Renewal intents : cleanup cron
CREATE INDEX idx_renewal_intents_status_expiry
  ON renewal_intents (status, expires_at)
  WHERE status = 'pending';
```

---

## 6. CONTRAINTES ET RÈGLES D'INTÉGRITÉ

### 6.1 Règles applicatives (vérifiées par le code, pas par la DB)

Ces règles sont garanties par le service Strapi, non par des contraintes SQL (pattern Strapi) :

| Règle | Où vérifiée | Code |
|---|---|---|
| Email format valide | Strapi + Zod | Champ `type: "email"` |
| Password ≥ 8 chars + 1MAJ + 1chiffre | `assertPasswordPolicy()` | `password-reset.ts` |
| Password ≠ 3 derniers | `assertNotRecentlyUsed()` | `password-reset.ts` |
| Token hash stocké (jamais en clair) | `createEmailReset()` | `password-reset.ts` |
| Soft delete (deletedAt) | `auth-check.ts` middleware | Filtre `WHERE deleted_at IS NULL` |
| Account non blacklisté | `auth-check.ts` middleware | Lookup `blacklists` |
| Rate limiting 10 req/15min | `rate-limit.ts` middleware | In-memory Map |
| mustChangePassword flow | Middleware + session JWT | `change-password/route.ts` |

### 6.2 Contraintes SQL explicites (strapi-abonnement-numerique)

```sql
-- À ajouter en évolution (actuellement gérées applicativement)

ALTER TABLE subscribers
  ADD CONSTRAINT chk_preferred_reset_channel
    CHECK (preferred_reset_channel IN ('email','sms','whatsapp')),
  ADD CONSTRAINT chk_failed_login_attempts
    CHECK (failed_login_attempts >= 0);

ALTER TABLE password_resets
  ADD CONSTRAINT chk_method
    CHECK (method IN ('email','code','sms','whatsapp')),
  ADD CONSTRAINT chk_status
    CHECK (status IN ('pending','used','expired'));

ALTER TABLE renewal_intents
  ADD CONSTRAINT chk_renewal_status
    CHECK (status IN ('pending','confirmed','expired'));
```

---

## 7. PATTERNS ORM STRAPI V5

### 7.1 CRUD de base

```typescript
// Strapi v5 — Document Service API (remplace Entity Service de v4)

// CREATE
const newArticle = await strapi.documents("api::article.article").create({
  data: {
    title: "Mon article",
    slug: "mon-article",
    isPremium: false,
  },
  status: "draft", // ou "published"
});
// → retourne { documentId: "uuid-...", title: "Mon article", ... }

// READ (find many)
const { results, pagination } = await strapi.documents("api::article.article").findMany({
  filters: { isPremium: { $eq: true }, publishedAt: { $notNull: true } },
  populate: { author: true, rubric: { fields: ["title", "primaryColor"] } },
  sort: { publishedDate: "desc" },
  pagination: { page: 1, pageSize: 25 },
  locale: "fr",
});

// READ (find one by documentId)
const article = await strapi.documents("api::article.article").findOne({
  documentId: "uuid-string-here",
  populate: ["author", "rubric", "cover"],
});

// UPDATE
await strapi.documents("api::article.article").update({
  documentId: "uuid-string-here",
  data: { views: article.views + 1 },
});

// DELETE (soft delete Strapi)
await strapi.documents("api::article.article").delete({
  documentId: "uuid-string-here",
});

// PUBLISH
await strapi.documents("api::article.article").publish({
  documentId: "uuid-string-here",
});

// UNPUBLISH
await strapi.documents("api::article.article").unpublish({
  documentId: "uuid-string-here",
});
```

### 7.2 Recherche avancée (opérateurs de filtre)

```typescript
// Opérateurs disponibles dans Strapi v5
await strapi.documents("api::article.article").findMany({
  filters: {
    // Comparaison
    views:     { $gt: 1000 },           // > 1000
    readTime:  { $lte: 5 },             // <= 5
    isPremium: { $eq: true },           // = true
    slug:      { $ne: "excluded-slug"}, // != 

    // String
    title:     { $contains: "Cameroun" },    // LIKE %Cameroun%
    title:     { $startsWith: "Cameroun" },  // LIKE Cameroun%
    title:     { $notContains: "test" },

    // Null check
    publishedAt: { $notNull: true },    // NOT NULL (= publié)
    deletedAt:   { $null: true },       // IS NULL

    // Array / IN
    locale:    { $in: ["fr", "en"] },
    
    // Date
    publishedDate: { $gte: "2026-01-01", $lt: "2027-01-01" },

    // Relation filtrée
    rubric:    { slug: { $eq: "politique" } },
    author:    { name: { $contains: "Dupont" } },

    // Logique
    $or:  [{ isPremium: true }, { isFeatured: true }],
    $and: [{ isPremium: true }, { rubric: { slug: "economie" } }],
    $not: { isSponsored: true },
  },
});
```

### 7.3 Populate sélectif (optimisation)

```typescript
// Éviter populate: "*" en production — trop de données

// Populate sélectif recommandé
const article = await strapi.documents("api::article.article").findOne({
  documentId: "uuid",
  populate: {
    author: {
      fields: ["name", "slug", "initials"],     // seulement ces champs
      populate: { avatar: { fields: ["url"] } } // nested populate
    },
    rubric: {
      fields: ["title", "slug", "primaryColor"]
    },
    cover: {
      fields: ["url", "alternativeText", "width", "height"]
    },
    // blocks: true, // dynamiczone — lourd, charger seulement si nécessaire
  },
});
```

---

## 8. REQUÊTES DE RÉFÉRENCE

### 8.1 MySQL (strapi-journal-numerique) — Requêtes analytiques

```sql
-- Nombre d'articles publiés par rubrique
SELECT r.title AS rubrique,
       COUNT(a.id) AS nb_articles,
       SUM(a.views) AS total_vues,
       AVG(a.read_time) AS moy_lecture_min
FROM articles a
  JOIN articles_rubric_lnk rl ON rl.article_id = a.id
  JOIN rubriques r ON r.id = rl.rubric_id
WHERE a.published_at IS NOT NULL
  AND a.locale = 'fr'
GROUP BY r.id, r.title
ORDER BY nb_articles DESC;

-- Top 10 articles les plus vus (30 derniers jours)
SELECT a.title, a.slug, a.views, a.is_premium,
       au.name AS auteur, r.title AS rubrique
FROM articles a
  LEFT JOIN articles_author_lnk al ON al.article_id = a.id
  LEFT JOIN authors au ON au.id = al.author_id
  LEFT JOIN articles_rubric_lnk rl ON rl.article_id = a.id
  LEFT JOIN rubriques r ON r.id = rl.rubric_id
WHERE a.published_at IS NOT NULL
  AND a.published_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
ORDER BY a.views DESC
LIMIT 10;

-- Articles premium non publiés (brouillons)
SELECT title, slug, created_at, updated_at
FROM articles
WHERE published_at IS NULL
  AND is_premium = 1
ORDER BY updated_at DESC;

-- Éditions kiosque disponibles par mois
SELECT YEAR(publication_date) AS annee,
       MONTH(publication_date) AS mois,
       COUNT(*) AS nb_editions
FROM kiosque_editions
WHERE is_available = 1
GROUP BY annee, mois
ORDER BY annee DESC, mois DESC;
```

### 8.2 PostgreSQL (strapi-abonnement-numerique) — Requêtes opérationnelles

```sql
-- Abonnés actifs avec abonnement qui expire dans 30 jours
-- (utilisé par le cron quotidien 08h00)
SELECT id, name, email, expiry, subscription, account_status
FROM subscribers
WHERE is_active = TRUE
  AND deleted_at IS NULL
  AND account_status = 'actif'
  AND expiry::date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
ORDER BY expiry::date ASC;

-- Statistiques des abonnés par formule
SELECT subscription,
       COUNT(*) AS nb_abonnes,
       COUNT(*) FILTER (WHERE account_status = 'actif') AS actifs,
       COUNT(*) FILTER (WHERE account_status = 'expiré') AS expires
FROM subscribers
WHERE deleted_at IS NULL
GROUP BY subscription
ORDER BY nb_abonnes DESC;

-- Réinitialisations de mot de passe en attente (non expirées)
SELECT pr.id, pr.method, pr.status, pr.expires_at,
       s.email, s.name
FROM password_resets pr
  JOIN password_resets_subscriber_lnk lnk ON lnk.password_reset_id = pr.id
  JOIN subscribers s ON s.id = lnk.subscriber_id
WHERE pr.status = 'pending'
  AND pr.expires_at > NOW()
ORDER BY pr.expires_at ASC;

-- Comptes verrouillés
SELECT id, email, name, failed_login_attempts, locked_until
FROM subscribers
WHERE locked_until IS NOT NULL
  AND locked_until > NOW()
  AND deleted_at IS NULL
ORDER BY locked_until ASC;

-- Taux de conversion mustChangePassword
SELECT
  COUNT(*) AS total,
  COUNT(*) FILTER (WHERE must_change_password = TRUE) AS pas_encore_change,
  COUNT(*) FILTER (WHERE must_change_password = FALSE) AS mdp_personnalise,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE must_change_password = FALSE) / COUNT(*),
    1
  ) AS pct_personalise
FROM subscribers
WHERE deleted_at IS NULL AND is_active = TRUE;

-- Cleanup : marquer expired les resets périmés (cron horaire)
UPDATE password_resets
SET status = 'expired', updated_at = NOW()
WHERE status = 'pending'
  AND expires_at < NOW();
```

---

## 9. MIGRATIONS ET ÉVOLUTIONS

### 9.1 Ajouter un champ à un content type existant

```bash
# 1. Modifier le schema.json
nano strapi-journal-numerique/src/api/article/content-types/article/schema.json
# → Ajouter le nouveau champ dans "attributes"

# 2. Strapi v5 migre automatiquement au redémarrage (en développement)
# En production :
docker compose -f /opt/ct/docker-compose.yml restart strapi-journal-numerique

# Strapi v5 détecte le delta schema → ALTER TABLE automatique
# Vérifier dans les logs :
docker logs ct-strapi-journal-numerique-1 2>&1 | grep -i "migration\|alter\|column"
```

### 9.2 Ajouter un index manuellement

```bash
# MySQL (strapi-journal-numerique) — via le container
docker exec ct-mysql-1 mysql \
  -u strapi_ct_user -p${MYSQL_PASSWORD} strapi_ct \
  -e "CREATE INDEX idx_articles_new_field ON articles (new_field);"

# PostgreSQL (strapi-abonnement-numerique)
docker exec ct-postgres-1 psql \
  -U strapi_ab_user -d strapi_abonnement \
  -c "CREATE INDEX CONCURRENTLY idx_subscribers_new_field ON subscribers (new_field);"
  # CONCURRENTLY = sans verrouillage de la table (production safe)
```

### 9.3 Backup avant migration destructive

```bash
# OBLIGATOIRE avant toute migration modifiant des colonnes existantes
/opt/ct/backup/backup_mysql.sh
/opt/ct/backup/backup_postgres.sh

# Vérifier que les backups sont récents
ls -lt /opt/ct/backup/ | head -5
```

### 9.4 Contraintes de migration Strapi v5

| Opération | Strapi v5 | Risque |
|---|---|---|
| Ajouter un champ nullable | Automatique (ALTER TABLE ADD) | Faible |
| Ajouter un champ NOT NULL sans défaut | ⚠️ Erreur si table non vide | Élevé |
| Ajouter un champ NOT NULL avec DEFAULT | Automatique (ALTER TABLE ADD DEFAULT) | Faible |
| Renommer un champ | ⚠️ Strapi supprime l'ancien + crée le nouveau | Perte de données |
| Supprimer un champ | Strapi supprime la colonne | Perte de données |
| Changer le type d'un champ | ⚠️ Strapi recrée la colonne | Perte de données |

> Pour les opérations à risque élevé : effectuer la migration en dehors des heures de pointe,  
> avec backup vérifié et rollback plan prêt.

---

*CT-DOC-DB-001 — Modèle SQL Complet — Mai 2026*  
*Basé sur les schémas Strapi v5 réels des apps strapi-journal-numerique et strapi-abonnement-numerique*  
*Voir aussi : [BASE_DONNEES_LOGIQUE_METIER.md](BASE_DONNEES_LOGIQUE_METIER.md) (ERD) · [SPECIFICATION_API_BACKEND.md](SPECIFICATION_API_BACKEND.md) (payloads API)*
