# Breaking News — Mapping champs & flux (CT-DOC-BREAKING-001)

> **Document** : cartographie technique Phase 1 → intégration API publique  
> **Référence prompts** : `prompts-breaking-news-refactor.md` (1.1 → 11.1)  
> **Dernière mise à jour** : PROMPT 11.1 — 2026-05-27

---

## Flux ticker actuel

### 1. Diagramme texte — Header → BreakingNews → hooks → API Strapi

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  next-journal-numerique/components/Header.tsx                                             │
│  HeaderInner() retourne un fragment <>                                      │
│    ├─ <header> … 3 niveaux (top bar, logo+pub, nav sticky z-50) … </header> │
│    └─ <BreakingNews />          ← ligne 520, APRÈS </header>, pas sticky    │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│  next-journal-numerique/components/BreakingNews.tsx (client component)                    │
│    useState(visible) — fermeture locale (BUG-BN-05, pas de cookie)           │
│    useBreakingNews()     → liveItems (entités breaking-news Strapi)         │
│    useBreakingArticles() → articleItems (articles isBreaking=true)          │
│    dedicatedItems = liveItems.map({ text, url: link || "/article" })      │
│    newsItems = [...fromArticles, ...dedicatedItems]                         │
│    badge = topLevel(liveItems) — niveau max parmi entités dédiées seulement│
│    render ticker si visible && newsItems.length > 0                         │
└─────────────────────────────────────────────────────────────────────────────┘
           │                                    │
           ▼                                    ▼
┌──────────────────────────────┐   ┌──────────────────────────────────────────┐
│ useBreakingNews()            │   │ useBreakingArticles()                    │
│ hooks.ts L440–451            │   │ hooks.ts L454–463                        │
│ useResource → api()          │   │ useResource → api()                      │
└──────────────────────────────┘   └──────────────────────────────────────────┘
           │                                    │
           ▼                                    ▼
┌──────────────────────────────┐   ┌──────────────────────────────────────────┐
│ GET {STRAPI_URL}/api/        │   │ GET {STRAPI_URL}/api/                    │
│   breaking-news-items        │   │   articles                               │
│   ?filters[isActive][$eq]=   │   │   ?filters[isBreaking][$eq]=true         │
│     true                     │   │   &filters[isArchived][$ne]=true         │
│   &sort=order:asc            │   │   &fields[0]=title&fields[1]=slug        │
│   &pagination[limit]=20      │   │   &sort=publishedDate:desc               │
│                              │   │   &pagination[limit]=10                  │
└──────────────────────────────┘   └──────────────────────────────────────────┘
           │                                    │
           └────────────────┬───────────────────┘
                            ▼
              strapi-journal-numerique (Strapi) — content-type `breaking-news`
              collectionName: `breaking_news_items`
              route publique: `/api/breaking-news-items`

Notes :
- `STRAPI_URL` = `process.env.NEXT_PUBLIC_STRAPI_URL` (défaut `http://localhost:1337`) — `hooks.ts` L31–32, L50–55.
- `getBreakingNews()` existe dans `lib/strapi.ts` L276–284 (fetch SSR via `fetchAPI`, tags `breaking-news`) mais **n'est consommé par aucun composant** ; le ticker passe exclusivement par les hooks client.
- Proxy admin : `react-dashboard-journal-numerique` → `/api/strapi/collection-types/api::breaking-news.breaking-news` (formulaire `BreakingNewsForm.tsx` L28–31).

---

### 2. Structure DOM / CSS du ticker

**Emplacement** — `Header.tsx` L519–521 : le ticker est un **frère** du `<header>`, immédiatement sous les 3 niveaux du header. Il n'est **pas** à l'intérieur de la barre nav sticky (`sticky top-0 z-50`, L210) : il défile avec la page.

**Arbre DOM simplifié** (`BreakingNews.tsx` L51–88) :

```
div.bg-[#F21F26].text-white.relative.overflow-hidden
└─ div.max-w-[1280px].mx-auto.px-4.lg:px-8
   └─ div.flex.items-center.h-9.gap-3          ← hauteur 36px (Tailwind h-9)
      ├─ div [badge niveau]                    ← border-r border-white/30
      │  ├─ icône Lucide (Zap / AlertTriangle / Info / Radio)
      │  └─ span.text-[11px].font-black.uppercase  ← URGENT | ALERTE | INFO | FLASH
      ├─ div.flex-1.overflow-hidden.relative
      │  └─ div.animate-ticker.whitespace-nowrap.flex.gap-12
      │     └─ a × N (items dupliqués ×2 pour boucle infinie)
      │        ├─ texte item (text-[13px] font-medium)
      │        └─ span.mx-6.opacity-40  →  « • »
      └─ button [X]                            ← setVisible(false)
```

**Styles clés**

| Élément | Fichier | Valeur |
|---------|---------|--------|
| Fond rouge CT | `BreakingNews.tsx` L52 | `bg-[#F21F26]` |
| Hauteur bandeau | `BreakingNews.tsx` L54 | `h-9` (~36px) |
| Animation défilement | `BreakingNews.tsx` L65 | classe `animate-ticker` |
| Keyframes | `app/globals.css` L171–174 | `translateX(100%)` → `translateX(-100%)` |
| Durée / easing | `app/globals.css` L175 | `30s linear infinite` |
| Largeur conteneur | `BreakingNews.tsx` L53 | `max-w-[1280px]` (aligné header) |

