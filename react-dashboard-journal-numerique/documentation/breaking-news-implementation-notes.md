# Breaking News — Notes d'implémentation (PROMPT 0.1)

> **Référence CDC** : `CT-DOC-BREAKING-001`  
> **Prompts d'exécution** : `prompts-breaking-news-refactor.md`  
> **Date** : 2026-06-11  
> **Statut** : Préparation — aucun code modifié à ce stade

---

## 1. Périmètre MVP v1 vs v2

### MVP v1 (livraison prioritaire — ~4 semaines)

Objectif : module opérationnel pour la rédaction, avec **ticker défilant garanti** et cycle de vie complet côté web.

| Bloc | Prompts | Livrables |
|------|---------|-----------|
| Audit & specs | 1.1 → 1.3 | `breaking-news-field-mapping.md`, `breaking-news-form-spec.md` |
| Hotfix legacy | 2.1 → 2.3 | Lien `url→link`, priorité `level`, dismiss ticker |
| Strapi v2 | 3.1 → 3.4 | Schéma enrichi, migration, audit-log, display-rules |
| Lifecycle | 4.1 → 4.2 | Cron expiration, API `/breaking-news/active` |
| Admin hub | 5.1 → 5.4 | Menu « Actualité chaude », CRUD complet, historique |
| **Ticker front** | **6.1 → 6.3** | **Hook v2 + refactor `BreakingNews.tsx` — GATE bloquant** |
| Canaux web additionnels | 7.1 → 7.3 | Bandeau, Hero critique, Popup |
| API admin | 8.1 | Routes `/api/admin/breaking-news/*` |
| Nettoyage | 11.1 → 11.2 | Doc API, build propre |
| Recette & deploy | 12.1 → 12.3 | Test report, plan-test CT, VPS |

**Inclus v1 :**
- Ticker défilant (`animate-ticker`) — canal principal, jamais supprimé
- Fusion `useBreakingNews()` + `useBreakingArticles()` (articles `isBreaking`)
- Priorités (critique / élevée / normale), planification, expiration auto
- Menu admin « Actualité chaude » + formulaire complet + création rapide conservée
- Bandeau fixe, Hero breaking, Popup (en **complément** du ticker)
- Historique & audit log
- Feature flags (`BREAKING_NEWS_V2_ENABLED`, etc.)

**Exclu v1 (reporté v2) :**
- Web Push navigateur (Phase 10.1)
- FCM mobile Firebase (Phase 10.2)
- SSE temps réel (Phase 9.1) — polling 60 s acceptable en v1
- App mobile native (contrat API documenté seulement)
- Portail annonceur / rôles externes

### v2 (optionnel — après validation v1 en prod)

| Bloc | Prompts | Condition d'activation |
|------|---------|------------------------|
| Temps réel SSE | 9.1 | `BREAKING_WEBSOCKET_ENABLED=true` |
| Web Push | 10.1 | `BREAKING_PUSH_ENABLED=true` |
| FCM mobile | 10.2 | Firebase configuré + app mobile prête |

**Gate v1 → v2 :** les 10 tests ticker (Annexe B des prompts) doivent être **100 % OK en prod** avant d'activer push ou SSE.

---

## 2. Contrainte absolue — Ticker défilant

**Le bandeau rouge défilant sous le header (`BreakingNews.tsx`, classe `animate-ticker`) reste le canal principal du Breaking News et ne doit jamais disparaître ni être remplacé par un autre composant.**

Règles non négociables :
- Point d'intégration : `<BreakingNews />` dans `Header.tsx` (après top bar)
- Animation CSS `animate-ticker` conservée (texte horizontal, items dupliqués)
- Fusion des sources : entités `breaking-news` Strapi **+** articles `isBreaking=true`
- Bandeau / Hero / Popup s'ajoutent **en plus**, jamais à la place du ticker
- Toute PR touchant `next-journal-numerique` doit repasser la checklist non-régression (10 points, Annexe B prompts)

---

## 3. Fichiers existants à modifier

### strapi-journal-numerique (Strapi CMS)

| Chemin | Rôle actuel | Action prévue |
|--------|-------------|---------------|
| `src/api/breaking-news/content-types/breaking-news/schema.json` | Schéma minimal (`text`, `link`, `level`, `isActive`, `order`) | Enrichir v2 + sync legacy |
| `src/api/breaking-news/services/breaking-news.ts` | Service core Strapi default | Validations + sync champs |
| `src/api/breaking-news/controllers/breaking-news.ts` | CRUD standard | Routes custom `/active`, alias legacy |
| `src/api/breaking-news/routes/breaking-news.ts` | Routes default | Routes lifecycle + active |
| `src/index.ts` | Bootstrap Strapi | Enregistrer cron lifecycle |
| `scripts/migrate-breaking-news-v2.js` | — | **Créer** (migration données) |
| `src/api/breaking-news-audit-log/` | — | **Créer** (historique) |
| `src/api/breaking-news/services/display-rules.ts` | — | **Créer** (matrice priorité × canaux) |
| `src/api/breaking-news/services/lifecycle-runner.ts` | — | **Créer** (expiration auto) |

### react-dashboard-journal-numerique (Admin)

| Chemin | Rôle actuel | Action prévue |
|--------|-------------|---------------|
| `app/admin/breaking-news/page.tsx` | Liste SSR | Redirect → hub ou wrapper |
| `app/admin/breaking-news/BreakingNewsClient.tsx` | Liste + création rapide | Refonte v2 ou déplacer |
| `app/admin/breaking-news/BreakingNewsForm.tsx` | Form 3 champs (**bug `url`**) | Refonte v2 |
| `app/admin/breaking-news/nouveau/page.tsx` | Page création | Redirect hub |
| `app/admin/breaking-news/[documentId]/modifier/page.tsx` | Page édition | Redirect hub |
| `components/AdminSidebar.tsx` | Entrée « Breaking News » | Section « Actualité chaude » |
| `app/admin/layout.tsx` | Badge breaking actifs | Mettre à jour path compteur |
| `lib/strapi.ts` | UID `breakingNews` | Inchangé ou enrichi populate |
| `app/admin/actualite-chaude/` | — | **Créer** (hub complet) |
| `components/breaking/` | — | **Créer** (form, table, pickers) |
| `app/api/admin/breaking-news/` | — | **Créer** (routes proxy + audit) |

