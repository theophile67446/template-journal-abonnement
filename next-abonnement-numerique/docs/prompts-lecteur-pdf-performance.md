# Prompts — Optimisation performance lecteur PDF (abonnement)

> **Fichier** : `abonnement/docs/prompts-lecteur-pdf-performance.md`  
> **Diagnostic source** : [`lecteur-pdf-performance.md`](./lecteur-pdf-performance.md)  
> **Projet** : `abonnement/` (Next.js 16, App Router) + optionnel `strapi-abonnement-numerique/` (Strapi)  
> **Règle d'usage** : exécuter **un seul prompt à la fois**. Ne passer au suivant qu'après validation de la checklist du prompt courant.

---

## Guide d'utilisation pour l'agent IA

| Principe | Application |
|---|---|
| **Un prompt = une micro-tâche** | Ne jamais fusionner deux prompts ; ne pas anticiper les phases suivantes |
| **Lire avant d'agir** | Ouvrir et lire **tous** les fichiers listés dans « Fichiers à lire obligatoirement » |
| **Ne pas inventer** | Réutiliser les helpers, types et conventions existants ; pas de nouvelle lib sans justification |
| **Ne pas casser l'existant** | Lecteur abonné, démo publique (`/demo-lecteur`), kiosque, contrôle d'accès B2B/org, édition unitaire |
| **Scope minimal** | Modifier uniquement les fichiers cités dans le prompt ; pas de refactor hors sujet |
| **Server vs client** | Respecter `"server-only"` ; pas d'import server dans composants `"use client"` |
| **Sécurité** | Ne jamais exposer `STRAPI_API_TOKEN`, `READER_GRANT_SECRET` au client ; cookies `HttpOnly` |
| **Valider** | Cocher la checklist avant de passer au prompt suivant |
| **Commits** | Un commit par prompt validé (message français, impératif) — **uniquement si l'utilisateur le demande** |

### Template interne de chaque prompt

```
RÔLE → CONTEXTE → FICHIERS À LIRE → TÂCHE → CONTRAINTES → LIVRABLES → VALIDATION → INTERDITS
```

### Ordre d'exécution recommandé

| Phase | Prompts | Priorité doc |
|---|---|---|
| 0 — Baseline | PROMPT 0 | Préparation |
| 1 — Cache accès | PROMPT 1, 2 | P0 (problème 1A) |
| 2 — Grant lecture | PROMPT 3, 4, 5 | P0 (problème 1B) |
| 3 — Routes reader | PROMPT 6 | P0 |
| 4 — Client lecteur | PROMPT 7, 8, 9 | P1 (problèmes 3, 4) |
| 5 — Prefetch / cache | PROMPT 10 | P2 (problème 4) |
| 6 — Rendu UI | PROMPT 11 | P3 (problème 6) |
| 7 — Back Strapi (optionnel) | PROMPT 12 | P1 (problème 1D) |
| 8 — Recette finale | PROMPT 13 | Validation globale |

### Surfaces à ne pas régresser

| Surface | Route / composant | Comportement à préserver |
|---|---|---|
| Lecteur abonné | `/espace-abonne/lecture/[id]` → `PDFReader.tsx` | Session cookie, filigrane, modes lecture, progression |
| Kiosque | `/espace-abonne/kiosque` → `UserKiosk.tsx` | Prefetch hover, contrôle période abo |
| Démo publique | `/demo-lecteur` → `PDFReaderDemo.tsx` | **Hors scope grant** — routes `/api/demo/*` intactes |
| Admin éditions | `/admin/editions` → `AdminEditions.tsx` | Upload, traitement IA — non modifié |
| Accès refusé | 401 / 403 / 410 | Messages JSON existants conservés |
| Org B2B | `checkSubscriberReaderAccess` | Sièges org, abonnement org, édition unitaire |

### Variables d'environnement (à documenter si ajoutées)

| Variable | Usage | Exemple |
|---|---|---|
| `READER_GRANT_SECRET` | HMAC grant lecture (serveur) | chaîne ≥ 32 caractères aléatoires |
| `READER_GRANT_TTL_SECONDS` | Durée grant (optionnel) | `7200` (2 h) |
| `READER_ACCESS_CACHE_TTL_MS` | TTL cache accès (optionnel) | `900000` (15 min) |

---

## PROMPT 0 — Audit de baseline (lecture seule)

**Type** : exploration — **aucune modification de code**.