**Badge niveau** — calculé par `topLevel()` (`BreakingNews.tsx` L31–36, L47) sur **`liveItems` uniquement** (entités breaking-news, pas les articles `isBreaking`).

| Enum Strapi `level` | Priorité (`LEVEL_PRIORITY`) | Label affiché | Icône |
|---------------------|----------------------------|---------------|-------|
| `urgent` | 4 | URGENT | Zap (fill white) |
| `major` | 3 | ALERTE | AlertTriangle |
| `info` | 2 (défaut si vide) | INFO | Info |
| `minor` | 1 | FLASH | Radio |

Défaut schéma Strapi : `level` = `"info"` (`schema.json`).

---

### 3. Règle de fusion `dedicatedItems + fromArticles`

Code source — `BreakingNews.tsx` L43–45 :

```typescript
const dedicatedItems = (liveItems || []).map(n => ({ text: n.text, url: n.link || "/article" }));
const fromArticles = (articleItems || []);
const newsItems = [...fromArticles, ...dedicatedItems];
```

| Source | Hook | Forme normalisée ticker | Ordre dans le ticker |
|--------|------|-------------------------|----------------------|
| Articles éditoriaux `isBreaking=true` | `useBreakingArticles()` | `{ text: title, url: "/article/{slug}" }` | **En premier** |
| Entités `breaking-news` actives | `useBreakingNews()` | `{ text, url: link \|\| "/article" }` | **Après** les articles |

**Duplication pour animation** — L66 : `[...newsItems, ...newsItems]` duplique la liste pour la boucle CSS `animate-ticker`.

**Conditions d'affichage** — L49 : `null` si `visible === false` (state React) **ou** `newsItems.length === 0`.

**Tri** :
- Entités dédiées : tri Strapi `order:asc` (`hooks.ts` L443).
- Articles : tri `publishedDate:desc`, max 10 (`hooks.ts` L457–458).
- **Pas de tri cross-source par priorité** : l'ordre est articles puis breaking dédiés, sans re-classement par `level`.

---

### 4. Mapping champs — API consommée vs admin envoyée

#### 4.1 Schéma Strapi (`strapi-journal-numerique/.../breaking-news/schema.json`)

| Champ Strapi | Type | Requis | Défaut | Consommé front ticker |
|--------------|------|--------|--------|----------------------|
| `text` | string | oui | — | oui → `BreakingNewsItem.text` → affichage |
| `link` | string | non | — | oui → mappé `url` dans ticker (`link \|\| "/article"`) |
| `level` | enum `minor\|info\|major\|urgent` | non | `info` | oui → badge (entités dédiées seulement) |
| `isActive` | boolean | non | `true` | filtre API (`isActive=true`) |
| `order` | integer | non | `0` | tri API |
| `publishedDate` | datetime | non | — | **non** consommé par le ticker actuel |

#### 4.2 Hook `useBreakingNews()` — champs lus (`hooks.ts` L445–450)

```typescript
{ id, text, link, level: b.level || "info" }
```

Champs **ignorés** côté front : `documentId`, `isActive` (filtré en query), `order`, `publishedDate`, `createdAt`, `updatedAt`.

#### 4.3 Hook `useBreakingArticles()` — champs lus (`hooks.ts` L459–462)

| Champ article Strapi | Mapping ticker |
|----------------------|----------------|
| `title` | `text` |
| `slug` | `url` = `` `/article/${slug}` `` |

Filtres : `isBreaking=true`, `isArchived≠true`.

#### 4.4 Admin `react-dashboard-journal-numerique` — champs **envoyés** vs schéma

| UI admin | Payload JSON (POST/PUT) | Champ Strapi attendu | Statut |
|----------|-------------------------|----------------------|--------|
| Texte (`text`) | `text` | `text` | OK |
| URL (`url` state) | **`url`** | **`link`** | **BUG-BN-01** — lien non persisté |
| Toggle actif | `isActive` | `isActive` | OK |
| — | *(absent)* | `level` | **BUG-BN-02** — toujours défaut `info` |
| — | *(absent)* | `order` | défaut `0` |
| — | *(absent)* | `publishedDate` | non géré admin |

Fichiers admin concernés :
- `BreakingNewsForm.tsx` L31 : `JSON.stringify({ text, url: url || undefined, isActive })`
- `BreakingNewsClient.tsx` L25 : création rapide idem `{ text, url, isActive: true }`
- Interface TypeScript admin : `url?: string` (L9, L11) — pas `link`

#### 4.5 Synthèse flux champ `link`

```
Admin saisit "url"  →  POST { url: "https://…" }  →  Strapi ignore (attend "link")
                                                      →  link reste null/undefined
Front lit link      →  n.link || "/article"         →  ticker pointe vers "/article"
```

Correction prévue : **PROMPT 2.1** (`url` → `link` dans admin + interfaces).

---

### 5. Checklist de non-régression ticker (≥ 10 points)

À exécuter **après chaque modification touchant `next-journal-numerique`** (cf. Annexe B prompts).

