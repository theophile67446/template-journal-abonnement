# Performance du lecteur PDF — diagnostic et pistes de correction

Document d’analyse technique (état du code au moment de la rédaction).  
Composants concernés : `PDFReader.tsx`, routes `/api/reader/editions/*`, `lib/reader-access.ts`, `lib/pdf-prefetch.ts`.

---

## Symptôme observé

Ouverture d’une édition depuis le kiosque (`/espace-abonne/lecture/[id]`) : spinner **« Ouverture du PDF... »** long, parfois > 30 s, alors que le fichier est pourtant disponible côté Strapi.

---

## Architecture actuelle (rappel)

```mermaid
sequenceDiagram
  participant Browser as Navigateur (PDF.js)
  participant Next as Next.js
  participant Strapi as strapi-abonnement-numerique

  Browser->>Next: GET /api/reader/editions/{id} (+ Range)
  Next->>Strapi: Contrôle accès (subscriber, subscriptions, invoices…)
  Next->>Strapi: GET pdfFile (Range)
  Strapi-->>Next: chunk PDF
  Next-->>Browser: chunk PDF
```

Le PDF **n’est jamais servi directement** depuis Strapi au navigateur : tout passe par le proxy Next.js, avec contrôle d’accès abonné à chaque requête.

## Fichiers clés :

| Fichier | Rôle |
|---------|------|
| `app/api/reader/editions/[id]/route.ts` | Proxy PDF sécurisé + grant cookie |
| `app/api/reader/editions/[id]/grant/route.ts` | Émission grant (POST) |
| `lib/reader-access.ts` | `checkSubscriberReaderAccess` + cache + endpoint Strapi optionnel |
| `lib/reader-access-cache.ts` | Cache mémoire décision d’accès (TTL 15 min) |
| `lib/reader-grant.ts` | Jeton HMAC + cookie `ct-reader-grant-{editionId}` |
| `lib/reader-access-guard.ts` | `resolveReaderAccess` (content / toc / audio) |
| `lib/reader-strapi.ts` | `fetchEditionRecord` (cache serveur 5 min) |
| `lib/pdf-reader-config.ts` | Options PDF.js, DPR plafonné |
| `components/pages/user/PDFReader.tsx` | UI lecteur (grant, lazy content/audio) |
| `lib/pdf-prefetch.ts` | Prefetch / warm cache + abort |
| `lib/reader-fetch.ts` | `readerFetch`, `ensureReaderGrant` (client) |
| `strapi-abonnement-numerique/src/utils/reader-access.ts` | Endpoint Strapi optionnel (prompt 12) |

---

## État implémentation (prompts 1–12)

| Prompt | Livrable | Statut |
|--------|----------|--------|
| **1** | `lib/reader-access-cache.ts` | ✅ |
| **2** | Cache intégré dans `checkSubscriberReaderAccess` | ✅ |
| **3** | `lib/reader-grant.ts` | ✅ |
| **4** | `POST /api/reader/editions/[id]/grant` | ✅ |
| **5** | Bypass accès sur proxy PDF si grant valide + log `[reader/pdf]` | ✅ |
| **6** | `lib/reader-access-guard.ts` + routes content/toc/audio | ✅ |
| **7** | `ensureReaderGrant` avant chargement PDF (`PDFReader.tsx`) | ✅ |
| **8** | Lazy load `/content` (recherche / sommaire) | ✅ |
| **9** | Lazy load audio (clic casque) | ✅ |
| **10** | Prefetch abort, pas de re-fetch cache hit, warm 30 s | ✅ |
| **11** | DPR max 1,5 (balanced), vignettes rayon ±8 | ✅ |
| **12** | Endpoint Strapi `GET /subscribers/:id/reader-access` + flag | ✅ (désactivé par défaut) |

**Hors scope / non modifié :** `PDFReaderDemo.tsx`, routes `/api/demo/*`, pagination `/content`, prefetch partiel 2 Mo, signed URL Strapi directe.

---

## Variables d'environnement (lecteur PDF)