```
RÔLE
Tu es un ingénieur performance Next.js. Tu prépares l'intervention sur la lenteur
du lecteur PDF abonné.

CONTEXTE
Le diagnostic est dans abonnement/docs/lecteur-pdf-performance.md.
Symptôme : spinner « Ouverture du PDF... » > 30 s sur /espace-abonne/lecture/[id].
Cause racine identifiée : checkSubscriberReaderAccess() appelé à chaque requête
Range PDF (~320× pour un PDF 40 Mo).

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/docs/lecteur-pdf-performance.md
- abonnement/app/api/reader/editions/[id]/route.ts
- abonnement/lib/reader-access.ts
- abonnement/lib/reader-strapi.ts
- abonnement/lib/pdf-reader-config.ts
- abonnement/components/pages/user/PDFReader.tsx (sections : securePdfUrl, useEffect cache, useEffect content)
- abonnement/lib/pdf-prefetch.ts

TÂCHE
1. Confirmer que la chaîne Browser → /api/reader/editions/{id} → Strapi est bien celle décrite.
2. Lister les appels Strapi effectués par checkSubscriberReaderAccess (avec numéros de ligne).
3. Lister les useEffect de PDFReader.tsx qui lancent des fetch au montage.
4. Confirmer que PDFReaderDemo et routes /api/demo/* sont indépendants du flux abonné.
5. Produire un résumé ≤ 20 lignes : causes confirmées, fichiers touchés par les prochains prompts.

CONTRAINTES
- Ne modifier aucun fichier.
- Citer les chemins de fichiers et numéros de ligne quand possible.
- Signaler toute divergence entre le doc et le code actuel.

LIVRABLE
Rapport texte structuré : Confirmé / Divergence / Risques pour l'implémentation.

VALIDATION
- [ ] Aucun fichier modifié
- [ ] Cause P0 (accès répété par chunk) confirmée ou nuancée avec preuve
- [ ] Liste des fetch au montage PDFReader complète

INTERDITS
- Proposer du code
- Lancer une implémentation
```

---

## PROMPT 1 — Module cache mémoire `reader-access-cache`

**Fichier à créer** : `abonnement/lib/reader-access-cache.ts`

```
RÔLE
Tu implémentes un cache mémoire serveur pour les décisions d'accès lecteur,
sans modifier encore les routes API.

CONTEXTE
checkSubscriberReaderAccess() dans lib/reader-access.ts effectue 4–8 appels
Strapi par invocation. PDF.js déclenche des centaines d'invocations via le proxy PDF.
Phase 1 du plan : cache TTL court (problème 1A du diagnostic).

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/lib/reader-access.ts (type ReaderAccessResult, export checkSubscriberReaderAccess)
- abonnement/lib/reader-strapi.ts (EDITION_CACHE_TTL_MS = 5 min — s'en inspirer)
- abonnement/docs/lecteur-pdf-performance.md (section Problème 1A)

TÂCHE
Créer lib/reader-access-cache.ts avec :

1. Type ReaderAccessCacheKey = string
2. buildReaderAccessCacheKey(subscriberId: string, editionId: string, editionDate: string): string
   - Normaliser editionDate (trim, lowercase) ; fallback "" si absent
   - Format : `${subscriberId}:${editionId}:${editionDate}`
3. getCachedReaderAccess(key: string): ReaderAccessResult | null
4. setCachedReaderAccess(key: string, result: ReaderAccessResult, ttlMs?: number): void
5. invalidateReaderAccessForSubscriber(subscriberId: string): void
6. invalidateReaderAccessForEdition(editionId: string): void
7. clearReaderAccessCache(): void (tests / debug)

Implémentation :
- Map en mémoire process (pas Redis dans ce prompt)
- Entrée : { result: ReaderAccessResult, expiresAt: number }
- TTL par défaut : 15 min (900_000 ms), overridable via process.env.READER_ACCESS_CACHE_TTL_MS
- Pas de dépendance externe

CONTRAINTES
- Exporter ReaderAccessResult depuis reader-access.ts si nécessaire (type only, pas de circular import runtime)
- Si import circulaire : dupliquer le type minimal { allowed, reason, debug } dans le cache module
  OU extraire ReaderAccessResult dans lib/reader-access-types.ts (préférer extraction types si circularité)
- Module marqué compatible server-only (pas d'API browser)
- Aucune modification de route API dans ce prompt

LIVRABLES
- abonnement/lib/reader-access-cache.ts (nouveau)
- Optionnel : abonnement/lib/reader-access-types.ts si extraction de types

VALIDATION
- [ ] TTL expiré → get retourne null
- [ ] invalidateReaderAccessForSubscriber supprime toutes les clés du subscriber
- [ ] Pas d'import client-side
- [ ] TypeScript compile sans erreur

INTERDITS
- Modifier checkSubscriberReaderAccess dans ce prompt
- Ajouter Redis, ioredis, node-cache npm
- Cacher uniquement allowed:true (cacher aussi allowed:false avec TTL plus court : 2 min max pour denied)
```

