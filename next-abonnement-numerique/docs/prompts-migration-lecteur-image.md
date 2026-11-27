# Prompts — Migration vers le lecteur Image-Document (Abonnement)

> **Fichier** : `abonnement/docs/prompts-migration-lecteur-image.md`  
> **Cahier des charges source** : [`migration-lecteur-image.md`](./migration-lecteur-image.md)  
> **Projet** : `abonnement/` (Next.js 16, App Router)  
> **Règle d'usage** : exécuter **un seul prompt à la fois**. Ne passer au suivant qu'après validation de la checklist du prompt courant.  
> **Contrainte impérative** : le package `ImageDocumentReader` **ne doit JAMAIS être modifié, ni visuellement ni fonctionnellement**. Il est consommé tel quel.

---

## Guide d'utilisation pour l'agent IA

| Principe | Application |
|---|---|
| **Un prompt = une micro-tâche** | Ne jamais fusionner deux prompts ; ne pas anticiper les phases suivantes |
| **Lire avant d'agir** | Ouvrir et lire **tous** les fichiers listés dans « Fichiers à lire obligatoirement » |
| **Ne pas inventer** | Réutiliser les helpers, types et conventions existants ; pas de nouvelle lib sans justification |
| **Ne pas casser l'existant** | Lecteur abonné, démo publique (`/demo-lecteur`), kiosque, contrôle d'accès B2B/org, édition unitaire |
| **Ne jamais toucher au package** | `packages/image-document-reader/` — lecture seule. Toute adaptation passe par les wrappers et les API routes |
| **Scope minimal** | Modifier uniquement les fichiers cités dans le prompt ; pas de refactor hors sujet |
| **Server vs client** | Respecter `"server-only"` ; pas d'import server dans composants `"use client"` |
| **Sécurité** | Ne jamais exposer `STRAPI_API_TOKEN`, `R2_SECRET_ACCESS_KEY`, `READER_GRANT_SECRET` au client ; cookies `HttpOnly` ; URLs R2 signées si accès privé |
| **Valider** | Cocher la checklist avant de passer au prompt suivant |
| **Commits** | Un commit par prompt validé (message français, impératif) — **uniquement si l'utilisateur le demande** |

### Template interne de chaque prompt

```
RÔLE → CONTEXTE → FICHIERS À LIRE → TÂCHE → CONTRAINTES → LIVRABLES → VALIDATION → INTERDITS
```

### Ordre d'exécution

| Phase | Prompts | Priorité |
|---|---|---|
| 0 — Prérequis infrastructure | PROMPT 0, 1, 2 | Bloquant |
| 1 — Stockage R2 | PROMPT 3, 4 | Bloquant |
| 2 — Service conversion | PROMPT 5, 6 | Bloquant |
| 3 — Migration batch des PDF existants | PROMPT 7 | Bloquant |
| 4 — Nouvelles APIs | PROMPT 8, 9, 10 | Bloquant |
| 5 — Nouveaux wrappers composants | PROMPT 11, 12 | Bloquant |
| 6 — Feature flag et basculement | PROMPT 13 | Bloquant |
| 7 — Rollback et recette | PROMPT 14 | Validation |

### Surfaces à ne pas régresser

| Surface | Route / composant | Comportement à préserver |
|---|---|---|
| Lecteur abonné | `/espace-abonne/lecture/[id]` → `PDFReader.tsx` | Session cookie, filigrane, modes lecture, progression |
| Kiosque | `/espace-abonne/kiosque` → `UserKiosk.tsx` | Prefetch hover, contrôle période abo |
| Démo publique | `/demo-lecteur` → `PDFReaderDemo.tsx` | Routes `/api/demo/*` intactes |
| Admin éditions | `/admin/editions` → `AdminEditions.tsx` | Upload, traitement IA — non modifié |
| Accès refusé | 401 / 403 / 410 | Messages JSON existants conservés |
| Org B2B | `checkSubscriberReaderAccess` | Sièges org, abonnement org, édition unitaire |

### Variables d'environnement (existantes + nouvelles)