| # | Critère | Référence code | Comment vérifier |
|---|---------|----------------|------------------|
| 1 | `<BreakingNews />` monté dans le header | `Header.tsx` L11, L520 | Inspecter DOM : ticker juste sous `<header>` |
| 2 | Classe `animate-ticker` présente | `BreakingNews.tsx` L65 ; `globals.css` L175 | DevTools → élément scrolling a `animate-ticker` |
| 3 | Fond rouge `#F21F26`, hauteur ~36px | `BreakingNews.tsx` L52, L54 | Mesurer `h-9`, couleur computed `#F21F26` |
| 4 | Badge niveau visible (URGENT/ALERTE/INFO/FLASH) | L17–22, L56–60 | Créer breaking `level=urgent` actif → badge URGENT + Zap |
| 5 | Texte défile horizontalement | `globals.css` L171–175 | Animation 30s, translateX visible |
| 6 | Séparateur `•` entre items | `BreakingNews.tsx` L73 | Plusieurs items → points gris entre liens |
| 7 | Clic item → navigation URL correcte | L67–71 | Article : `/article/{slug}` ; dédié : `link` ou fallback `/article` |
| 8 | `useBreakingArticles()` fusionne articles `isBreaking` | `hooks.ts` L454–463 ; fusion L45 | Article `isBreaking=true` apparaît dans ticker |
| 9 | Bouton X ferme le ticker (session courante) | L80–85, L49 | Clic X → bandeau disparaît ; refresh → réapparaît (comportement actuel) |
| 10 | Pas de chevauchement avec nav sticky | `Header.tsx` L210 vs L520 | Scroll : nav reste sticky, ticker au-dessus du contenu page sans overlap z-index |
| 11 | Entités inactives exclues | `hooks.ts` L443 | `isActive=false` → absent du ticker |
| 12 | Ordre fusion : articles puis breaking dédiés | `BreakingNews.tsx` L45 | Comparer ordre visuel avec données Strapi |

---

### Validation PROMPT 1.1

- [x] Flux API → ticker documenté (§1)
- [x] Classe `animate-ticker` localisée (`globals.css` L171–175, `BreakingNews.tsx` L65)
- [x] Checklist non-régression ticker incluse (§5, 12 items)

**Sections à compléter** : ~~PROMPT 1.2~~ (schéma Strapi + admin), ~~PROMPT 1.3~~ (spec formulaire cible → `breaking-news-form-spec.md`).

---

*Fin section « Flux ticker actuel » — PROMPT 1.1*

---

## Audit schéma

> **PROMPT 1.2** — audit lecture seule. Schéma actuel vs CDC §7, bugs BUG-BN-01→05, stratégie migration sans downtime ticker.

### 1. État actuel — content-type `breaking-news`

**Fichier** : `strapi-journal-numerique/src/api/breaking-news/content-types/breaking-news/schema.json`

| Métadonnée | Valeur |
|------------|--------|
| `singularName` | `breaking-news` |
| `pluralName` | `breaking-news-items` |
| `collectionName` | `breaking_news_items` |
| Route REST publique | `GET/POST /api/breaking-news-items` |
| `draftAndPublish` | `false` |
| Controller | `factories.createCoreController` — **aucun alias custom** (`controllers/breaking-news.ts`) |
| Service | `factories.createCoreService` — **aucune sync legacy** (`services/breaking-news.ts`) |

**Inventaire complet des champs actuels (6 attributs)**

| # | Champ actuel | Type Strapi | Requis | Défaut | Rôle actuel |
|---|--------------|-------------|--------|--------|-------------|
| 1 | `text` | string | oui | — | Texte affiché dans le ticker |
| 2 | `link` | string | non | — | URL CTA (jamais reçu depuis admin — BUG-BN-01) |
| 3 | `level` | enum `minor\|info\|major\|urgent` | non | `info` | Badge ticker (non éditable admin — BUG-BN-02) |
| 4 | `isActive` | boolean | non | `true` | Filtre front `isActive=true` |
| 5 | `order` | integer | non | `0` | Tri ticker `order:asc` (priorité ignorée — BUG-BN-04) |
| 6 | `publishedDate` | datetime | non | — | Non consommé front/admin actuel |

**Content-types liés existants** : aucun (`breaking-news-audit-log` **absent**).

---

### 2. Tableau champ actuel → champ cible → action migration

Source cible : CDC §7.1, §7.2, §8.1. Stratégie Phase 3 (PROMPT 3.1) : **migration additive** — champs legacy conservés et synchronisés, pas supprimés en v1.

#### 2.1 Champs existants — renommage / remapping

| Champ actuel | Champ cible (v2) | Action migration | Phase | Notes |
|--------------|------------------|------------------|-------|-------|
| `text` | `title` | Copie `text → title` ; **garder `text` synced** | 3.2 script + 3.1 hooks | Ticker legacy lit encore `text` |
| `link` | `externalUrl` | Copie `link → externalUrl` ; **garder `link` synced** | 3.2 + 3.1 | Corriger admin avant/après (2.1) |
| `level` | `priority` | Remap enum (§8.1) ; **garder `level` synced** | 3.2 + 3.1 | `urgent→critical`, `major→elevated`, `info/minor→normal` |
| `isActive` | `status` | `true→active`, `false→disabled` ; **garder `isActive` synced** | 3.2 + 4.1 lifecycle | Filtre legacy `isActive=true` inchangé |
| `order` | `sortOrder` | Copie `order → sortOrder` ; **garder `order` synced** | 3.2 + 3.1 | Tri legacy `order:asc` préservé |
| `publishedDate` | `startAt` | Copie si présent, sinon `createdAt` | 3.2 | Remplace planification manuelle (BUG-BN-03) |

#### 2.2 Champs cibles — création (absents aujourd'hui)