---

## PROMPT 2 — Intégrer le cache dans `checkSubscriberReaderAccess`

**Fichier à modifier** : `abonnement/lib/reader-access.ts`

```
RÔLE
Tu branches le cache mémoire sur la fonction existante checkSubscriberReaderAccess
sans changer sa sémantique métier.

CONTEXTE
lib/reader-access-cache.ts existe (prompt 1). Objectif : 1 seule série d'appels
Strapi par couple (subscriber, edition) toutes les 15 min.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/lib/reader-access-cache.ts
- abonnement/lib/reader-access.ts (intégralité)

TÂCHE
1. Au début de checkSubscriberReaderAccess(subscriberId, edition) :
   - Construire la clé avec buildReaderAccessCacheKey(subscriberId, editionId, editionDate)
   - editionId = String(edition.documentId ?? edition.id ?? "")
   - editionDate = String(edition.date ?? edition.publishedAt ?? "")
   - Si getCachedReaderAccess(key) !== null → retourner immédiatement (copie du result)
2. Après calcul complet (allowed true ou false) :
   - setCachedReaderAccess(key, result)
   - TTL denied : utiliser min(TTL default, 120_000) si !result.allowed
3. Exporter une fonction invalidateReaderAccessCacheForSession(subscriberId: string)
   qui appelle invalidateReaderAccessForSubscriber — pour usage futur logout

CONTRAINTES
- Ne pas modifier la logique métier (org B2B, single-edition, legacy expiry)
- Ne pas modifier les messages reason existants
- Conserver le champ debug dans le result
- Aucun changement de signature publique autre que l'export invalidate helper

LIVRABLES
- abonnement/lib/reader-access.ts (modifié)

VALIDATION
- [ ] 2 appels consécutifs identiques → le 2e ne déclenche pas de fetch Strapi (vérifier par log temporaire ou test unitaire si existant)
- [ ] allowed:false expire plus vite que allowed:true
- [ ] npm run build (ou tsc) OK dans abonnement/

INTERDITS
- Modifier les routes API dans ce prompt
- Supprimer des vérifications de sécurité existantes
- Cache sans TTL
```

---

## PROMPT 3 — Module grant HMAC `reader-grant`

**Fichier à créer** : `abonnement/lib/reader-grant.ts`

```
RÔLE
Tu implémentes un jeton de lecture signé côté serveur (grant) pour éviter
checkSubscriberReaderAccess sur chaque chunk PDF.

CONTEXTE
Phase 2 du plan (problème 1B). Après validation accès complet une fois,
les requêtes suivantes vérifient uniquement un cookie HttpOnly signé.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/lib/session.ts (patterns cookies / secrets existants)
- abonnement/docs/lecteur-pdf-performance.md (section Plan P0, points 1–3)
- abonnement/lib/reader-access.ts (ReaderAccessResult)

TÂCHE
Créer lib/reader-grant.ts (server-only) :

Types :
- ReaderGrantPayload = { subscriberId: string; editionId: string; editionDate: string; exp: number; v: 1 }

Fonctions :
1. getReaderGrantSecret(): string
   - process.env.READER_GRANT_SECRET ?? process.env.SESSION_SECRET (fallback documenté en commentaire)
   - Si absent → throw Error explicite au runtime (issue/verify)
2. getReaderGrantTtlSeconds(): number — default 7200, env READER_GRANT_TTL_SECONDS
3. issueReaderGrant(payload: Omit<ReaderGrantPayload, "exp" | "v">): string
   - JSON compact → HMAC-SHA256 → base64url(token = payloadB64 + "." + sigB64)
4. verifyReaderGrant(token: string, expected: { subscriberId: string; editionId: string }): ReaderGrantPayload | null
   - Timing-safe compare signature
   - Rejeter si exp < Date.now()/1000
   - Rejeter si subscriberId ou editionId mismatch
5. buildReaderGrantCookieName(editionId: string): string
   - Format : `ct-reader-grant-${editionId}` (sanitizer editionId : alphanum + tirets uniquement, max 64 chars)
6. serializeGrantCookie(token: string, maxAgeSeconds: number): string
   - HttpOnly; Secure en production; SameSite=Lax; Path=/api/reader/editions/{editionId} OU Path=/ (choisir Path=/api/reader si possible pour limiter portée — documenter le choix)

CONTRAINTES
- crypto Node natif uniquement (createHmac, timingSafeEqual)
- Aucun jwt npm
- Token ≤ 512 caractères
- Ne pas logger le token complet

LIVRABLES
- abonnement/lib/reader-grant.ts

VALIDATION
- [ ] issue + verify round-trip OK
- [ ] Token expiré → null
- [ ] Token altéré → null
- [ ] mauvais editionId → null

INTERDITS
- Exposer issueReaderGrant côté client
- Stocker le grant en localStorage
```