| Variable | Usage | Exemple |
|---|---|---|
| `STRAPI_URL` | Backend Strapi abonnement | `http://strapi-abonnement-numerique:1337` |
| `STRAPI_API_TOKEN` | Token API Strapi | `...` |
| `NEXT_PUBLIC_STRAPI_URL` | URL publique Strapi | `https://srv1603650.hstgr.cloud:1337` |
| `NEXT_PUBLIC_CT_URL` | URL next-journal-numerique | `https://srv1603650.hstgr.cloud` |
| `NEXT_PUBLIC_R2_PUBLIC_URL` | URL publique R2/CloudFront **(existant)** | `https://d2xsxph8kpxj0f.cloudfront.net` |
| `R2_ENDPOINT` | Endpoint S3 R2 **(nouveau)** | `https://<accountid>.r2.cloudflarestorage.com` |
| `R2_ACCESS_KEY_ID` | Clé d'accès R2 **(nouveau)** | `...` |
| `R2_SECRET_ACCESS_KEY` | Clé secrète R2 **(nouveau)** | `...` |
| `R2_BUCKET_NAME` | Nom du bucket R2 **(nouveau)** | `ct-editions-images` |
| `R2_PUBLIC_URL` | URL publique pour les images **(nouveau)** | `https://pub-xxxxx.r2.dev` ou CloudFront |
| `USE_IMAGE_READER` | Feature flag basculement **(nouveau)** | `true` / `false` |
| `PRIVATE_STORAGE_ROOT` | Stockage temporaire local | `/app/storage` |

---

## PROMPT 0 — Audit de baseline (lecture seule)

**Type** : exploration — **aucune modification de code**.

```
RÔLE
Tu es un ingénieur Next.js / Strapi. Tu prépares la migration du lecteur PDF
vers le lecteur image, avec stockage sur Cloudflare R2.

CONTEXTE
Le cahier des charges est dans abonnement/docs/migration-lecteur-image.md.
Le nouveau package ImageDocumentReader est dans :
  temp-ct/Journal-main/src/packages/image-document-reader/
Il ne doit pas être modifié.
Les images converties iront sur R2 (Cloudflare), servies via CloudFront.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/docs/migration-lecteur-image.md (intégralité)
- abonnement/app/api/reader/editions/[id]/route.ts
- abonnement/app/api/reader/editions/[id]/grant/route.ts
- abonnement/lib/edition-pdf.ts
- abonnement/lib/reader-strapi.ts
- abonnement/components/pages/user/PDFReader.tsx
- abonnement/components/pages/public/PDFReaderDemo.tsx
- abonnement/app/(user)/espace-abonne/lecture/[id]/LectureClient.tsx
- abonnement/Dockerfile
- abonnement/package.json
- abonnement/next.config.ts
- temp-ct/Journal-main/src/packages/image-document-reader/client/ImageDocumentReader.tsx (lecture seule)
- temp-ct/Journal-main/src/packages/image-document-reader/server/pdfConversionService.ts (lecture seule)

TÂCHE
1. Confirmer que le flux actuel Browser → /api/reader/editions/{id} → Strapi PDF est bien celui décrit dans le cahier des charges.
2. Lister l'interface exacte d'ImageDocumentReader (props, types, callbacks) sans la modifier.
3. Lister les signatures exactes de pdfConversionService (convertPdfBuffer, convertPdfToImages).
4. Vérifier les imports pdfjs-dist dans pdfConversionService.ts et confirmer la compatibilité avec la v5 actuellement dans package.json.
5. Vérifier les dépendances natives manquantes (sharp, canvas) dans package.json.
6. Vérifier le Dockerfile actuel : identifier l'image de base et les packages Alpine installés.
7. Lister tous les champs d'édition Strapi liés au PDF (pdfUrl, pdf, pageCount, readerPages, etc.).
8. Produire un résumé ≤ 30 lignes : état confirmé, divergences, risques, dépendances à installer.

CONTRAINTES
- Ne modifier aucun fichier.
- Citer les chemins de fichiers et numéros de ligne quand possible.
- Signaler toute divergence entre le cahier des charges et le code actuel.

LIVRABLE
Rapport texte structuré : Confirmé / Divergence / Risques / Dépendances manquantes / Prochaines étapes.

VALIDATION
- [ ] Aucun fichier modifié
- [ ] Interface ImageDocumentReader documentée avec types exacts
- [ ] Compatibilité pdfjs-dist v5 confirmée ou problème identifié
- [ ] Dépendances manquantes listées (sharp, canvas, @aws-sdk/client-s3)
- [ ] Dockerfile analysé (base image, packages système manquants)

INTERDITS
- Proposer du code
- Lancer une implémentation
- Modifier le package ImageDocumentReader
```

---

## PROMPT 1 — Mise à jour `package.json` (dépendances)

**Fichiers à modifier** : `abonnement/package.json`