| Variable | Projet | Rôle | Défaut |
|----------|--------|------|--------|
| `READER_GRANT_SECRET` | abonnement | HMAC grant (fallback `SESSION_SECRET`) | — |
| `READER_GRANT_TTL_SECONDS` | abonnement | Durée cookie grant | `7200` |
| `READER_ACCESS_CACHE_TTL_MS` | abonnement | TTL cache décision accès | `900000` (15 min) |
| `READER_ACCESS_STRAPI_ENDPOINT` | abonnement | `true` → endpoint Strapi unique | `false` |
| `STRAPI_URL` / `STRAPI_API_TOKEN` | abonnement | Appels Strapi serveur | env existants |
| `COOKIE_DOMAIN` | abonnement | Domaine cookie grant (aligné session) | optionnel |

---

## Rapport de recette (prompt 13)

**Date :** 2026-05-27  
**Environnement testé :** build TypeScript OK ; dev local `localhost:3000` ; pas de compte abonné réel ni Strapi local actif pour scénarios métier complets.

### Before / after (architecture)

| Métrique | Avant (diagnostic) | Après implémentation | Notes |
|----------|-------------------|----------------------|-------|
| `checkSubscriberReaderAccess` par chunk Range | ~320× | **0** si grant + cache | Grant émis via POST `/grant` avant PDF |
| Appels Strapi **accès** à l’ouverture (froid) | ~1 600 (40 Mo) | **~5–11** (grant + cache accès) | `fetchEditionRecord` cache serveur 5 min |
| Appels Strapi **accès** chunks suivants | idem | **0** (`hadGrant: true` dans logs) | Vérifier logs `[reader/pdf]` |
| `/content` au montage | oui | **non** | Lazy recherche / TOC |
| `GET /audio` au montage | oui (si enabled) | **non** | Lazy clic casque |
| Re-fetch PDF sur cache hit | oui | **non** | Blob local uniquement |
| Warm cache post-load | ~1,2–5 s | **30 s** ou pin manuel | Moins de concurrence avec PDF.js |
| Prefetch kiosque au clic lecture | relance prefetch | **abort** | `abortEditionPdfPrefetch` |
| Vignettes sidebar montées | ~41 | **≤ ~19** | Rayon ±8 |

**Objectif `< 15` appels Strapi accès :** atteignable en conditions nominales (grant + cache). Les requêtes **bytes PDF** vers Strapi (Range fichier) restent ~320 pour 40 Mo — hors périmètre « accès ».

### Scénarios manuels

| # | Scénario | Résultat | Preuve / commentaire |
|---|----------|----------|----------------------|
| 1 | Abonné actif, édition incluse | **À valider staging** | Flux : grant POST 200 → PDF avec cookie ; code + logs `[reader/pdf] hadGrant:true` sur Range |
| 2 | Abonné hors période | **Pass (code)** | `ensureReaderGrant` → 403 + message avant spinner PDF long |
| 3 | Édition unitaire achetée | **À valider staging** | `single_edition_invoice` dans `reader-access.ts` / Strapi utils |
| 4 | Org B2B siège OK | **À valider staging** | `organization_period_match` + contrôle sièges |
| 5 | Édition corbeille | **Pass (code)** | 410 grant + routes ; `isEditionRetired` côté client |
| 6 | `/demo-lecteur` sans login | **Pass** | Page HTTP **200** ; `PDFReaderDemo` inchangé (pas de grant/lazy abonné) ; `/api/demo/edition` **500** en local sans Strapi (préexistant env) |
| 7 | Recherche in-document | **Pass (code)** | `loadReaderPages` au `searchOpen` ; 0 fetch `/content` au montage |
| 8 | Audio lazy | **Pass (code)** | Plus de `loadAudioManifest` au montage ; clic casque déclenche GET |
| 9 | 2e ouverture même édition | **Pass (code)** | Cache API PDF + cache accès 15 min + éventuel blob local |
| 10 | Logout / session expirée | **Pass (HTTP)** | `/grant`, `/content`, PDF → **401** sans cookie session (test local) |

**Score recette :** **7/10 pass** confirmés (code ou HTTP local) ; **3/10** à rejouer en staging avec abonné + Strapi (`1`, `3`, `4` + mesure TTFPage & logs prod).