---

## PROMPT 4 — Route `POST /api/reader/editions/[id]/grant`

**Fichier à créer** : `abonnement/app/api/reader/editions/[id]/grant/route.ts`

```
RÔLE
Tu crées l'endpoint qui valide l'accès une fois et émet le cookie grant.

CONTEXTE
Le client appellera ce POST avant d'ouvrir le PDF (prompt 7).
Une seule exécution de checkSubscriberReaderAccess par session d'ouverture.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/api/reader/editions/[id]/route.ts (patterns session, access, fetchEditionRecord)
- abonnement/lib/reader-grant.ts
- abonnement/lib/reader-access.ts
- abonnement/lib/session.ts

TÂCHE
Créer POST handler :

1. getSessionFromRequest → accountType === "subscriber" sinon 401
2. Récupérer id depuis params
3. fetchEditionRecord(id, { fields: ["documentId","deletedAt","date","title"] })
   - 404 si absent ; 410 si deletedAt
4. checkSubscriberReaderAccess(session.userId, edition)
   - 403 avec body existant si !allowed (error + reason, pas de debug en prod si debug sensible)
5. issueReaderGrant({ subscriberId, editionId: id, editionDate: String(edition.date ?? "") })
6. Réponse 200 JSON { ok: true, editionId: id }
7. Set-Cookie via serializeGrantCookie (NextResponse + headers.append)

export const dynamic = "force-dynamic";

CONTRAINTES
- Méthodes : POST uniquement (GET → 405)
- Pas de grant si accès refusé
- Réutiliser messages d'erreur français des autres routes reader

LIVRABLES
- abonnement/app/api/reader/editions/[id]/grant/route.ts

VALIDATION
- [ ] Abonné autorisé → 200 + Set-Cookie
- [ ] Non connecté → 401
- [ ] Hors période → 403 sans cookie
- [ ] Édition corbeille → 410

INTERDITS
- GET grant sans raison
- Grant sans checkSubscriberReaderAccess
- Modifier route PDF existante dans ce prompt
```

---

## PROMPT 5 — Court-circuit grant sur proxy PDF

**Fichier à modifier** : `abonnement/app/api/reader/editions/[id]/route.ts`

```
RÔLE
Tu optimises la route proxy PDF : si grant valide, sauter checkSubscriberReaderAccess.

CONTEXTE
Avec grant + cache (prompts 2–4), objectif < 10 appels Strapi par ouverture PDF.
fetchEditionRecord reste nécessaire pour pdfUrl et deletedAt (léger, cache 5 min).

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/api/reader/editions/[id]/route.ts (intégralité)
- abonnement/lib/reader-grant.ts
- abonnement/lib/reader-access.ts
- abonnement/lib/reader-access-cache.ts

TÂCHE
1. Après session subscriber OK et fetchEditionRecord :
   - Lire cookie buildReaderGrantCookieName(id) depuis request.cookies
   - Si verifyReaderGrant(token, { subscriberId: session.userId, editionId: id }) OK :
     → hadGrant = true, sauter checkSubscriberReaderAccess
   - Sinon :
     → exécuter checkSubscriberReaderAccess
     → si allowed : issue grant + Set-Cookie sur la réponse PDF (stream)

2. Ajouter log structuré (console.info) :
   [reader/pdf] { editionId, hadGrant, hasRange: Boolean(range), durationMs }
   - Ne pas logger subscriberId en clair (hash 8 chars ou omit)

3. Conserver intégralement :
   - Support Range (header Range forwardé à Strapi)
   - buildResponseHeaders
   - fetchPdfWithRetry
   - Codes 401/403/404/410/502

CONTRAINTES
- Session subscriber toujours requise (même avec grant)
- Si edition deletedAt → 410 même avec grant valide
- Grant invalidé si subscriberId cookie session ≠ grant payload
- Ne pas changer Content-Type ni streaming body

LIVRABLES
- abonnement/app/api/reader/editions/[id]/route.ts (modifié)

VALIDATION
- [ ] 1re requête sans grant → access check + Set-Cookie grant
- [ ] Requêtes Range suivantes → hadGrant:true dans logs, pas d'appels Strapi access
- [ ] PDF s'ouvre identiquement dans le lecteur
- [ ] /demo-lecteur non impacté

INTERDITS
- Supprimer checkSubscriberReaderAccess pour requêtes sans session
- Servir PDF sans vérifier deletedAt
- Bufferiser tout le PDF en mémoire
```

---

## PROMPT 6 — Helper `resolveReaderAccess` pour routes auxiliaires