```
RÔLE
Tu ajoutes les dépendances npm nécessaires à la conversion PDF et au stockage R2.

CONTEXTE
Le pdfConversionService nécessite sharp (WebP) et canvas (rendu pdfjs).
Le stockage R2 utilise l'API S3 compatible via @aws-sdk/client-s3.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/package.json
- abonnement/docs/migration-lecteur-image.md (section 3.1)
- abonnement/next.config.ts (serverExternalPackages existants)

TÂCHE
1. Ajouter dans dependencies :
   - "sharp": "^0.33.0"       → conversion PNG → WebP
   - "canvas": "^2.11.0"      → rendu pdfjs côté serveur
   - "@aws-sdk/client-s3": "^3.750.0"  → upload R2 (API S3)
   - "@aws-sdk/lib-storage": "^3.750.0" → upload multipart R2 (gros fichiers)
2. NE PAS modifier pdfjs-dist (déjà en v5.4.296)
3. NE PAS modifier les autres dépendances
4. Exécuter npm install (avec --legacy-peer-deps si nécessaire)

CONTRAINTES
- sharp et canvas ajoutés AVEC un caret (^) pour les patches de sécurité
- @aws-sdk/client-s3 et @aws-sdk/lib-storage en v3 (stable)
- Ne pas downgrade pdfjs-dist
- Si conflit de peer dependencies : utiliser --legacy-peer-deps

LIVRABLES
- abonnement/package.json modifié
- package-lock.json mis à jour

VALIDATION
- [ ] npm ls sharp → version installée
- [ ] npm ls canvas → version installée
- [ ] npm ls @aws-sdk/client-s3 → version installée
- [ ] Aucune erreur lors du npm install

INTERDITS
- Modifier les versions des packages existants
- Supprimer des dépendances existantes
- Utiliser yarn ou pnpm (rester sur npm)
```

---

## PROMPT 2 — Mise à jour du `Dockerfile` (dépendances natives Alpine)

**Fichier à modifier** : `abonnement/Dockerfile`

```
RÔLE
Tu ajoutes les packages système Alpine nécessaires pour compiler sharp et canvas
dans l'environnement Docker de production.

CONTEXTE
Le Dockerfile actuel est basé sur node:20-alpine (3 étages : deps, builder, runner).
sharp nécessite libvips. canvas nécessite cairo, pango, libjpeg, giflib.
Ces packages doivent être installés dans les stages deps ET builder (canvas compile en natif).
Le stage runner n'en a besoin qu'au runtime (sharp + canvas .node natifs déjà compilés).

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/Dockerfile (intégralité)
- abonnement/package.json (vérifier sharp, canvas présents)
- abonnement/docs/migration-lecteur-image.md (section 3.2)

TÂCHE
1. Dans le stage `deps` (après `WORKDIR /app` et avant `COPY package.json`) :
   Ajouter :
   RUN apk add --no-cache \
       vips-dev \
       build-base \
       cairo-dev \
       pango-dev \
       libjpeg-turbo-dev \
       giflib-dev \
       pixman-dev \
       libtool \
       autoconf \
       automake

2. Dans le stage `builder` (après `WORKDIR /app`) :
   Ajouter :
   RUN apk add --no-cache \
       vips-dev \
       build-base \
       cairo-dev \
       pango-dev \
       libjpeg-turbo-dev \
       giflib-dev \
       pixman-dev

3. Dans le stage `runner` (après `WORKDIR /app`) :
   Ajouter :
   RUN apk add --no-cache vips cairo pango libjpeg-turbo giflib pixman

CONTRAINTES
- Ne pas supprimer les packages existants dans le Dockerfile
- Utiliser apk add --no-cache (Alpine standard)
- Les packages dev (-dev) sont nécessaires pour compiler canvas
- Le stage runner utilise les packages runtime (sans -dev)

LIVRABLES
- abonnement/Dockerfile modifié

VALIDATION
- [ ] docker build réussi sans erreur de compilation native
- [ ] npm ls sharp → version installée dans le conteneur
- [ ] npm ls canvas → version installée dans le conteneur
- [ ] Image Docker < 500 MB

INTERDITS
- Changer l'image de base (rester sur node:20-alpine)
- Supprimer des instructions existantes
- Compiler canvas dans le stage runner (packages runtime uniquement)
```

---

## PROMPT 3 — Module client R2 (`lib/r2-client.ts`)

**Fichier à créer** : `abonnement/lib/r2-client.ts`