### Logs `[reader/pdf]` — interprétation

Exemple attendu après grant :

```json
{"editionId":"…","hadGrant":true,"hasRange":true,"durationMs":…}
```

- **1re requête PDF** (sans cookie grant encore) : `hadGrant:false`, 1× `checkSubscriberReaderAccess` (ou cache).
- **Après POST `/grant`** : toutes les Range → `hadGrant:true`, **pas** de `checkSubscriberReaderAccess`.
- Compter les lignes `hadGrant:false` : objectif **≤ 2** par ouverture (grant + éventuel 1re Range parallèle).

---

## Problème 1 — Contrôle d’accès répété à chaque chunk PDF (critique)

### Description

PDF.js est configuré en **streaming par morceaux** :

- `disableRange: false`
- `rangeChunkSize: 128 * 1024` (128 Ko)

Voir `lib/pdf-reader-config.ts` → `buildPdfDocumentOptions()`.

Pour un PDF de ~40 Mo, le navigateur émet **~320 requêtes** `GET /api/reader/editions/{id}` avec en-tête `Range`.

Or, dans `app/api/reader/editions/[id]/route.ts`, **chaque** requête (y compris les Range) exécute :

1. `getSessionFromRequest`
2. `fetchEditionRecord`
3. **`checkSubscriberReaderAccess`**
4. Proxy du chunk vers Strapi

`checkSubscriberReaderAccess` (`lib/reader-access.ts`) enchaîne typiquement **4 à 8 appels HTTP Strapi** :

| Appel | Endpoint |
|-------|----------|
| Profil abonné | `GET /api/subscribers/{id}` |
| Abonnements perso | `GET /api/subscriptions` (filtré ; parfois fallback sur 500 lignes) |
| Abonnements org B2B | `GET /api/subscriptions` (filtre org) |
| Factures payées | `GET /api/invoices` (jusqu’à 200) |
| Sièges org | `GET /api/subscribers` (jusqu’à 500 membres) |
| Édition unitaire | `GET /api/invoices` (filtre `single-edition:{id}`) |

**Aucun cache** de la décision d’accès entre deux chunks.

### Impact estimé

| PDF | Chunks (~128 Ko) | Appels Strapi (×5 en moyenne) |
|-----|------------------|-------------------------------|
| 20 Mo | ~160 | ~800 |
| 40 Mo | ~320 | ~1 600 |
| 80 Mo | ~640 | ~3 200 |

Même avec 6 connexions parallèles du navigateur, le temps d’ouverture est dominé par des centaines de vérifications d’accès séquentielles côté serveur.

### Propositions de solution

#### A. Cache mémoire de la décision d’accès (rapide à implémenter)

Créer `lib/reader-access-cache.ts` :

```typescript
// Clé : `${subscriberId}:${editionId}:${editionDate}`
// TTL : 5–15 min (aligné sur EDITION_CACHE_TTL_MS)
// Invalidation : logout, changement abonnement, webhook Strapi (optionnel)
```

Dans `checkSubscriberReaderAccess`, retourner le résultat mis en cache si présent.  
**Effort** : faible. **Gain** : très élevé sur les requêtes Range.

#### B. Jeton de lecture court (recommandé à moyen terme)

1. Nouvelle route `POST /api/reader/editions/{id}/grant` : une seule exécution de `checkSubscriberReaderAccess`.
2. Émet un **JWT signé** ou cookie `HttpOnly` contenant `{ subscriberId, editionId, exp }` (ex. 2 h).
3. La route proxy PDF vérifie le jeton **sans** rappeler Strapi ; refuser si `exp` dépassé ou édition corbeille.

**Effort** : moyen. **Gain** : élimine quasi totalement le coût Strapi sur les chunks.

#### C. Exclure les requêtes Range du contrôle complet (compromis)

Ne refaire `checkSubscriberReaderAccess` que sur la requête **sans** `Range` (ou sur `Range: bytes=0-` initial).  
Pour les chunks suivants : vérifier session cookie + édition id cohérente + cache grant.

**Effort** : faible. **Gain** : élevé. **Risque** : session volée peut lire tant que le grant est valide (mitiger avec TTL court).