| Champ cible | Type | Défaut cible | Action | Module CDC |
|-------------|------|--------------|--------|------------|
| `subtitle` | string (max 300) | — | **Ajouter** | M1, M6 |
| `summary` | string (max 250) | — | **Ajouter** (requis si push) | M1, M11–M12 |
| `image` | media (images) | — | **Ajouter** | M1, M7–M9 |
| `article` | relation M:1 → `article` | — | **Ajouter** | M1, M6 |
| `displayModes` | json | `["ticker"]` | **Ajouter** | M2, M7–M11 |
| `status` | enum 6 valeurs | `draft` | **Ajouter** + lifecycle | M3, M4 |
| `expiresAt` | datetime | — | **Ajouter** + cron | M3 (BUG-BN-03) |
| `popupDurationSec` | enum `5\|10\|15\|permanent` | `10` | **Ajouter** | M10 |
| `pushSentAt` | datetime | — | **Ajouter** | M12 (v2) |
| `webPushSentAt` | datetime | — | **Ajouter** | M11 (v2) |
| `createdByAdmin` | string | — | **Ajouter** | M4 |
| `activatedAt` | datetime | — | **Ajouter** | M3 |
| `expiredAt` | datetime | — | **Ajouter** | M3 |
| `archivedAt` | datetime | — | **Ajouter** | M4, M6 |

#### 2.3 Synthèse couverture

| Domaine | Champs actuels | Champs cible §7.1 | Écart |
|---------|----------------|-------------------|-------|
| Identité contenu | 1 (`text`) | 4 (`title`, `subtitle`, `summary`, `image`) | +3 |
| CTA | 1 (`link`) | 3 (`article`, `externalUrl`, résolu `ctaUrl` API) | +2 |
| Priorité | 1 (`level`, 4 valeurs) | 1 (`priority`, 3 valeurs) | remap |
| Lifecycle | 2 (`isActive`, `publishedDate`) | 7 (`status`, `startAt`, `expiresAt`, timestamps…) | +5 |
| Affichage | — | 1 (`displayModes`) | +1 |
| Push | — | 2 timestamps | v2 |
| Tri | 1 (`order`) | 1 (`sortOrder`) | rename + sync |
| **Total attributs** | **6** | **~20** (+ legacy synced) | **~14 nouveaux** |

---

### 3. Confirmation BUG-BN-01 — `url` vs `link`

**Symptôme** : l'admin envoie `url` ; Strapi persiste uniquement les attributs déclarés dans `schema.json` (`link`). Le lien saisi n'est jamais enregistré → ticker fallback `/article`.

#### 3.1 Schéma Strapi — attend `link`

```json
"link": { "type": "string" }
```

(`schema.json` — pas de champ `url`)

#### 3.2 Admin formulaire — envoie `url`

`BreakingNewsForm.tsx` L9, L17, L31 :

```typescript
interface BN { documentId: string; text?: string; url?: string; isActive?: boolean }
// ...
const [url, setUrl] = useState(item?.url ?? "");
// ...
body: JSON.stringify({ text, url: url || undefined, isActive })
```

`BreakingNewsClient.tsx` L11, L17, L25, L84 :

```typescript
interface BN { documentId: string; text?: string; url?: string; ... }
// ...
body: JSON.stringify({ text, url: url || undefined, isActive: true }),
// ...
{item.url ? <a href={item.url} ...> : ""}   // lit url, Strapi renvoie link
```

#### 3.3 Front ticker — lit `link`

`hooks.ts` L445–448 :

```typescript
return (r.data || []).map((b: any) => ({
  id: b.id,
  text: b.text,
  link: b.link,
```

`BreakingNews.tsx` L43 :

```typescript
const dedicatedItems = (liveItems || []).map(n => ({ text: n.text, url: n.link || "/article" }));
```

#### 3.3 Chaîne de rupture

```
Saisie admin "https://example.com"
  → POST { url: "https://example.com" }     // BreakingNewsForm L31
  → Strapi ignore url (champ inconnu)
  → link = null en base
  → GET breaking-news-items → link: null
  → ticker href="/article"                  // BreakingNews L43
```

**Correction Phase 2 (PROMPT 2.1)** : renommer state/payload `url` → `link` dans admin ; lire `item.link` en édition/liste.

#### 3.4 Autres bugs liés (CDC §2.2)

| ID | Constat audit | Fichiers | Phase correctrice |
|----|---------------|----------|-------------------|
| **BUG-BN-02** | Aucun champ `level` dans admin | `BreakingNewsForm.tsx`, `BreakingNewsClient.tsx` | 2.2 |
| **BUG-BN-03** | Pas de `startAt`/`expiresAt` | schéma + admin | 3.1, 4.1 |
| **BUG-BN-04** | Tri `order:asc` seul, pas `level` | `hooks.ts` L443 | 2.2 |
| **BUG-BN-05** | `visible` state local, pas cookie | `BreakingNews.tsx` L39, L81 | 2.3 |

---

### 4. Stratégie compatibilité ascendante (sans downtime ticker)

Objectif : pendant et après migration v2, **`useBreakingNews()` et le ticker legacy continuent de fonctionner sans changement obligatoire** tant que `BREAKING_NEWS_V2_ENABLED=false` ou que le hook n'est pas migré (Phase 6).

#### 4.1 Principes

1. **Route inchangée** — `GET /api/breaking-news-items` reste l'endpoint ticker legacy (CDC §10.3).
2. **Champs legacy présents dans chaque réponse** — `text`, `link`, `level`, `isActive`, `order` toujours peuplés.
3. **Migration additive** — nouveaux champs v2 ajoutés ; pas de suppression des legacy en v1 (PROMPT 3.1).
4. **Feature flag** — `BREAKING_NEWS_V2_ENABLED=false` par défaut ; bascule progressive front/admin.
5. **Zero downtime** — déployer strapi-journal-numerique (schéma + sync) **avant** front v2 ; ticker lit legacy fields immédiatement.

