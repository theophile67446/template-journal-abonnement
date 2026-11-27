# Audit baseline — Articles sponsorisés

> **Référence** : Livrable PROMPT 0.1 — `CT-DOC-SPONSOR-001`  
> **Date** : 2026-06-11  
> **Statut** : ✅ Lecture seule — aucune modification effectuée  
> **Auteur** : Audit automatisé sur état réel du dépôt

---

## 1. Champs sponsoring dans `article/schema.json`

**Fichier** : `ct/strapi-journal-numerique/src/api/article/content-types/article/schema.json`

| Champ | Type Strapi | Valeur par défaut | Ligne | Notes |
|-------|-------------|-------------------|-------|-------|
| `isSponsored` | `boolean` | `false` | L.56 | Flag legacy — pas de relation annonceur |
| `isFeatured` | `boolean` | `false` | L.58 | Pas de timer (`featuredUntil` absent) |
| `isArchived` | `boolean` | `false` | L.59 | Archivage manuel, non lié au cycle sponsoring |
| `views` | `integer` | `0` | L.61 | Compteur global, non historisé par jour |
| `isPremium` | `boolean` | `false` | L.55 | Utilisé — ne pas toucher |
| `isBreaking` | `boolean` | `false` | L.57 | Hors scope sponsoring |

**Champs à ajouter (M1.2 du CDC) — absents du schéma actuel :**

| Champ à créer | Type | CDC §ref |
|---------------|------|----------|
| `sponsoredCampaign` | relation oneToOne → sponsored-campaign | M1.2 |
| `sponsoredBadgeActive` | boolean, default false | M1.2 |
| `featuredUntil` | datetime, nullable | M1.2 |
| `outboundLinks` | json `[{url, label, trackId}]` | M1.2 |

**`draftAndPublish`** : `true` — l'article a un cycle de publication Strapi natif. ✅ Compatible avec modèle 4 (full_unpublish = mettre en draft).

---

## 2. Entité `ad-package` — état réel

**Fichier** : `ct/strapi-journal-numerique/src/api/ad-package/content-types/ad-package/schema.json`  
**Statut** : ✅ **Existe** — entité déjà en base

### Champs actuels

| Champ | Type | Notes |
|-------|------|-------|
| `code` | string, unique, required | Ex: `EVER-3J` — champ clé pour la grille tarifaire |
| `name` | string, required | Nom affiché dans le wizard |
| `placement` | string | Position display (bannière) |
| `placementKey` | string | Clé technique placement display |
| `format` | string | Format bannière |
| `description` | text | — |
| `pricingMonthly` | integer | Tarif mensuel display (FCFA) |
| `pricingWeekly` | integer | Tarif hebdomadaire display |
| `cpm` | integer | Coût pour mille impressions |
| `audience` | string | Cible |
| `isPremium` | boolean, default false | — |
| `order` | integer, default 0 | Ordre d'affichage |
| `isActive` | boolean, default false | — |
| `advertiser` | string | ⚠️ String libre — pas une relation Strapi |
| `headline` | string | Titre annonce display |
| `body` | text | Corps annonce display |
| `ctaLabel`, `ctaUrl` | string | Bouton CTA display |
| `imageUrl` | string | Image display |
| `backgroundColor`, `textColor` | string | Style display |
| `startsAt`, `endsAt` | datetime | Validité du package display |
| `impressions` | integer, default 0 | Compteur vues display |
| `slug` | string | — |
| `display_priority` | integer, default 0 | — |
| `min_duration_days` | integer, default 1 | Durée min contrat |
| `max_duration_days` | integer, default 365 | Durée max contrat |
| `price_per_day` | decimal | **Prix journalier** — champ clé à réutiliser |
| `location_page` | string | Page de placement |
| `reservations` | relation oneToMany → ad-reservation | Lié aux bannières display |

### Analyse d'usage pour le sponsoring

`ad-package` est actuellement orienté **bannières display** (placements, impressions, CTA). Il peut servir de base à la grille tarifaire sponsoring avec des `code` dédiés (ex: `EVER-3J`, `FEAT-14J`) **sans modifier les champs existants** :

- `code` → identifiant du forfait sponsoring ✅
- `name` → libellé dans le wizard ✅
- `price_per_day` → à utiliser pour calculer `priceAmount = price_per_day × boostDays` ✅
- `min_duration_days` / `max_duration_days` → valider `boostDays` ✅
- `isActive` → activer/désactiver un tarif ✅

**Champs manquants pour le sponsoring** (à ajouter sur `ad-package` ou gérer dans `sponsored-campaign`) :