```
RÔLE
Tu crées un module serveur (server-only) pour interagir avec Cloudflare R2
via l'API S3 compatible.

CONTEXTE
Les images WebP converties seront stockées sur R2 et servies via CloudFront.
Le module expose les opérations : upload, existe?, URL publique, suppression.
La clé R2 suit la structure : editions-images/{editionId}/page-{n}.webp

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/next.config.ts (R2_PUBLIC_URL, R2 remote patterns)
- abonnement/lib/reader-strapi.ts (pattern strapiBaseUrl, strapiApiToken — s'en inspirer)

TÂCHE
Créer lib/r2-client.ts (marqué "server-only") :

Types :
- R2Config = { endpoint: string; accessKeyId: string; secretAccessKey: string; bucket: string; publicUrl: string }

Fonctions :
1. getR2Config(): R2Config
   - Lit les variables d'env R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, NEXT_PUBLIC_R2_PUBLIC_URL
   - Si endpoint ou credentials manquants → throw Error explicite

2. getR2Client(): S3Client
   - Instancie S3Client (singleton)
   - region: "auto", forcePathStyle: true

3. buildR2Key(editionId: string, pageNumber: number): string
   → editions-images/{editionId}/page-{pageNumber}.webp

4. uploadPageToR2(editionId, pageNumber, webpBuffer): Promise<string>
   → PutObjectCommand, ContentType: image/webp, CacheControl: public,max-age=31536000,immutable
   → Retourne l'URL publique

5. pageExistsInR2(editionId, pageNumber): Promise<boolean>
   → HeadObjectCommand

6. getR2PageUrl(editionId, pageNumber): string
   → URL publique sans appel réseau

7. getR2MetadataUrl(editionId): string — idem pour metadata.json
8. uploadMetadataToR2(editionId, metadata): Promise<void>

CONTRAINTES
- Module marqué "server-only"
- UNIQUEMENT @aws-sdk/client-s3 (pas de dépendances supplémentaires)
- Ne pas logger les credentials
- URLs publiques construites avec config.publicUrl

LIVRABLES
- abonnement/lib/r2-client.ts

VALIDATION
- [ ] getR2Config lit correctement les variables d'env
- [ ] buildR2Key produit un chemin valide
- [ ] getR2PageUrl retourne une URL HTTP(S) valide
- [ ] Module compile sans erreur TypeScript

INTERDITS
- Exposer les credentials R2 côté client
- Utiliser aws-sdk v2
- Utiliser fs dans ce module
```

---

## PROMPT 4 — Configuration des variables d'environnement R2

**Fichiers à créer/modifier** : `abonnement/.env.example` (créer si absent)

```
RÔLE
Tu documentes les variables d'environnement R2 nécessaires.

CONTEXTE
Le module r2-client.ts a besoin de 5 variables d'environnement.
Elles doivent être documentées pour le déploiement VPS.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/next.config.ts (validateEnv)
- abonnement/lib/env.ts (si existant)
- abonnement/lib/r2-client.ts (R2Config)
- abonnement/docs/migration-lecteur-image.md (tableau variables env)
- abonnement/Dockerfile (ARG/ENV existants)

TÂCHE
1. Créer ou mettre à jour abonnement/.env.example avec les entrées R2 :
   # Cloudflare R2 (stockage images éditions)
   R2_ENDPOINT=https://<accountid>.r2.cloudflarestorage.com
   R2_ACCESS_KEY_ID=your_r2_access_key_id
   R2_SECRET_ACCESS_KEY=your_r2_secret_access_key
   R2_BUCKET_NAME=ct-editions-images
   NEXT_PUBLIC_R2_PUBLIC_URL=https://pub-xxxxxxxxxxxxxxxxxxx.r2.dev

2. Mettre à jour la validation des variables d'env dans next.config.ts si un validateur existe.

CONTRAINTES
- Commentaires français explicatifs pour chaque variable
- Ne pas inclure de vraies valeurs (exemples génériques uniquement)
- .env.example seulement (pas de .env.production)

LIVRABLES
- abonnement/.env.example mis à jour

VALIDATION
- [ ] Toutes les variables R2 documentées
- [ ] Commentaires compréhensibles
```

---

## PROMPT 5 — Service de conversion PDF avec upload R2

**Fichier à créer** : `abonnement/lib/edition-conversion.ts`