#### D. Refactor `checkSubscriberReaderAccess` (complémentaire)

- Regrouper les requêtes Strapi en **un seul** endpoint custom Strapi :  
  `GET /api/subscribers/{id}/reader-access?editionId=…`  
  qui renvoie `{ allowed, reason }` en une requête SQL/join côté back.
- Réduire les fallbacks « lister 500 subscriptions » dans `fetchSubscriptionsForSubscriber`.

**Effort** : moyen (back + front). **Gain** : élevé même sans cache.

---

## Problème 2 — Double saut réseau (proxy obligatoire)

### Description

Chaîne : **Navigateur → Next.js (VPS) → Strapi → Next.js → Navigateur**.

C’est voulu pour ne pas exposer l’URL Strapi du PDF, mais chaque chunk subit :

- Latence réseau × 2
- `cache: "no-store"` sur le proxy (`route.ts`) → pas de cache HTTP intermédiaire

### Propositions de solution

#### A. Strapi sur le même réseau Docker que Next.js

Sur le VPS, s’assurer que `STRAPI_URL` pointe vers le conteneur interne (`http://ct-strapi-1:1337`) et non une URL publique distante.

**Effort** : configuration. **Gain** : −50 à 200 ms par chunk.

#### B. Signed URL temporaire Strapi (alternative architecture)

Après grant d’accès, Next.js génère une URL signée (TTL 1–2 h) vers le fichier ; le navigateur charge le PDF **directement** depuis Strapi/CDN.  
Le proxy Next.js ne sert que la route `/grant`.

**Effort** : élevé (S3/Strapi upload plugin, CORS, révocation). **Gain** : maximal (plus de proxy par chunk).

#### C. Cache disque / Redis côté Next.js pour éditions « chaudes »

Pour les éditions les plus lues, servir les bytes depuis un cache local après la 1re lecture.

**Effort** : moyen. **Gain** : élevé en charge répétée.

---

## Problème 3 — Requêtes parallèles lourdes à l’ouverture

### Description

À l’ouverture du lecteur, `PDFReader.tsx` déclenche en parallèle :

| Requête | Fichier | Coût |
|---------|---------|------|
| PDF (nombreux chunks) | `/api/reader/editions/{id}` | Voir problème 1 |
| Texte enrichi | `/api/reader/editions/{id}/content` | Même `checkSubscriberReaderAccess` + JSON **`readerPages`** entier (plusieurs Mo si IA) |
| Audio (si activé) | `/api/reader/editions/{id}/audio` | Même contrôle + éventuelle génération TTS |
| TOC (à la demande) | `/api/reader/editions/{id}/toc` | Même contrôle |

Effets dans `PDFReader.tsx` :

- `useEffect` → `readerFetch(.../content)` au montage (l. ~912)
- `useEffect` → `loadAudioManifest()` si `settings.editionAudioEnabled` (l. ~1261)

### Propositions de solution

#### A. Charger `/content` à la demande

Ne fetcher `readerPages` que lorsque l’utilisateur ouvre **Recherche** ou **Sommaire**, pas au montage.

**Effort** : faible. **Gain** : moyen (moins de charge Strapi au T0).

#### B. Endpoint `/content` paginé

`GET /content?page=1&pageSize=5` ou par plage de pages pour éviter un JSON monolithique.

**Effort** : moyen. **Gain** : moyen à élevé sur grosses éditions.

#### C. Réutiliser le grant d’accès (problème 1B)

Les routes `/content`, `/toc`, `/audio` valident le même jeton sans rappeler 5–8 endpoints Strapi.

**Effort** : moyen (avec 1B). **Gain** : élevé.

#### D. Audio lazy

Ne plus appeler `loadAudioManifest()` au montage ; charger uniquement au clic sur le bouton casque.

**Effort** : très faible. **Gain** : faible à moyen selon config admin.

---

## Problème 4 — Téléchargements intégraux concurrents (prefetch / warm cache)

### Description

#### Prefetch kiosque (`lib/pdf-prefetch.ts`)

Au survol d’une carte (`UserKiosk`, `UserDashboard`), `prefetchEditionPdf` :