**Fichiers à modifier** :
- `abonnement/lib/reader-access-guard.ts` (nouveau)
- `abonnement/app/api/reader/editions/[id]/content/route.ts`
- `abonnement/app/api/reader/editions/[id]/toc/route.ts`
- `abonnement/app/api/reader/editions/[id]/audio/route.ts`

```
RÔLE
Tu centralises la vérification session + grant + fallback access pour les routes
/content, /toc, /audio — sans dupliquer la logique dans 3 fichiers.

CONTEXTE
Ces routes répètent le même bloc session + checkSubscriberReaderAccess.
Après prompt 5, elles doivent aussi honorer le grant cookie.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/api/reader/editions/[id]/content/route.ts
- abonnement/app/api/reader/editions/[id]/toc/route.ts
- abonnement/app/api/reader/editions/[id]/audio/route.ts
- abonnement/lib/reader-grant.ts
- abonnement/app/api/reader/editions/[id]/route.ts (après prompt 5)

TÂCHE
1. Créer lib/reader-access-guard.ts :

export type ReaderAccessGuardResult =
  | { ok: true; session: SessionPayload; edition: Record<string, unknown>; hadGrant: boolean }
  | { ok: false; response: NextResponse };

async function resolveReaderAccess(
  request: NextRequest,
  editionId: string,
  fields: readonly string[]
): Promise<ReaderAccessGuardResult>

Logique :
- Session subscriber required
- fetchEditionRecord(editionId, { fields })
- 404 / 410 handling
- Grant cookie → skip access check if valid
- Else checkSubscriberReaderAccess → 403 JSON identique à l'existant

2. Refactoriser content/route.ts, toc/route.ts, audio/route.ts pour utiliser resolveReaderAccess
   - Comportement HTTP identique (status codes, messages error)
   - Réduire duplication ; ne pas changer les payloads JSON de succès

CONTRAINTES
- Pas de changement fonctionnel audio (GET/POST) au-delà du guard
- audio/route.ts : conserver generateEditionAudioManifest, editionAudioDisabledResponse, etc.
- Import server-only cohérent

LIVRABLES
- abonnement/lib/reader-access-guard.ts (nouveau)
- 3 routes reader modifiées (minimal diff)

VALIDATION
- [ ] /content, /toc, /audio : 401/403/404/410 inchangés
- [ ] Avec grant cookie valide : pas d'appels Strapi access redondants
- [ ] TypeScript OK

INTERDITS
- Fusionner audio GET et POST en une seule fonction floue
- Modifier lib/edition-audio.ts
- Changer le format JSON toc/content/audio
```

---

## PROMPT 7 — Client : demander le grant avant ouverture PDF

**Fichiers à modifier** :
- `abonnement/components/pages/user/PDFReader.tsx`
- Optionnel : `abonnement/lib/reader-fetch.ts`

```
RÔLE
Tu fais appeler POST /grant côté client avant que PDF.js ne charge le PDF,
pour que la 1re requête Range bénéficie déjà du cookie.

CONTEXTE
Sans appel explicite /grant, seule la 1re requête PDF émet le cookie ;
les requêtes Range parallèles initiales peuvent arriver avant Set-Cookie.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/components/pages/user/PDFReader.tsx (effet cache PDF ~l.616, Document ~l.1992)
- abonnement/lib/reader-fetch.ts
- abonnement/app/api/reader/editions/[id]/grant/route.ts

TÂCHE
1. Créer ensureReaderGrant(editionId: string): Promise<{ ok: boolean; error?: string }>
   dans lib/reader-fetch.ts OU lib/reader-grant-client.ts (client-safe, pas de secret)
   - POST /api/reader/editions/${editionId}/grant avec credentials:include
   - 200 → ok true ; 403/401/410 → ok false + message

2. Dans PDFReader.tsx, avant setPdfDisplayUrl / chargement Document :
   - État grantReady / grantError
   - useEffect sur editionId :
     a. reset grant state
     b. await ensureReaderGrant(editionId)
     c. si ok → autoriser chargement PDF ; sinon setLoadError(message)
   - Afficher spinner « Vérification de l'accès... » avant « Ouverture du PDF... »

3. Ne pas bloquer si grant échoue mais que l'ancien flux PDF pourrait marcher :
   - Préférer : grant failure = message clair (403 abonnement, 401 session)
   - Exception : network error → tenter quand même le PDF (fallback)

CONTRAINTES
- PDFReaderDemo.tsx : NE PAS MODIFIER
- LectureClient.tsx : pas de changement sauf si nécessaire
- credentials: "include" sur grant

LIVRABLES
- ensureReaderGrant helper
- PDFReader.tsx modifié

VALIDATION
- [ ] Ouverture édition autorisée : grant POST 200 puis PDF charge
- [ ] Hors abonnement : message 403 avant spinner PDF long
- [ ] Session expirée : SESSION_EXPIRED ou 401 cohérent
- [ ] demo-lecteur inchangé

INTERDITS
- Appeler /grant depuis PDFReaderDemo
- Stocker grant token en localStorage
- Refactor complet UI lecteur
```

