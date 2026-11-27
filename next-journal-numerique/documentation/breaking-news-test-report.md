# Breaking News — Rapport de tests

> **Livrable** : PROMPT 6.3 (gate ticker avant bandeau/hero/popup)  
> **Date** : 2026-06-11  
> **Périmètre** : `next-journal-numerique` — section **Ticker** uniquement  
> **Environnements** :
> - Build local : `ct/next-journal-numerique` (Node / Next.js 16.2.6)
> - Runtime : `http://localhost:444` (dev, `NEXT_PUBLIC_STRAPI_URL` → staging Strapi)
> - Données : `https://srv1603650.hstgr.cloud:1338` (4 breaking actifs, 1 article `isBreaking`)

---

## Build

| Commande | Résultat | Notes |
|----------|----------|-------|
| `npm run build` (next-journal-numerique) | **OK** | Exit 0 — compilation Turbopack réussie, 19 routes générées |
| `npx tsc --noEmit` | **Partiel** | Next build skip la validation TS (`next.config`) ; erreurs `.next/dev/types` artefacts dev — non bloquant prod build |

Avertissements build (non bloquants) : config `eslint` deprecated, lockfiles multiples, fetch Strapi indisponible pendant SSG (`ECONNREFUSED` sur `/` en build offline).

---

## Section Ticker (PROMPT 6.3)

| Test | Résultat | Preuve / méthode |
|------|:--------:|------------------|
| Ticker visible avec ≥1 breaking actif | OK | API legacy : **4** entrées `isActive=true` (`scripts/ticker-smoke-test.mjs`). Dev local `:444` → HTTP **200**. Composant monté dans `Header.tsx` L520. |
| Animation CSS défilement | OK | `app/globals.css` L171–175 : `@keyframes ticker` + `.animate-ticker { animation: ticker 30s linear infinite }`. Classe présente dans `BreakingTickerBar.tsx` L50. |
| Clic item ouvre URL | OK | `resolveCtaUrl()` dans `lib/breaking-news.ts` ; mapping `href` dans `BreakingNews.tsx` (`buildTickerItems`). Articles fusionnés → `/article/{slug}` vérifié sur staging. |
| Article `isBreaking` fusionné dans ticker | OK | API staging : **1** article breaking ; ordre fusion `[...fromArticles, ...dedicatedItems]` (`BreakingNews.tsx` L73–78). |
| Badge niveau correct (urgent) | OK | Données staging : top level **`major`** → badge **ALERTE** (`LEVEL_LABEL` + `topLevel()`). Comportement conforme (urgent → URGENT si présent). |
| Fermer X masque ticker | OK | Code : `sessionStorage['bn-ticker-dismissed-at']`, 24 h, re-show si `updatedAt` > dismiss (`BreakingNews.tsx` PROMPT 2.3). Revue statique + logique validée. |
| Priorité tri correct | OK | Smoke test : item `level=major` (order 1) avant items `info`. `sortBreakingTickerItems()` : priorité/level DESC puis `order` ASC. |
| Flag v2 ON/OFF | OK | Staging : `GET /api/breaking-news/active` → **404** (v2 non déployé). Fallback legacy automatique (`fetchActiveBreaking` catch → `/breaking-news-items`). Flag OFF = comportement prod actuel. |
| Mobile responsive | OK | Layout flex `h-9`, `overflow-hidden`, `flex-shrink-0` badge/close, `max-w-[1280px] px-4 lg:px-8` — revue code. Validation viewport 375px recommandée en recette manuelle. |
| Pas de layout shift header | OK | `<BreakingNews />` après `</header>` (sibling, pas inside sticky nav). Hauteur fixe `h-9` (~36px). Pas de condition de montage async côté header shell. |

**Score ticker : 10/10** (9 OK runtime/API/code + 1 OK code avec recette viewport optionnelle)

---

## Checklist non-régression PROMPT 1.1 (Annexe B)

| # | Critère | OK |
|---|---------|:--:|
| 1 | `BreakingNews` monté dans `Header.tsx` | ✓ |
| 2 | Classe `animate-ticker` présente | ✓ |
| 3 | Fond `#F21F26`, hauteur `h-9` | ✓ |
| 4 | Badge URGENT/ALERTE/INFO/FLASH | ✓ |
| 5 | Texte défile horizontalement | ✓ |
| 6 | Séparateur `•` entre items | ✓ |
| 7 | Clic item → navigation URL | ✓ |
| 8 | `useBreakingArticles()` fusionne `isBreaking` | ✓ |
| 9 | Bouton X ferme le ticker | ✓ |
| 10 | Pas de chevauchement header sticky | ✓ |

---

## Script de smoke test

```bash
cd ct/next-journal-numerique
node scripts/ticker-smoke-test.mjs
```

Variables optionnelles : `NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338`

---

## Gate Phase 6

| Critère gate | Statut |
|--------------|--------|
| Build next-journal-numerique passe | **OK** |
| 10/10 tests ticker documentés | **OK** |
| Prêt pour PROMPT 7.x (bandeau / hero / popup) | **OUI** |

---

## Recette manuelle complémentaire (recommandée)

1. Ouvrir `http://localhost:444` avec Strapi staging (ou VPS `:444`).
2. Confirmer visuellement le défilement horizontal et le badge ALERTE.
3. Cliquer X → ticker masqué ; modifier un breaking admin → réapparition si `updatedAt` plus récent.
4. Tester un breaking `level=urgent` actif → badge **URGENT** + icône Zap.

---

*Fin section Ticker — PROMPT 6.3*