#### 4.2 Sync bidirectionnelle (service Strapi — PROMPT 3.1)

Hooks `beforeCreate` / `beforeUpdate` dans `services/breaking-news.ts` :

| Écriture v2 (admin hub) | → Sync legacy (lecture ticker) |
|-------------------------|--------------------------------|
| `title` | → `text` |
| `externalUrl` | → `link` |
| `priority` | → `level` (inverse §8.1) |
| `status === 'active'` | → `isActive = true` |
| `status ∈ {draft, scheduled, expired, archived, disabled}` | → `isActive = false` |
| `sortOrder` | → `order` |
| `startAt` | → `publishedDate` (optionnel) |

| Écriture legacy (hotfix admin / Strapi natif) | → Sync v2 |
|---------------------------------------------|-----------|
| `text` | → `title` |
| `link` | → `externalUrl` |
| `level` | → `priority` |
| `isActive` | → `status` (`active` / `disabled`) |

#### 4.3 Couche alias API (controller — PROMPT 4.2)

Étendre `controllers/breaking-news.ts` avec sanitization custom :

```typescript
// Pseudo-code — à implémenter Phase 4
function toLegacyShape(entity) {
  return {
    ...entity,
    text: entity.text ?? entity.title,
    link: entity.link ?? entity.externalUrl ?? null,
    level: entity.level ?? priorityToLegacyLevel(entity.priority),
    isActive: entity.isActive ?? (entity.status === 'active'),
    order: entity.order ?? entity.sortOrder ?? 0,
  };
}
```

**Entrée admin (transition)** — accepter **temporairement** `url` comme alias de `link` / `externalUrl` dans le controller ou middleware proxy `react-dashboard-journal-numerique` :

```typescript
if (body.url && !body.link) body.link = body.url;
if (body.url && !body.externalUrl) body.externalUrl = body.url;
```

#### 4.4 Nouvelle route active (Phase 4) — coexistence

| Endpoint | Consommateur | Format |
|----------|--------------|--------|
| `GET /api/breaking-news-items` | Ticker legacy, hook actuel | Champs legacy + v2 (surpopulation OK) |
| `GET /api/breaking-news/active?channel=ticker` | Hook v2 (Phase 6) | Payload §7.3 (`title`, `ctaUrl`, `priority`…) **+ champs legacy** |

En cas d'échec API v2 → fallback automatique vers `/breaking-news-items` (PROMPT 6.1).

#### 4.5 Plan déploiement sans coupure ticker

```
Phase 2 (hotfix)     → admin envoie link ; ticker fonctionne immédiatement
Phase 3 (schéma)     → champs v2 ajoutés ; sync remplit legacy à chaque write
Phase 3.2 (script)   → données existantes migrées ; legacy fields re-synced
Phase 4 (lifecycle)  → expiration auto ; isActive=false → disparaît du ticker legacy
Phase 6 (front v2)   → hook enrichi ; ticker UI inchangé (animate-ticker)
```

**Test gate** : après chaque phase back, `GET /breaking-news-items?filters[isActive][$eq]=true` doit retourner des objets avec `text` et `link` non vides pour les entrées avec URL.

---

### 5. Nouveaux content-types à créer

#### 5.1 `breaking-news-audit-log` (CDC §7.2 — PROMPT 3.3)

**Chemin prévu** : `strapi-journal-numerique/src/api/breaking-news-audit-log/`

| Champ | Type | Rôle |
|-------|------|------|
| `breakingNews` | relation manyToOne → `breaking-news` | Entité concernée |
| `action` | enum | `created`, `updated`, `activated`, `deactivated`, `expired`, `archived`, `duplicated`, `push_sent`, `deleted_soft` |
| `actorEmail` | string | Email admin auteur |
| `previousSnapshot` | json | État avant |
| `newSnapshot` | json | État après |
| `occurredAt` | datetime | Horodatage événement |

**Exposition API** : admin uniquement (via `react-dashboard-journal-numerique` `/api/admin/breaking-news/*` ou populate contrôlé). Pas consommé par le ticker.

#### 5.2 Content-types existants — inchangés

| Content-type | Action |
|--------------|--------|
| `breaking-news` | Enrichir sur place (même UID `api::breaking-news.breaking-news`) |
| `article` | Aucune modification ; flag `isBreaking` conservé pour fusion ticker legacy |

#### 5.3 Services / fichiers back à créer (Phase 3–4)

| Fichier | Rôle |
|---------|------|
| `breaking-news/services/breaking-news.ts` | Validations + sync legacy ↔ v2 |
| `breaking-news/services/display-rules.ts` | Matrice priorité × canaux (§8.2) |
| `breaking-news/services/lifecycle-runner.ts` | Cron expiration `active → expired` |
| `scripts/migrate-breaking-news-v2.js` | Migration données idempotente |
| `breaking-news-audit-log/*` | CRUD audit (append-only côté métier) |

---

### Validation PROMPT 1.2

- [x] Tous les champs actuels listés (§1 — 6 attributs)
- [x] Mapping legacy → cible complet (§2.1 + §2.2 + remap §8.1)
- [x] Stratégie alias API documentée (§4 — sync service + controller + route coexistence)
- [x] Bug `url` vs `link` confirmé avec extraits (§3)
- [x] `breaking-news-audit-log` spécifié (§5.1)