---

## PROMPT 8 — Lazy load `/content` (recherche / sommaire)

**Fichier à modifier** : `abonnement/components/pages/user/PDFReader.tsx`

```
RÔLE
Tu retires le fetch automatique de /content au montage ; tu le déclenches
uniquement quand l'utilisateur ouvre Recherche ou Sommaire.

CONTEXTE
Problème 3A du diagnostic. readerPages JSON peut peser plusieurs Mo ;
inutile au T0 si l'utilisateur ne cherche pas.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/components/pages/user/PDFReader.tsx
  - useEffect content ~l.912
  - searchOpen, tocOpen, extractPageText, runSearch
- abonnement/app/api/reader/editions/[id]/content/route.ts

TÂCHE
1. Supprimer ou désactiver le useEffect qui fetch /content au montage (editionId)
2. Créer loadReaderPages(): Promise<EditionReaderPage[]>
   - Utilise cache local existant (READER_PAGES_CACHE_PREFIX, loadCachedReaderPages)
   - Sinon readerFetch /content
   - Stocke via storeCachedReaderPages
3. Appeler loadReaderPages() quand :
   - setSearchOpen(true) (1re ouverture recherche)
   - setTocOpen(true) si settings.enableStructuredView
4. Si recherche lancée sans pages : await loadReaderPages() avant indexation
5. Conserver extractPageText fallback PDF.js si /content 404

CONTRAINTES
- Comportement recherche identique une fois pages chargées
- Pas de régression progression / navigation pages
- Gérer loading state (searchLoading existant ou équivalent)

LIVRABLES
- PDFReader.tsx modifié uniquement

VALIDATION
- [ ] Montage lecteur : 0 requête /content (Network tab)
- [ ] Ouverture recherche : 1 requête /content
- [ ] Recherche fonctionne
- [ ] Sommaire fonctionne si enableStructuredView

INTERDITS
- Paginer /content dans ce prompt (prompt séparé futur)
- Modifier route /content
```

---

## PROMPT 9 — Lazy load audio manifest

**Fichier à modifier** : `abonnement/components/pages/user/PDFReader.tsx`

```
RÔLE
Tu supprimes le chargement audio automatique au montage ; chargement au clic casque.

CONTEXTE
Problème 3D. useEffect ~l.1261 appelle loadAudioManifest() si editionAudioEnabled.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/components/pages/user/PDFReader.tsx (loadAudioManifest, ensureAudioManifest, speakCurrentPage, useEffect audio)
- abonnement/app/api/reader/editions/[id]/audio/route.ts (GET behavior)

TÂCHE
1. Supprimer useEffect qui appelle loadAudioManifest() au montage editionId
2. Au premier clic bouton casque / speakCurrentPage :
   - await loadAudioManifest() si audioManifest null
3. Conserver badges UI (idle / loading / ready / error)
4. Si editionAudioEnabled false → comportement inchangé (pas d'audio)

CONTRAINTES
- Ne pas modifier edition-audio.ts
- POST /audio (génération) reste on-demand via ensureAudioManifest

LIVRABLES
- PDFReader.tsx modifié

VALIDATION
- [ ] Montage : 0 requête GET /audio si audio enabled
- [ ] Clic casque : GET /audio déclenché
- [ ] Lecture audio fonctionne après clic

INTERDITS
- Précharger audio en parallèle du grant
- Modifier paramètres admin editionAudioEnabled
```

---

## PROMPT 10 — Optimiser prefetch et warm cache PDF

**Fichiers à modifier** :
- `abonnement/lib/pdf-prefetch.ts`
- `abonnement/components/pages/user/PDFReader.tsx`