### next-journal-numerique (Site public)

| Chemin | Rôle actuel | Action prévue |
|--------|-------------|---------------|
| `components/BreakingNews.tsx` | **Ticker défilant** — cœur du module | Refactor v2, **conserver UI/animation** |
| `components/Header.tsx` | Monte `<BreakingNews />` | Ajouter bandeau/popup si v1 |
| `lib/hooks.ts` | `useBreakingNews()`, `useBreakingArticles()` | Tri priorité + API v2 |
| `lib/strapi.ts` | `getBreakingNews()` (optionnel) | Aligner si utilisé SSR |
| `lib/breaking-news.ts` | — | **Créer** (fetch normalisé + CTA URL) |
| `components/BreakingBanner.tsx` | — | **Créer** v1 |
| `components/BreakingHero.tsx` | — | **Créer** v1 |
| `components/BreakingPopup.tsx` | — | **Créer** v1 |
| `src-pages/Home.tsx` | Hero éditorial `isFeatured` | Intégrer hero breaking |
| `src-pages/Article.tsx` | Badge `isBreaking` | **Ne pas modifier** (distinct) |

### Fichiers à ne pas supprimer

| Fichier | Raison |
|---------|--------|
| `BreakingNews.tsx` | Ticker — évolution uniquement |
| `useBreakingArticles()` | Fusion legacy articles dans ticker |
| `Header.tsx` → `<BreakingNews />` | Point d'ancrage visuel |

### Documentation (livrables prompts)

| Fichier | Phase | Statut |
|---------|-------|--------|
| `breaking-news-implementation-notes.md` | 0.1 | ✅ Ce document |
| `breaking-news-field-mapping.md` | 1.1–1.2 | À créer |
| `breaking-news-form-spec.md` | 1.3 | À créer |
| `breaking-news-test-report.md` | 6.3, 12.1 | À remplir |

---

## 4. Bugs legacy prioritaires (Phase 2)

| ID | Problème | Prompt |
|----|----------|--------|
| BUG-BN-01 | Admin envoie `url`, Strapi attend `link` | 2.1 |
| BUG-BN-02 | `level` non exposé en admin | 2.2 |
| BUG-BN-03 | Pas de dates début/fin | 3.1 + 4.1 |
| BUG-BN-04 | Tri front ignore priorité | 2.2 |
| BUG-BN-05 | Fermeture ticker non persistante | 2.3 |

---

## 5. Feature flags

| Variable | Défaut | Projet |
|----------|--------|--------|
| `BREAKING_NEWS_V2_ENABLED` | `false` | strapi-journal-numerique, react-dashboard-journal-numerique, next-journal-numerique |
| `BREAKING_LEGACY_ARTICLE_MERGE` | `true` | next-journal-numerique |
| `BREAKING_PUSH_ENABLED` | `false` | strapi-journal-numerique (v2) |
| `BREAKING_WEBSOCKET_ENABLED` | `false` | strapi-journal-numerique (v2) |
| `BREAKING_LIFECYCLE_CRON_ENABLED` | `false` | strapi-journal-numerique |

Activation prod recommandée : hotfix Phase 2 sans flag → puis `BREAKING_NEWS_V2_ENABLED=true` après PROMPT 12.1.

---

## 6. Ordre d'exécution des prompts (Annexe A)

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
Phase 9 : 9.1                       (SSE — optionnel v2)
Phase 10: 10.1 → 10.2               (push — optionnel v2)
Phase 11: 11.1 → 11.2               (nettoyage)
Phase 12: 12.1 → 12.2 → 12.3        (E2E + deploy)
```

**Chemin critique :** Phase 2 (hotfix) → Phase 6 (ticker v2) **avant** Phase 7 (bandeau/hero).  
**Ne jamais sauter PROMPT 6.3** avant d'ajouter d'autres canaux.

---

## 7. Validation PROMPT 0.1

- [x] MVP v1 clairement délimité (§1)
- [x] Tous les fichiers baseline listés (§3)
- [x] Contrainte ticker documentée en gras (§2)
- [x] Ordre d'exécution copié (§6)

**Prochain prompt recommandé :** `0.2` (feature flags `.env.example`) ou `2.1` (hotfix lien — impact immédiat ticker).

---

## 8. Migration données v2 (PROMPT 3.2)

Script : `strapi-journal-numerique/scripts/migrate-breaking-news-v2.js`

```bash
cd ct/strapi-journal-numerique
npm run migrate:breaking-news-v2:dry   # aperçu sans écriture
npm run migrate:breaking-news-v2         # migration idempotente
```

Copie `text→title`, `link→externalUrl`, `level→priority`, `isActive→status`, défaut `displayModes=["ticker"]`, `startAt=now` si actif sans date. **Ne supprime aucune donnée** ; champs legacy `text`/`link` conservés pour le ticker.

**Lifecycle cron (PROMPT 4.1)** : `BREAKING_LIFECYCLE_CRON_ENABLED=true` → tick 5 min ; manuel : `POST /api/breaking-news/run-lifecycle` (token admin ou header `x-breaking-lifecycle-token`).

---

*Fin du livrable PROMPT 0.1 — CT-DOC-BREAKING-001*