```
RÔLE
Tu crées le service qui convertit un PDF en images WebP et les upload sur R2.

CONTEXTE
Le pdfConversionService du package ImageDocumentReader convertit un buffer PDF
en images WebP via pdfjs-dist + canvas + sharp.
Au lieu de sauvegarder sur disque, on upload directement sur R2.

FICHIERS À LIRE OBLIGATOIREMENT
- packages/image-document-reader/server/pdfConversionService.ts (types, signatures)
- abonnement/lib/r2-client.ts
- abonnement/lib/edition-pdf.ts (resolveEditionPdfUrl)
- abonnement/lib/reader-strapi.ts (fetchEditionRecord)

TÂCHE
Créer lib/edition-conversion.ts (server-only) :

Types :
- EditionImageMetadata = { editionId, totalPages, convertedAt, pdfHash, version, density, quality }
- ConvertEditionOptions = { editionId, pdfUrl, density?, quality?, onProgress? }

Fonctions :
1. getEditionMetadataFromR2(editionId) → EditionImageMetadata | null
2. computePdfHash(pdfBuffer) → string (SHA256 tronqué 16 chars)
3. editionNeedsConversion(editionId, pdfHash) → boolean
4. convertAndUploadEdition(options) → EditionImageMetadata
   - Télécharge PDF, calcule hash
   - Si déjà converti → retourne métadonnées existantes
   - Sinon : convertPdfBuffer → pour chaque page, upload sur R2
   - Upload metadata.json
5. getTotalPagesFromR2(editionId) → number

CONTRAINTES
- JAMAIS de stockage local permanent (tout sur R2)
- Utiliser convertPdfBuffer du package tel quel
- Gérer retry 1x sur erreur upload R2
- Timeout upload 30s max

LIVRABLES
- abonnement/lib/edition-conversion.ts

VALIDATION
- [ ] convertAndUploadEdition convertit un PDF test
- [ ] Images uploadées sur R2
- [ ] metadata.json correct
- [ ] editionNeedsConversion détecte cache valide
```

---

## PROMPT 6 — Route admin de conversion manuelle

**Fichier à créer** : `abonnement/app/api/admin/editions/[id]/convert/route.ts`

```
RÔLE
Tu crées une route admin pour déclencher manuellement la conversion d'une édition.

CONTEXTE
Utile pour recette, débogage, re-conversion après mise à jour d'un PDF.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/api/reader/editions/[id]/route.ts (pattern auth)
- abonnement/lib/edition-conversion.ts
- abonnement/lib/session.ts (getSessionFromRequest)

TÂCHE
Créer POST /api/admin/editions/[id]/convert + GET statut :

1. POST : Vérifier session admin → convertEditionFromStrapi(id) → { ok, totalPages }
2. GET : Vérifier session admin → getEditionMetadataFromR2(id) → { converted, totalPages }

CONTRAINTES
- Admin authentifié requis
- export const dynamic = "force-dynamic"

LIVRABLES
- route.ts supportant GET (status) et POST (trigger)

VALIDATION
- [ ] POST → 200 avec totalPages
- [ ] GET → statut
- [ ] Sans admin → 401
```

---

## PROMPT 7 — Script de migration batch des PDF existants

**Fichier à créer** : `abonnement/scripts/convert-all-editions.mjs`

```
RÔLE
Tu crées le script qui convertit toutes les éditions PDF en images WebP sur R2.

CONTEXTE
Contrainte impérative : à la fin de la migration, TOUS les PDF ont leurs images sur R2.
Aucune conversion à la volée en production. Script idempotent.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/lib/edition-conversion.ts
- abonnement/lib/r2-client.ts
- abonnement/lib/reader-strapi.ts

TÂCHE
Créer scripts/convert-all-editions.mjs :

1. Récupérer toutes les éditions avec PDF (API Strapi, pagination)
2. Traiter par lots de PARALLEL=2
3. Pour chaque édition : convertEditionFromStrapi, log progression
4. Rapport final : succès/échecs

Fonction fetchAllEditionsWithPdf() → éditions avec pdfUrl non null

CONTRAINTES
- Parallélisme MAX 2
- Timeout 5 min par édition
- Si échec → continuer les suivantes
- Idempotent (cache R2)
- Exécutable : node scripts/convert-all-editions.mjs

LIVRABLES
- abonnement/scripts/convert-all-editions.mjs

VALIDATION
- [ ] Le script s'exécute sans erreur
- [ ] 1 édition convertie avec succès
- [ ] 2e exécution : détecte cache
```

---

## PROMPT 8 — API Métadonnées (`/api/reader/editions/[id]/metadata`)

**Fichier à créer** : `abonnement/app/api/reader/editions/[id]/metadata/route.ts`

```
RÔLE
Tu crées l'API qui fournit les métadonnées de l'édition (totalPages, title, subtitle)
en vérifiant les droits d'accès abonné.

CONTEXTE
ImageDocumentReader a besoin de totalPages AVANT d'afficher quoi que ce soit.
Cette API est appelée en premier par le wrapper PDFReader.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/api/reader/editions/[id]/route.ts (pattern auth)
- abonnement/lib/edition-conversion.ts (getTotalPagesFromR2)
- abonnement/lib/reader-strapi.ts (fetchEditionRecord)
- abonnement/lib/reader-access.ts (checkSubscriberReaderAccess)
- abonnement/lib/session.ts

TÂCHE
Créer GET handler :

1. Authentifier abonné (session → 401 sinon)
2. fetchEditionRecord → 404/410 si nécessaire
3. checkSubscriberReaderAccess → 403 si refusé
4. getTotalPagesFromR2(id)
5. Si 0 → déclencher conversion async (fire-and-forget), retourner totalPages: 0
6. Retourner { id, title, subtitle, totalPages, type, date }

CONTRAINTES
- Mêmes vérifications d'accès que la route PDF actuelle
- Si cache R2 absent : NE PAS bloquer, retourner totalPages: 0
- Subtitle = typeLabel ?? type ?? ""
- export const dynamic = "force-dynamic"

LIVRABLES
- route.ts

VALIDATION
- [ ] Abonné autorisé → 200 avec totalPages
- [ ] Non connecté → 401
- [ ] Hors période → 403
- [ ] Édition corbeille → 410
```