| Champ manquant | Utilité | Recommandation |
|----------------|---------|----------------|
| `sponsorshipModel` | Lier un forfait à un modèle de diffusion | Ajouter `sponsorshipModel` enum sur `ad-package` |
| `defaultBoostDays` | Valeur de boost par défaut | Ajouter `defaultBoostDays` integer sur `ad-package` |
| `flatPrice` | Prix fixe (certains forfaits ne sont pas au jour) | Ajouter `flatPrice` decimal sur `ad-package` |

---

## 3. Entité `advertiser` — état réel

**Fichier** : `ct/strapi-journal-numerique/src/api/advertiser/content-types/advertiser/schema.json`

| Champ | Type | Notes |
|-------|------|-------|
| `company_name` | string, required | Nom de l'annonceur |
| `contact_email` | email, required | Email contact |
| `contact_phone` | string | Téléphone |
| `address` | text | Adresse |
| `payment_method` | enum : `credit_card | bank_transfer | invoice` | Méthode de paiement |
| `is_active` | boolean, default true | Statut actif |
| `notes` | text | Notes internes |
| `banners` | relation oneToMany → ad-banner | Bannières display liées |
| `reservations` | relation oneToMany → ad-reservation | Réservations display |

**`draftAndPublish`** : `false` ✅

**Champs à ajouter (M1.3 du CDC)** :

| Champ | Type | Notes |
|-------|------|-------|
| `sponsoredCampaigns` | relation oneToMany → sponsored-campaign | Inverse de `campaign.advertiser` |

⚠️ **Attention** : `is_active` (snake_case) — convention différente des autres entités qui utilisent `isActive` (camelCase). À harmoniser si possible lors de l'extension, mais pas bloquant.

---

## 4. Usages de `isSponsored` dans le projet

### 4.1 `react-dashboard-journal-numerique` — ArticleForm.tsx

**Fichier** : `ct/react-dashboard-journal-numerique/components/pages/ArticleForm.tsx`

| Ligne | Usage | Type |
|-------|-------|------|
| L.32 | `isSponsored?: boolean` dans interface `Article` | Type |
| L.133 | `const [isSponsored, setIsSponsored] = useState(article?.isSponsored ?? false)` | State |
| L.173 | `isSponsored` inclus dans le payload `handleSave()` | Sauvegarde |
| L.320 | `{ label: "Sponsorisé", value: isSponsored, onChange: setIsSponsored }` dans liste switches | UI |

**Comportement actuel** : switch simple dans la Metabox "Options", sans lien annonceur, sans forfait, sans dates. Validé visuellement identique aux autres switches (isPremium, isBreaking, etc.).

### 4.2 `next-journal-numerique` — Composants et pages

| Fichier | Ligne(s) | Usage |
|---------|----------|-------|
| `next-journal-numerique/src-pages/Home.tsx` | L.58 | Définition locale `function SponsoredBadge()` |
| `next-journal-numerique/src-pages/Home.tsx` | L.232-235 | `{item.isSponsored && <SponsoredBadge />}` — badge dans la grille homepage |
| `next-journal-numerique/src-pages/Article.tsx` | L.68 | Définition locale `function SponsoredBadge()` (dupliquée) |
| `next-journal-numerique/src-pages/Article.tsx` | L.229 | `{article.isSponsored && <SponsoredBadge size="md" />}` — badge page article |
| `next-journal-numerique/lib/article.ts` | L.70 | `isSponsored: !!item.isSponsored` dans le mapper Strapi → TypeScript |
| `next-journal-numerique/lib/mockArticles.ts` | L.9, L.38, L.65, L.90, L.114, L.138, L.162, L.186, L.210, L.234 | Champ dans l'interface + données de mock (1 article sponsorisé sur 9) |
| `next-journal-numerique/src-pages/Advertising.tsx` | L.62, L.68, L.120, L.175, L.836 | Mentions commerciales "Articles Sponsorisés" — UI vitrine régie (hors scope) |

**Observations critiques** :
- `SponsoredBadge` est **dupliqué** dans `Home.tsx` (L.58) et `Article.tsx` (L.68) — à unifier dans `components/SponsoredBadge.tsx` (PROMPT 9.1).
- Le badge est conditionné sur `isSponsored` (legacy) — à migrer vers `sponsoredBadgeActive` (PROMPT 9.1).
- `Advertising.tsx` mentionne un tarif **150 000 FCFA / article** (L.67) — **écart avec la grille CDC §6.6** (75 000 à 180 000 XAF selon modèle). À aligner.