**Prochain prompt** : **1.3** (spec formulaire admin cible) ou **2.1** (hotfix lien).

---

*Fin section « Audit schéma » — PROMPT 1.2*

---

## API publique (compat layer v2 + legacy)

> **PROMPT 11.1** — contrat consommation pour **next-journal-numerique**, **app mobile** et intégrateurs tiers.  
> **Références** : CDC §10.1, §11, §7.3, §8.1 ; implémentation `strapi-journal-numerique/src/api/breaking-news/`.

### 1. Vue d'ensemble des endpoints

| Priorité | Méthode | Route | Auth | Description |
|----------|---------|-------|------|-------------|
| **Recommandé (v2)** | GET | `/api/breaking-news/active` | Aucune | Alertes **actives** filtrées par canal, tri priorité + date |
| Legacy (deprecated) | GET | `/api/breaking-news-items` | Aucune | REST Strapi natif — champs legacy, pas de filtre canal |
| Temps réel (M14) | GET | `/api/breaking-news/stream` | Aucune | SSE — événements `BREAKING_*` (flag `BREAKING_WEBSOCKET_ENABLED=true`) |
| Lifecycle (ops) | POST | `/api/breaking-news/run-lifecycle` | Token optionnel | Tick manuel scheduled→active, active→expired |

**Base URL** : `{STRAPI_URL}` — en local `http://localhost:1337` (ou `1338` selon déploiement `strapi-journal-numerique`).  
**Cache** : la route `/active` renvoie `Cache-Control: public, max-age=60`.

> **Note CDC vs implémentation** : le cahier des charges §10.1 mentionne aussi `GET /api/breaking-news/active/by-channel/:channel`.  
> La route **déployée** utilise un **query param** : `?channel=ticker`. Les clients doivent cibler cette forme.

**Feature flags strapi-journal-numerique** (`.env`) :

| Variable | Effet sur l'API publique |
|----------|--------------------------|
| `BREAKING_NEWS_V2_ENABLED` | Schéma v2 + sync legacy ; requis pour données enrichies |
| `BREAKING_WEBSOCKET_ENABLED` | Active `GET /api/breaking-news/stream` (sinon `404`) |
| `BREAKING_LIFECYCLE_CRON_ENABLED` | Expiration auto → événements SSE `BREAKING_EXPIRED` |

---

### 2. Exemples curl

Remplacer `{STRAPI}` par l'URL Strapi (ex. `http://localhost:1337`).

#### 2.1 API v2 — ticker (recommandé)

```bash
curl -sS "{STRAPI}/api/breaking-news/active?channel=ticker&limit=5" \
  -H "Accept: application/json"
```

**Query params**

| Param | Valeurs | Défaut | Description |
|-------|---------|--------|-------------|
| `channel` | `ticker` \| `banner` \| `hero` \| `popup` | `ticker` | Filtre `displayModes` (défaut `["ticker"]` si absent en base) |
| `limit` | 1–100 | `20` | Nombre max d'alertes retournées |

**Réponse 200 (exemple)**

```json
{
  "data": [
    {
      "id": "abc123def456",
      "documentId": "abc123def456",
      "text": "Le Président s'adresse à la nation ce soir à 20h",
      "link": "https://www.cameroon-tribune.cm/live",
      "level": "urgent",
      "title": "Le Président s'adresse à la nation ce soir à 20h",
      "subtitle": "Allocution spéciale en direct",
      "summary": "Le chef de l'État s'exprime à 20h.",
      "externalUrl": "https://www.cameroon-tribune.cm/live",
      "articleId": null,
      "articleSlug": null,
      "ctaUrl": "https://www.cameroon-tribune.cm/live",
      "priority": "critical",
      "displayModes": ["ticker", "banner", "mobile_push"],
      "status": "active",
      "startAt": "2026-06-11T18:00:00.000Z",
      "expiresAt": "2026-06-11T22:00:00.000Z",
      "popupDurationSec": "10",
      "sortOrder": 0,
      "updatedAt": "2026-06-11T17:55:00.000Z"
    }
  ],
  "meta": {
    "channel": "ticker",
    "count": 1
  }
}
```

**Règles de filtrage** (service `active-query.ts`) :

- `status === 'active'` **ou** (`status` absent et `isActive === true`) ;
- fenêtre temporelle : `startAt ≤ now < expiresAt` (si renseignés) ;
- `displayModes` contient le canal demandé ;
- tri : priorité décroissante (`critical` > `elevated` > `normal`), puis `startAt` décroissant.

#### 2.2 API v2 — autres canaux (mobile bandeau / hero / popup)

```bash
# Bandeau sous header (1 alerte max côté client via pickTopBreakingAlert)
curl -sS "{STRAPI}/api/breaking-news/active?channel=banner&limit=5"

# Hero page d'accueil (priorité critical uniquement côté front)
curl -sS "{STRAPI}/api/breaking-news/active?channel=hero&limit=3"

# Popup modale
curl -sS "{STRAPI}/api/breaking-news/active?channel=popup&limit=5"
```

#### 2.3 API legacy — ticker (deprecated)

```bash
curl -sS "{STRAPI}/api/breaking-news-items?filters[isActive][\$eq]=true&sort=order:asc&pagination[limit]=20" \
  -H "Accept: application/json"
```