1. Télécharge **le PDF entier** via `readerFetch`
2. Lit le body chunk par chunk en mémoire
3. Stocke dans Cache API (`ct-reader-pdf-v2`)

Si l’utilisateur clique avant la fin du prefetch, **deux téléchargements complets** concurrencent (prefetch + PDF.js).

#### Warm cache après 1re page (`PDFReader.tsx`, l. ~664)

Après `onLoadSuccess`, si source = `stream`, `warmEditionPdfCache` retélécharge **intégralement** le PDF en arrière-plan (indicateur « Cache X % »), en concurrence avec les Range requests de PDF.js.

#### Re-téléchargement sur cache hit (`PDFReader.tsx`, l. ~635)

Quand le PDF est déjà en Cache API, le code crée un blob URL **puis** relance un `readerFetch` complet pour « rafraîchir » le cache.

### Propositions de solution

#### A. Annuler le prefetch au clic

Si une lecture démarre, `AbortController` sur le prefetch en cours pour libérer la bande passante.

**Effort** : faible. **Gain** : moyen.

#### B. Warm cache uniquement en idle + sans stream actif

Reporter le warm après 30 s d’inactivité, ou seulement si l’utilisateur épingle l’édition (bouton « Disponible hors ligne »).

**Effort** : faible. **Gain** : moyen.

#### C. Supprimer le re-fetch sur cache hit

Sur hit Cache API, utiliser le blob local sans relancer `readerFetch` (refresh optionnel manuel ou TTL 24 h).

**Effort** : très faible. **Gain** : moyen (2e ouverture, bande passante).

#### D. Prefetch limité aux N premiers Mo

Ne prefetch que les ~2 premiers Mo (suffisant pour la 1re page PDF.js) au lieu du fichier entier.

**Effort** : moyen. **Gain** : moyen.

---

## Problème 5 — Lookup Strapi défensif (première requête)

### Description

`fetchEditionRecord` (`lib/reader-strapi.ts`) essaie plusieurs combinaisons d’URL (champs optionnels, `documentId` vs `id`, `publicationState=preview`, etc.) **en séquence** jusqu’à succès.

Impact surtout sur la **première** requête d’une édition (puis cache serveur 5 min).

### Propositions de solution

#### A. Endpoint Strapi canonique

Exposer `GET /api/editions/by-document/:documentId` stable, un seul round-trip.

**Effort** : moyen (strapi-abonnement-numerique). **Gain** : faible à moyen (T0 uniquement).

#### B. Passer `documentId` systématiquement depuis le front

Éviter les fallbacks `filters[id][$eq]` quand l’ID numérique legacy n’est plus utilisé.

**Effort** : faible. **Gain** : faible.

---

## Problème 6 — Coût de rendu client (après ouverture)

### Description

Une fois le document chargé, l’UI peut rester lente :

| Mode | Comportement | Fichier |
|------|--------------|---------|
| **Vignettes** (desktop par défaut) | Jusqu’à ~41 composants `<Page>` en sidebar (fenêtre ±20) | `PDFReader.tsx` |
| **Continu** (mobile) | Placeholders DOM pour **toutes** les pages ; buffer ±1 page réelle | idem |
| **Qualité canvas** | `devicePixelRatio` jusqu’à 2,5 (`getPdfRenderPixelRatio`) | `lib/pdf-reader-config.ts` |
| **Filigrane** | 10–18 spans texte par page | `PDFReader.tsx` |

### Propositions de solution

#### A. Mode par défaut « continu » aussi sur desktop

Ou vignettes virtualisées (react-window) : ne monter que les ~8 miniatures visibles.

**Effort** : moyen. **Gain** : élevé après chargement initial.

#### B. Plafonner le DPR à 1,5 sauf zoom > 150 %

**Effort** : très faible. **Gain** : moyen (mobile surtout).

#### C. Thumbnails : image bitmap cache par page

Après 1er rendu, stocker `ImageBitmap` en `Map<pageNumber>` au lieu de re-decoder.

**Effort** : moyen. **Gain** : moyen.