```
RÔLE
Tu réduis les téléchargements PDF concurrents : abort prefetch, pas de re-fetch
sur cache hit, warm cache différé.

CONTEXTE
Problème 4 du diagnostic (4A, 4B, 4C). Ne pas implémenter 4D (prefetch partiel) dans ce prompt.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/lib/pdf-prefetch.ts
- abonnement/components/pages/user/PDFReader.tsx (cache hit ~l.635, warm ~l.664)
- abonnement/components/pages/user/UserKiosk.tsx (prefetchEditionPdf usage)

TÂCHE — pdf-prefetch.ts
1. Maintenir Map inflight avec { promise, abortController }
2. export function abortEditionPdfPrefetch(editionId: string): void
3. export function abortAllPdfPrefetches(): void
4. putPdfInCache : respecter AbortSignal ; cleanup inflight on abort

TÂCHE — UserKiosk / UserDashboard (minimal)
5. Appeler abortEditionPdfPrefetch(editionId) au début de handleRead / navigation lecture

TÂCHE — PDFReader.tsx
6. Supprimer le readerFetch(securePdfUrl) background sur cache hit (l.640–644)
   - Sur hit : blob URL uniquement, pas de re-téléchargement
7. Warm cache : reporter à 30 s après documentLoaded OU déclencher seulement
   si l'utilisateur clique « Disponible hors ligne » / pin existant (isPinned)
   - Si pas de bouton pin : idle 30 s minimum avant warmEditionPdfCache

CONTRAINTES
- prefetchEditionPdf signature publique inchangée (compat)
- PDF_CACHE_NAME inchangé
- Demo non impacté

LIVRABLES
- pdf-prefetch.ts, PDFReader.tsx, UserKiosk.tsx (et UserDashboard.tsx si prefetch)

VALIDATION
- [ ] Cache hit : 1 seule lecture Cache API, pas de fetch réseau parallèle
- [ ] Clic kiosque pendant prefetch : prefetch aborté (Network)
- [ ] Warm cache ne démarre pas dans les 5 premières secondes post-load

INTERDITS
- Prefetch partiel 2 Mo (prompt futur)
- Changer PDF_CACHE_NAME (invaliderait caches utilisateurs — documenter si nécessaire)
```

---

## PROMPT 11 — Rendu client : DPR et vignettes (optionnel P3)

**Fichiers à modifier** :
- `abonnement/lib/pdf-reader-config.ts`
- `abonnement/components/pages/user/PDFReader.tsx`

```
RÔLE
Tu réduis le coût GPU/CPU post-chargement en plafonnant le DPR et en limitant
les vignettes rendues simultanément.

CONTEXTE
Problème 6B et 6A partiel. Scope minimal — pas de react-window dans ce prompt.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/lib/pdf-reader-config.ts (getPdfRenderPixelRatio)
- abonnement/components/pages/user/PDFReader.tsx (thumbnailPages ~l.464, sidebar ~l.1870)

TÂCHE
1. getPdfRenderPixelRatio : plafonner à 1.5 par défaut (profile balanced)
   - sharp profile : max 2.0 uniquement si zoomScale >= 1.5
2. thumbnailPages : réduire rayon de 20 à 8 (max ~18 miniatures au lieu de ~41)
3. Ne pas changer le mode lecture par défaut (thumbnails) dans ce prompt

CONTRAINTES
- Lisibilité acceptable sur desktop retina
- Mobile inchangé sauf DPR cap si applicable

LIVRABLES
- pdf-reader-config.ts, PDFReader.tsx (diff minimal)

VALIDATION
- [ ] Sidebar : ≤ 20 composants Page montés
- [ ] Zoom 100% desktop : pas de blur excessif
- [ ] Scroll miniatures fluide

INTERDITS
- Réécrire le lecteur en mode continu par défaut desktop
- Ajouter react-window sans demande explicite
```

---

## PROMPT 12 — (Optionnel) Endpoint Strapi `reader-access` unique

**Projet** : `strapi-abonnement-numerique/` — **uniquement si prompts 1–6 insuffisants en prod**.

```
RÔLE
Tu crées un endpoint Strapi custom qui calcule allowed/reason en une requête,
puis tu l'utilises dans checkSubscriberReaderAccess à la place des 4–8 fetch.

CONTEXTE
Problème 1D. Exécuter seulement après validation prompts 1–6 en staging.

FICHIERS À LIRE OBLIGATOIREMENT
- strapi-abonnement-numerique/src/api/edition/routes/01-edition.ts (pattern routes custom)
- abonnement/lib/reader-access.ts (logique métier à reproduire)
- strapi-abonnement-numerique/src/api/subscriber/ (si existe)

TÂCHE — strapi-abonnement-numerique
1. Créer route GET /api/subscribers/:documentId/reader-access?editionId=...
2. Handler : reproduire EXACTEMENT la sémantique de checkSubscriberReaderAccess
   - personal sub, org sub + seats, legacy expiry, single-edition invoice
3. Réponse : { allowed: boolean, reason: string }

TÂCHE — abonnement
4. Dans reader-access.ts : feature flag env READER_ACCESS_STRAPI_ENDPOINT=true
   → appeler endpoint unique ; false → logique actuelle (fallback)

CONTRAINTES
- Parité stricte avec tests ou tableau cas limites documenté
- auth: configurer token ou route protégée API token Next.js

VALIDATION
- [ ] Mêmes résultats allowed/reason sur 5 scénarios documentés
- [ ] 1 seul appel Strapi par check (hors cache)

INTERDITS
- Supprimer le cache/grant Next.js
- Modifier le schéma Strapi edition/subscriber sans migration
```