**Format Strapi v5** — tableau `data[]` avec champs à plat (`text`, `link`, `level`, `isActive`, `order`, …).  
Pas de filtre `displayModes`, pas de `ctaUrl` résolu, pas de tri par priorité v2.

**Migration client** : remplacer par `/api/breaking-news/active?channel=ticker`. Conserver la lecture des champs legacy (`text`, `link`, `level`) présents dans la réponse v2 pour compatibilité.

#### 2.4 SSE temps réel

```bash
# Nécessite BREAKING_WEBSOCKET_ENABLED=true sur strapi-journal-numerique
curl -sSN "{STRAPI}/api/breaking-news/stream" \
  -H "Accept: text/event-stream"
```

**Flux attendu** (extrait) :

```
: ping

event: connected
data: {"ok":true}

: ping

event: BREAKING_UPDATED
data: {"type":"BREAKING_UPDATED","payload":{"documentId":"abc123","status":"active","updatedAt":"2026-06-11T18:01:00.000Z","priority":"critical","level":"urgent"},"at":"2026-06-11T18:01:00.000Z"}

event: BREAKING_EXPIRED
data: {"type":"BREAKING_EXPIRED","payload":{"documentId":"xyz789","status":"expired",...},"at":"2026-06-11T22:00:05.000Z"}
```

**Événements** : `BREAKING_CREATED`, `BREAKING_UPDATED`, `BREAKING_EXPIRED`.  
Heartbeat comment `: ping` toutes les ~25 s.

**App mobile / navigateur** : reconnect avec backoff exponentiel ; en cas d'échec SSE, polling `GET /active` toutes les **60 s** (comportement `next-journal-numerique`).

#### 2.5 Script de smoke test rapide

```bash
STRAPI="${STRAPI:-http://localhost:1337}"

echo "=== v2 active ticker ==="
curl -sS -w "\nHTTP %{http_code}\n" "$STRAPI/api/breaking-news/active?channel=ticker&limit=3"

echo "=== legacy items ==="
curl -sS -w "\nHTTP %{http_code}\n" \
  "$STRAPI/api/breaking-news-items?filters[isActive][\$eq]=true&pagination[limit]=3"

echo "=== SSE (5 s) ==="
timeout 5 curl -sSN "$STRAPI/api/breaking-news/stream" || true
```

Codes attendus : `200` pour `/active` et legacy ; `200` ou `404` pour `/stream` selon flag.

---

### 3. Tableau champs legacy vs v2 (réponse publique)

Chaque entrée de `GET /api/breaking-news/active` expose **les deux familles** de champs (compat layer `mapActiveBreakingPublic`).

| Champ legacy | Champ v2 | Type | Présent legacy REST | Présent `/active` | Usage client |
|--------------|----------|------|---------------------|-------------------|--------------|
| `text` | `title` | string | ✅ | ✅ (synced) | Texte ticker / bandeau ; **`title` = source de vérité v2** |
| `link` | `externalUrl` | string \| null | ✅ | ✅ | URL externe brute |
| — | `ctaUrl` | string \| null | ❌ | ✅ | **Lien à ouvrir** : `/article/{slug}` > `externalUrl` > `link` |
| — | `articleId` | string \| null | ❌ | ✅ | ID document article lié |
| — | `articleSlug` | string \| null | ❌ | ✅ | Slug article pour deep link |
| `level` | `priority` | enum | ✅ `minor\|info\|major\|urgent` | ✅ `critical\|elevated\|normal` | Badge / tri ; voir remap §8.1 |
| `isActive` | `status` | bool / enum | ✅ bool | ✅ enum 6 valeurs | Filtrage : seules `active` (+ legacy `isActive=true`) dans `/active` |
| `order` | `sortOrder` | integer | ✅ | ✅ | Tri secondaire après priorité |
| `publishedDate` | `startAt` | datetime | ✅ | ✅ | Début de diffusion |
| — | `expiresAt` | datetime | ❌* | ✅ | Fin auto (lifecycle cron) |
| — | `subtitle` | string | ❌ | ✅ | Sous-titre bandeau / hero |
| — | `summary` | string | ❌ | ✅ | **Notifications push** (FCM / Web Push) |
| — | `displayModes` | string[] | ❌ | ✅ | Canaux : `ticker`, `banner`, `hero`, `popup`, `web_push`, `mobile_push` |
| — | `popupDurationSec` | enum | ❌ | ✅ | Durée popup web : `5`, `10`, `15`, `permanent` |
| — | `updatedAt` | datetime | optionnel | ✅ | Détection contenu plus récent (dismiss ticker) |

\* `expiresAt` peut exister en base v2 même si absent de l'ancien schéma à 6 champs.

#### 3.1 Remap priorité legacy ↔ v2 (CDC §8.1)

| Legacy `level` | v2 `priority` | Label UI admin |
|----------------|---------------|----------------|
| `urgent` | `critical` | Critique |
| `major` | `elevated` | Élevée |
| `info` | `normal` | Normale |
| `minor` | `normal` | Normale (flash interne) |

Les deux champs sont **toujours renseignés** dans `/active` pour clients legacy et v2.

#### 3.2 Résolution CTA (ordre de priorité)

```
1. article.slug présent     → ctaUrl = "/article/{slug}"
2. sinon externalUrl        → ctaUrl = externalUrl
3. sinon link (legacy)      → ctaUrl = link
4. sinon                    → ctaUrl = null  (pas de lien cliquable)
```

Implémentation : `strapi-journal-numerique/.../services/active-query.ts` → `resolveCtaUrl()`.