---

## PROMPT 9 — API Image par page (`/api/reader/editions/[id]/pages/[page]/image`)

**Fichier à créer** : `abonnement/app/api/reader/editions/[id]/pages/[page]/image/route.ts`

```
RÔLE
Tu crées l'API qui sert les images WebP des pages d'édition, avec vérification d'accès
et conversion à la volée si nécessaire.

CONTEXTE
ImageDocumentReader appelle getPageUrl(pageNumber) pour chaque page.
Cette API vérifie les droits, sert l'image depuis R2 si dispo,
ou convertit à la volée si absente.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/api/reader/editions/[id]/route.ts
- abonnement/lib/edition-conversion.ts
- abonnement/lib/r2-client.ts
- abonnement/lib/reader-strapi.ts
- abonnement/lib/reader-access.ts

TÂCHE
Créer GET handler :

1. Authentifier abonné (session → 401)
2. Valider page number (entier ≥ 1 → 400 sinon)
3. fetchEditionRecord → 404/410
4. checkSubscriberReaderAccess → 403 si refusé
5. pageExistsInR2(id, pageNumber) ?
   → true : REDIRECTION 302 vers getR2PageUrl
   → false : conversion à la volée
6. Conversion : télécharger PDF Strapi → convertPdfBuffer → upload toutes les pages sur R2
   → retourner la page demandée en WebP (Content-Type: image/webp)
7. Anti-concurrence : Set pour éviter conversions multiples sur même édition

CONTRAINTES
- Redirection 302 quand cache R2 hit
- Conversion unique par édition (lock)
- Timeout 60s max
- Content-Type: image/webp
- Cache-Control: public, max-age=31536000, immutable

LIVRABLES
- route.ts

VALIDATION
- [ ] Cache R2 hit → 302 redirection
- [ ] Cache R2 miss → 200 image WebP
- [ ] Content-Type = image/webp
- [ ] Non connecté → 401
- [ ] Page > totalPages → 404
```

---

## PROMPT 10 — API Démo (métadonnées + images)

**Fichiers à créer** :
- `abonnement/app/api/demo/editions/[id]/metadata/route.ts`
- `abonnement/app/api/demo/editions/[id]/pages/[page]/image/route.ts`

```
RÔLE
Tu crées les APIs de lecture démo, version simplifiée avec watermark et limite de pages.

CONTEXTE
La démo publique utilise les mêmes APIs mais sans vérification de session,
avec watermark "APERÇU" et limite de pages gratuites (demoPageLimit).

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/api/reader/editions/[id]/metadata/route.ts
- abonnement/app/api/reader/editions/[id]/pages/[page]/image/route.ts
- abonnement/lib/edition-conversion.ts
- sharp (pour watermark)

TÂCHE
1. GET /api/demo/editions/[id]/metadata :
   - Pas de session → fetchEditionRecord → { id, title, subtitle, totalPages, type, date, demoPageLimit }
   - demoPageLimit = DEMO_PAGE_LIMIT env (défaut 5)

2. GET /api/demo/editions/[id]/pages/[page]/image :
   - page ≤ demoPageLimit → servir normalement (redirection R2 ou conversion)
   - page > demoPageLimit → servir avec watermark "APERÇU" en diagonale via sharp composite
   - Qualité réduite (80) pour pages watermarkées

CONTRAINTES
- Pas de vérification de session
- Watermark opacité 40%
- Mêmes patterns de cache R2 que l'API reader

LIVRABLES
- 2 fichiers route.ts

VALIDATION
- [ ] GET metadata → 200 avec demoPageLimit
- [ ] Page ≤ limite → image normale
- [ ] Page > limite → image avec watermark "APERÇU"
```

---

## PROMPT 11 — Nouveau wrapper lecteur abonné