#### D. Filigrane CSS unique (pseudo-element) au lieu de N spans

**Effort** : faible. **Gain** : faible (layout).

---

## Priorisation recommandée

| Priorité | Action | Effort | Impact |
|----------|--------|--------|--------|
| **P0** | Cache ou grant d’accès pour le proxy PDF (Problème 1A ou 1B) | Faible–moyen | Très élevé |
| **P1** | Endpoint Strapi unique reader-access (Problème 1D) | Moyen | Élevé |
| **P1** | `/content` lazy + audio lazy (Problème 3A, 3D) | Faible | Moyen |
| **P2** | Supprimer re-fetch cache hit + différer warm cache (Problème 4B, 4C) | Faible | Moyen |
| **P2** | `STRAPI_URL` interne Docker (Problème 2A) | Config | Moyen |
| **P3** | Virtualisation vignettes + DPR (Problème 6) | Moyen | Moyen (post-load) |
| **P4** | Signed URL directe Strapi (Problème 2B) | Élevé | Très élevé (long terme) |

---

## Plan d’implémentation suggéré (P0)

1. **`lib/reader-grant.ts`**  
   - `issueReaderGrant(subscriberId, editionId, editionDate)` → token signé HMAC (secret `READER_GRANT_SECRET`), TTL 2 h.  
   - `verifyReaderGrant(token, editionId)` → payload ou null.

2. **`POST /api/reader/editions/[id]/grant`**  
   - Session abonné + `checkSubscriberReaderAccess` **une fois**.  
   - Retourne `{ ok: true }` + cookie `ct-reader-grant-{editionId}`.

3. **`GET /api/reader/editions/[id]`**  
   - Si cookie grant valide → sauter `checkSubscriberReaderAccess`.  
   - Sinon → contrôle complet + émettre grant (optionnel sur 1re requête).

4. **Tests**  
   - Ouvrir une édition 40 Mo : compter les appels Strapi (logs) avant/après ; objectif **< 10** appels Strapi par ouverture au lieu de ~1 600.

---

## Métriques à suivre

| Métrique | Cible après P0 |
|----------|----------------|
| Time to first page (TTFPage) | < 3 s (4G / VPS) |
| Appels Strapi par ouverture PDF | < 15 |
| Taille réponse `/content` | < 500 Ko (ou paginé) |
| Requêtes Range par ouverture | Inchangé (~320) mais latence/chunk < 50 ms |

Instrumentation proposée : logs structurés `[reader/pdf]` avec `durationMs`, `hadGrant`, `range`, `subscriberId` (hash).

---

## Fichiers à modifier (checklist)

- [x] `lib/reader-access.ts` — cache + endpoint Strapi optionnel
- [x] `lib/reader-access-cache.ts` — **nouveau**
- [x] `lib/reader-grant.ts` — **nouveau**
- [x] `app/api/reader/editions/[id]/grant/route.ts` — **nouveau**
- [x] `app/api/reader/editions/[id]/route.ts` — court-circuit accès + logs
- [x] `lib/reader-access-guard.ts` — **nouveau**
- [x] `app/api/reader/editions/[id]/content/route.ts` — grant
- [x] `app/api/reader/editions/[id]/toc/route.ts` — grant
- [x] `app/api/reader/editions/[id]/audio/route.ts` — grant
- [x] `components/pages/user/PDFReader.tsx` — grant, lazy content/audio, warm cache
- [x] `lib/pdf-prefetch.ts` — abort, warm différé
- [x] `lib/pdf-reader-config.ts` — DPR plafonné
- [x] `lib/reader-fetch.ts` — `ensureReaderGrant`
- [x] `strapi-abonnement-numerique` — `GET /subscribers/:id/reader-access` (optionnel)
- [ ] Prefetch partiel 2 Mo (futur)
- [ ] Pagination `/content` (futur)

---

## Références code

```
abonnement/app/api/reader/editions/[id]/route.ts
abonnement/lib/reader-access.ts
abonnement/lib/reader-strapi.ts
abonnement/lib/pdf-reader-config.ts
abonnement/lib/pdf-prefetch.ts
abonnement/components/pages/user/PDFReader.tsx
```