#### 3.3 Champs admin / internes — **non exposés** API publique

`createdByAdmin`, `activatedAt`, `expiredAt`, `archivedAt`, `pushSentAt`, `webPushSentAt`, `image` (URL média non incluse dans le mapper actuel — à populate si besoin mobile).

---

### 4. Contrat application mobile (CDC §11)

> Pas d'app native dans le monorepo CT. Ce contrat s'adresse à l'équipe mobile externe.

#### 4.1 Endpoints à consommer

| Besoin | Endpoint / canal | Notes |
|--------|------------------|-------|
| Liste active (bandeau + liste) | `GET /api/breaking-news/active?channel=banner&limit=10` | Utiliser aussi `channel=ticker` si bandeau défilant |
| Détail / refresh ciblé | `GET /api/breaking-news/active?channel={canal}&limit=20` | Pas de route `GET /:id` publique dédiée en v1 — filtrer côté client par `documentId` |
| Temps réel | `GET /api/breaking-news/stream` (SSE) | Flag `BREAKING_WEBSOCKET_ENABLED=true` ; fallback polling 60 s |
| Push FCM | Topic `breaking-news-all` ou tokens enregistrés | Phase M12 — `displayModes` doit inclure `mobile_push` ; payload FCM utilise `summary` + `ctaUrl` |

#### 4.2 Événements synchronisation (§11.3)

| Event SSE | Action app mobile |
|-----------|-------------------|
| `BREAKING_CREATED` | Afficher bandeau ; notification locale si app au premier plan |
| `BREAKING_UPDATED` | Rafraîchir bandeau et cache local (`GET /active`) |
| `BREAKING_EXPIRED` | Retirer l'alerte du bandeau et de la liste active |

**Payload SSE** (JSON dans `data:`) :

```json
{
  "type": "BREAKING_UPDATED",
  "payload": {
    "documentId": "abc123def456",
    "status": "active",
    "updatedAt": "2026-06-11T18:01:00.000Z",
    "priority": "critical",
    "level": "urgent"
  },
  "at": "2026-06-11T18:01:00.000Z"
}
```

Après réception d'un event, l'app **doit** re-fetch `/active` pour obtenir le payload complet (titre, summary, ctaUrl, image si ajoutée ultérieurement).

#### 4.3 Modèle client recommandé (TypeScript)

```typescript
interface BreakingAlertPublic {
  id: string;
  documentId: string | null;
  title: string;
  subtitle: string | null;
  summary: string | null;
  ctaUrl: string | null;
  priority: "critical" | "elevated" | "normal";
  level: "urgent" | "major" | "info" | "minor"; // legacy compat
  displayModes: string[];
  status: string;
  startAt: string | null;
  expiresAt: string | null;
  updatedAt: string | null;
  // legacy aliases — préférer title / ctaUrl pour nouveau code
  text: string;
  link: string | null;
}
```

#### 4.4 UI mobile recommandée (§11.4)

- Bandeau rouge persistant sous la status bar (équivalent web `BreakingBanner`).
- Tap → ouvrir `ctaUrl` (WebView in-app ou deep link `/article/{slug}`).
- Centre notifications : historique 7 jours — **hors scope API publique v1** (route admin ou authentifiée future).
- Priorité `critical` : bandeau + option push ; `elevated` : bandeau sans hero ; `normal` : ticker uniquement (matrice §8.2).

#### 4.5 Stratégie de migration client legacy → v2

```
1. Remplacer GET /breaking-news-items par GET /breaking-news/active?channel=ticker
2. Lire ctaUrl au lieu de link pour la navigation
3. Utiliser priority pour le style (remplace level progressivement)
4. S'abonner SSE / polling 60 s pour refresh
5. Conserver lecture text/link/level tant que l'app n'est pas migrée — champs toujours présents
```

**Fallback** (identique `next-journal-numerique/lib/breaking-news.ts`) : si `/active` retourne `404` ou `5xx`, retomber sur `/breaking-news-items` avec filtre `isActive=true`.

---

### 5. Consommation next-journal-numerique (référence interne)

| Composant | Hook | Endpoint effectif |
|-----------|------|-------------------|
| Ticker `BreakingTickerBar` | `useBreakingNews()` | v2 `/active?channel=ticker` ou legacy items |
| Bandeau `BreakingBanner` | `useBreakingBanner()` | `/active?channel=banner` |
| Hero `BreakingHero` | `useBreakingHero()` | `/active?channel=hero` (filtre critical) |
| Popup `BreakingPopup` | `useBreakingPopup()` | `/active?channel=popup` |
| SSE refresh ticker | `useBreakingNewsStream()` | Proxy same-origin `next-journal-numerique` → `/api/breaking-news/stream` |

Flags client : `NEXT_PUBLIC_BREAKING_NEWS_V2_ENABLED`, `NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED`.

---

### Validation PROMPT 11.1

- [x] Section API publique ajoutée avec exemples curl `/api/breaking-news/active?channel=ticker`
- [x] Tableau champs legacy vs v2 (réponse `/active`)
- [x] Contrat mobile repris (CDC §11.2–§11.4) + événements SSE §11.3
- [ ] Exemples curl exécutés contre Strapi local (nécessite `strapi-journal-numerique` démarré + données seed)

**Test manuel** : lancer le script §2.5 avec `STRAPI=http://localhost:1337` après `npm run develop` dans `strapi-journal-numerique`.

---

*Fin section « API publique » — PROMPT 11.1*