---

## PROMPT 13 — Recette performance et non-régression

**Type** : validation — modifications limitées (logs, doc env).

```
RÔLE
Tu exécutes la recette finale et produis un rapport before/after.

CONTEXTE
Tous les prompts 1–11 validés (12 optionnel). Référence métriques :
lecteur-pdf-performance.md section « Métriques à suivre ».

FICHIERS À LIRE
- abonnement/docs/lecteur-pdf-performance.md
- CHANGELOG ou section à ajouter en commentaire dans le doc performance

TÂCHE
1. Scénarios manuels :

| # | Scénario | Attendu |
|---|---|---|
| 1 | Abonné actif ouvre édition incluse | TTFPage < 5 s ; PDF visible |
| 2 | Abonné hors période | 403 rapide, message clair |
| 3 | Édition unitaire achetée | Accès OK |
| 4 | Org B2B siège OK | Accès OK |
| 5 | Édition corbeille | 410 |
| 6 | /demo-lecteur sans login | Inchangé |
| 7 | Recherche in-document | /content lazy OK |
| 8 | Audio (si enabled) | lazy OK |
| 9 | 2e ouverture même édition | plus rapide (cache) |
| 10 | Logout / session expirée | 401 lecteur |

2. Compter appels Strapi côté serveur (logs [reader/pdf] hadGrant) :
   - Objectif : < 15 appels Strapi totaux par ouverture (hors traitement IA)

3. Mettre à jour lecteur-pdf-performance.md :
   - Section « État implémentation » avec prompts cochés
   - Variables env documentées

CONTRAINTES
- Ne pas modifier la logique métier sauf bug bloquant recette
- Rapport honnête si métriques non atteintes

LIVRABLE
- Rapport recette (tableau pass/fail)
- Mise à jour doc performance (section état)

VALIDATION
- [ ] ≥ 9/10 scénarios pass
- [ ] Appels Strapi objectif atteint ou écart expliqué
- [ ] Aucune régression demo-lecteur

INTERDITS
- Valider sans tester demo-lecteur
- Supprimer logs [reader/pdf] utiles au debug prod
```

---

## Annexe A — Copier-coller rapide (en-tête de session agent)

Coller en début de chaque session :

```
Projet : abonnement/ (Cameroon Tribune — espace abonné)
Mission : optimiser performance lecteur PDF selon docs/lecteur-pdf-performance.md
Prompt en cours : PROMPT [N] — [titre]
Règles : un prompt à la fois, lire fichiers obligatoires, scope minimal, ne pas casser /demo-lecteur ni checkSubscriberReaderAccess métier
```

---

## Annexe B — Messages de commit suggérés (si demandés)

| Prompt | Message |
|---|---|
| 1 | `feat(reader): cache mémoire décisions accès lecteur` |
| 2 | `feat(reader): brancher cache sur checkSubscriberReaderAccess` |
| 3 | `feat(reader): module grant HMAC lecture édition` |
| 4 | `feat(reader): route POST grant édition abonné` |
| 5 | `perf(reader): court-circuit grant sur proxy PDF Range` |
| 6 | `refactor(reader): guard accès partagé content/toc/audio` |
| 7 | `perf(reader): demander grant avant chargement PDF client` |
| 8 | `perf(reader): lazy load readerPages pour recherche/sommaire` |
| 9 | `perf(reader): lazy load manifest audio au clic` |
| 10 | `perf(reader): optimiser prefetch et warm cache PDF` |
| 11 | `perf(reader): plafonner DPR et fenêtre vignettes` |
| 12 | `feat(strapi): endpoint reader-access unifié` |
| 13 | `docs(reader): recette performance lecteur PDF` |

---

## Annexe C — Dépannage agent (anti-hallucination)

| Erreur fréquente | Correction |
|---|---|
| Importer `reader-grant.ts` dans un composant client | Utiliser uniquement `ensureReaderGrant` fetch POST côté client |
| Grant sans HttpOnly | Cookie doit être posé par la route serveur grant ou PDF |
| Casser Range requests | Ne jamais bufferiser le body PDF entier dans route.ts |
| Modifier `PDFReaderDemo` | Interdit — flux `/api/demo/*` séparé |
| Cacher allowed:false indéfiniment | TTL court (2 min) pour refus |
| Oublier org B2B / single-edition | Parité stricte avec checkSubscriberReaderAccess existant |
| Nouvelle dépendance npm pour HMAC | Utiliser crypto Node natif |

---

*Fin du fichier — version 1.0*