---

## 5. Écarts E1→E9 du CDC §2.2 — statut réel

| # | Écart CDC | Description | Statut réel | Module correcteur |
|---|-----------|-------------|-------------|-------------------|
| **E1** | Pas de relation Article ↔ Annonceur | `article.schema.json` n'a aucune relation vers `advertiser` | ❌ **Confirmé absent** | M1 (PROMPT 1.1, 1.3) |
| **E2** | Pas de modèle de forfait / dates de campagne | `sponsored-campaign` n'existe pas | ❌ **Confirmé absent** | M2 (PROMPT 1.1, 2.1) |
| **E3** | Pas de job automatique fin de campagne | Aucun cron sponsoring dans `strapi-journal-numerique/src/index.ts` | ❌ **Confirmé absent** | M3 (PROMPT 3.1, 3.2) |
| **E4** | Pas de tracking événementiel | Aucun `sponsored-analytics-event` | ❌ **Confirmé absent** | M4 (PROMPT 4.1, 4.2) |
| **E5** | Pas d'agrégats + cache stats | Aucun `sponsored-analytics-daily` | ❌ **Confirmé absent** | M5 (PROMPT 5.1, 5.2) |
| **E6** | Pas de Dashboard dédié | Aucune page `/admin/articles-sponsorises` | ❌ **Confirmé absent** | M6 (PROMPT 6.1→6.6) |
| **E7** | Pas d'exports CSV/PDF | Aucune route export sponsoring | ❌ **Confirmé absent** | M8 (PROMPT 8.1→8.3) |
| **E8** | Featured sans expiration | `article.featuredUntil` absent du schéma | ❌ **Confirmé absent** | M3 + M9 (PROMPT 1.3, 3.1) |
| **E9** | Stats perdues si article dépublié | `views` sur l'article, aucun système d'historisation | ❌ **Confirmé absent** | M4 (PROMPT 1.2, 4.1) |

**Bilan : 9/9 écarts confirmés.** Aucun module sponsoring n'existe encore dans le projet.

---

## 6. Découvertes hors CDC — points d'attention pour l'implémentation

| # | Découverte | Impact | Recommandation |
|---|-----------|--------|----------------|
| D1 | `SponsoredBadge` dupliqué dans `Home.tsx` et `Article.tsx` | PROMPT 9.1 doit remplacer les 2 | Créer `components/SponsoredBadge.tsx` et supprimer les définitions locales |
| D2 | `ad-package` existe avec `price_per_day` | Grille tarifaire peut s'appuyer sur l'existant | Ajouter `sponsorshipModel` + `defaultBoostDays` + `flatPrice` sur `ad-package` (PROMPT 1.1) |
| D3 | `advertiser.is_active` en snake_case vs reste du projet en camelCase | Mineure — cohérence | Documenter, ne pas modifier le champ existant |
| D4 | `Advertising.tsx` affiche un tarif 150 000 FCFA/article en dur | Écart avec grille CDC §6.6 | Aligner lors de PROMPT 9.x ou laisser comme vitrine marketing (hors scope) |
| D5 | `ad-package.advertiser` est un `string` libre (pas une relation) | Lien annonceur↔forfait non structuré actuellement | Ignorer pour le sponsoring — `sponsored-campaign` portera la vraie relation |
| D6 | `article` a `draftAndPublish: true` | Compatible modèle 4 (full_unpublish = `publishedAt=null`) | ✅ Pas de migration Strapi pour ce cas |
| D7 | `mockArticles.ts` a un article `isSponsored: true` (L.210, "Orange Money") | Les mocks devront être mis à jour lors de PROMPT 9.1 | Ajouter `sponsoredBadgeActive: false` dans le mock après migration |

---

## 7. Résumé — Pré-requis avant PROMPT 1.1

| Condition | Statut |
|-----------|--------|
| `api::advertiser.advertiser` existe et est utilisable | ✅ |
| `api::ad-package.ad-package` existe avec `price_per_day` | ✅ |
| `article.isSponsored` existe (champ legacy à conserver) | ✅ |
| Aucune entité `sponsored-*` n'existe (table rase) | ✅ |
| `draftAndPublish: true` sur `article` (compatible modèle 4) | ✅ |
| `SponsoredBadge` local dans 2 fichiers front (migration PROMPT 9.1) | ⚠️ À migrer |
| `ad-package` manque `sponsorshipModel` + `defaultBoostDays` + `flatPrice` | ⚠️ À étendre |

---

*Fin du rapport — `sponsored-audit-baseline.md` — PROMPT 0.1 validé*