**Fichiers à créer/modifier** :
- `abonnement/components/pages/old/PDFReader.tsx` (ARCHIVER l'ancien)
- `abonnement/components/pages/user/PDFReader.tsx` (NOUVEAU)

```
RÔLE
Tu remplaces l'ancien PDFReader par un wrapper minimal qui utilise ImageDocumentReader.

CONTEXTE
L'ancien PDFReader (2000 lignes) utilisait react-pdf directement.
Le nouveau est un wrapper fin (~80 lignes) qui fetch /api/reader/editions/{id}/metadata
et rend ImageDocumentReader avec getPageUrl pointant vers /api/reader/editions/{id}/pages/{n}/image.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/components/pages/user/PDFReader.tsx (ANCIEN)
- abonnement/app/(user)/espace-abonne/lecture/[id]/LectureClient.tsx
- packages/image-document-reader/client/ImageDocumentReader.tsx

TÂCHE
1. ARCHIVER : déplacer PDFReader.tsx → components/pages/old/PDFReader.tsx
2. CRÉER le nouveau wrapper avec :
   - fetch /api/reader/editions/{id}/metadata
   - Si totalPages === 0 → poll via fetch page 1, puis re-fetch metadata
   - Rendu ImageDocumentReader avec getPageUrl → /api/reader/editions/{id}/pages/{n}/image
   - Variant "CT" par défaut, "WSL" pour Nyanga
   - Props : { forcedEditionId? } (compatibilité LectureClient)

CONTRAINTES
- NE PAS modifier ImageDocumentReader
- NE PAS modifier LectureClient.tsx
- < 100 lignes
- Aucun import react-pdf

LIVRABLES
- old/PDFReader.tsx (archivé)
- user/PDFReader.tsx (nouveau)

VALIDATION
- [ ] < 100 lignes
- [ ] Aucun import react-pdf
- [ ] forcedEditionId fonctionnel
- [ ] L'ancien est archivé dans old/
```

---

## PROMPT 12 — Nouveau wrapper lecteur démo

**Fichiers à créer/modifier** :
- `abonnement/components/pages/old/PDFReaderDemo.tsx` (ARCHIVER)
- `abonnement/components/pages/public/PDFReaderDemo.tsx` (NOUVEAU)

```
RÔLE
Tu remplaces l'ancien PDFReaderDemo par un wrapper ImageDocumentReader avec APIs démo.

CONTEXTE
Même principe que le wrapper abonné mais URLs /api/demo/... au lieu de /api/reader/...
Pas de credentials, showSubscribeButton après limite.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/components/pages/public/PDFReaderDemo.tsx (ANCIEN)
- abonnement/components/pages/user/PDFReader.tsx (inspiration)
- packages/image-document-reader/client/ImageDocumentReader.tsx

TÂCHE
1. ARCHIVER l'ancien
2. CRÉER nouveau wrapper (~80 lignes) :
   - fetch /api/demo/editions/{id}/metadata
   - Rendu ImageDocumentReader avec getPageUrl → /api/demo/editions/{id}/pages/{n}/image
   - showSubscribeButton={true}, subscribeUrl, subscribeText
   - Props : { editionId }

CONTRAINTES
- Pas d'authentification
- showSubscribeButton toujours true
- < 80 lignes

LIVRABLES
- old/PDFReaderDemo.tsx (archivé)
- public/PDFReaderDemo.tsx (nouveau)

VALIDATION
- [ ] < 80 lignes
- [ ] Aucun import react-pdf
- [ ] Bouton "S'abonner" visible
```

---

## PROMPT 13 — Feature flag et basculement

**Fichiers à modifier** :
- `abonnement/lib/reader-config.ts` (créer)
- `abonnement/app/(user)/espace-abonne/lecture/[id]/LectureClient.tsx`

```
RÔLE
Tu implémentes un feature flag USE_IMAGE_READER pour basculer entre ancien et nouveau
lecteur sans redéploiement.

CONTEXTE
Pour dérisquer le déploiement, on active/désactive avec USE_IMAGE_READER=true/false.
Lecture côté serveur uniquement, code splitting avec next/dynamic.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/app/(user)/espace-abonne/lecture/[id]/LectureClient.tsx
- abonnement/components/pages/user/PDFReader.tsx (nouveau)
- abonnement/components/pages/old/PDFReader.tsx (ancien)

TÂCHE
1. Créer lib/reader-config.ts : export USE_IMAGE_READER = process.env.USE_IMAGE_READER === "true"
2. Modifier LectureClient.tsx :
   - Import dynamique des deux lecteurs via next/dynamic
   - Si USE_IMAGE_READER → NewPDFReader, sinon → OldPDFReader
   - Code splitting : seul le lecteur actif est chargé

CONTRAINTES
- Lecture SERVEUR uniquement
- USE_IMAGE_READER absent → false (ancien lecteur)
- Même interface PdfReaderProps pour les deux
- Import dynamique (pas d'import statique des deux)

LIVRABLES
- lib/reader-config.ts
- LectureClient.tsx modifié

VALIDATION
- [ ] USE_IMAGE_READER=false → ancien lecteur
- [ ] USE_IMAGE_READER=true → nouveau lecteur
- [ ] Basculement sans redéploiement
```

---

## PROMPT 14 — Recette, rollback et documentation finale

**Type** : validation + documentation.

```
RÔLE
Tu exécutes la recette complète et documentes le rollback.

CONTEXTE
Tous les prompts 0–13 exécutés. Recette finale avant mise en production.

FICHIERS À LIRE OBLIGATOIREMENT
- abonnement/docs/migration-lecteur-image.md
- abonnement/docs/prompts-migration-lecteur-image.md
- Rapports de validation prompts précédents

TÂCHE
1. Exécuter 12 scénarios de recette (abonné, démo, mobile, feature flag, rollback)
2. Vérifier métriques : 1re page < 2s, conversion < 90s
3. Documenter procédure de rollback :
   - USE_IMAGE_READER=false → restart container (< 1 min)
   - Restaurer image Docker précédente si nécessaire

LIVRABLE
- Rapport de recette (pass/fail)
- Procédure rollback documentée

VALIDATION
- [ ] ≥ 10/12 scénarios pass
- [ ] Rollback testé
- [ ] Aucune régression

INTERDITS
- Valider sans tester le rollback
- Supprimer les composants archivés
```

---

## Annexe A — Copier-coller rapide (en-tête de session agent)

Coller en début de chaque session :

```
Projet : abonnement/ (Cameroon Tribune — espace abonné)
Mission : migration lecteur PDF → lecteur image selon docs/migration-lecteur-image.md
Prompt en cours : PROMPT [N] — [titre]
Règles : un prompt à la fois, lire fichiers obligatoires, scope minimal,
  NE JAMAIS modifier packages/image-document-reader/,
  stockage R2 (pas VPS), feature flag USE_IMAGE_READER
```

---

## Annexe B — Messages de commit suggérés (si demandés)

| Prompt | Message |
|---|---|
| 0 | `docs(reader): audit baseline migration lecteur image` |
| 1 | `chore(reader): ajouter dépendances sharp canvas aws-sdk R2` |
| 2 | `chore(reader): packages système Alpine pour sharp canvas dans Dockerfile` |
| 3 | `feat(reader): module client R2 (S3-compatible) pour stockage images` |
| 4 | `chore(reader): documentation variables environnement R2` |
| 5 | `feat(reader): service conversion PDF → WebP + upload R2` |
| 6 | `feat(reader): route admin déclenchement conversion édition` |
| 7 | `feat(reader): script batch conversion toutes éditions PDF → R2` |
| 8 | `feat(reader): API metadata édition (totalPages, title) avec fallback conversion` |
| 9 | `feat(reader): API image par page édition (R2 + conversion à la volée)` |
| 10 | `feat(reader): API démo métadonnées + images avec watermark` |
| 11 | `feat(reader): nouveau wrapper lecteur abonné ImageDocumentReader` |
| 12 | `feat(reader): nouveau wrapper lecteur démo ImageDocumentReader` |
| 13 | `feat(reader): feature flag USE_IMAGE_READER pour basculement progressif` |
| 14 | `docs(reader): recette migration lecteur image + rollback` |

---

## Annexe C — Dépannage agent (anti-hallucination)

| Erreur fréquente | Correction |
|---|---|
| Modifier `ImageDocumentReader.tsx` | INTERDIT — le package est consommé tel quel. Adapter les wrappers et APIs |
| Sauvegarder les images sur disque VPS | INTERDIT — tout doit aller sur R2. `/tmp` accepté pour fichiers temporaires uniquement |
| Importer `r2-client.ts` dans un composant client | INTERDIT — `r2-client.ts` est "server-only" |
| Oublier credentials R2 dans .env | Vérifier R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME |
| Servir les images sans vérifier l'accès abonné | Les APIs `/api/reader/...` doivent TOUJOURS vérifier la session + checkSubscriberReaderAccess |
| Utiliser fs pour le stockage final | Remplacer par `uploadPageToR2()` |
| Casser l'ancien lecteur avant validation | Le feature flag permet le rollback instantané — ne pas supprimer l'ancien code |
| Oublier le cache R2 dans la conversion à la volée | Toujours vérifier `pageExistsInR2()` avant de convertir |
| Hardcoder l'URL R2 | Toujours utiliser `getR2PageUrl()` qui lit la config depuis les variables d'env |

---

*Fin du fichier — version 1.0*
