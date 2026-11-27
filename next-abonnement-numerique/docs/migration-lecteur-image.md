# Cahier des Charges — Migration vers le Lecteur Image-Document (Abonnement)

> **Version :** 2.0 — Plan de migration robuste et complet  
> **Date :** 22 juin 2026  
> **Cible :** Projet `abonnement` en production (VPS Hostinger, Docker)  
> **Contrainte impérative :** Le nouveau lecteur `ImageDocumentReader` **ne doit être modifié ni visuellement ni fonctionnellement**. Il est consommé tel quel comme package portable.

---

## Table des matières

1. [État des lieux](#1-état-des-lieux)
2. [Analyse de l'architecture cible](#2-analyse-de-larchitecture-cible)
3. [Prérequis techniques (infrastructure)](#3-prérequis-techniques-infrastructure)
4. [Plan de migration des données — Batch processing des PDF existants](#4-plan-de-migration-des-données--batch-processing-des-pdf-existants)
5. [Migration technologique — Implémentation du code](#5-migration-technologique--implémentation-du-code)
6. [Stratégie de déploiement et basculement](#6-stratégie-de-déploiement-et-basculement)
7. [Plan de rollback](#7-plan-de-rollback)
8. [Checklist de validation](#8-checklist-de-validation)
9. [Suivi post-migration](#9-suivi-post-migration)

---

## 1. État des lieux

### 1.1 Architecture actuelle

| Composant | Fichier | Rôle |
|---|---|---|
| API Edition | `app/api/reader/editions/[id]/route.ts` | Authentifie l'abonné, vérifie les droits d'accès, proxy le flux PDF depuis Strapi |
| API Grant | `app/api/reader/editions/[id]/grant/route.ts` | Émet un cookie de session temporaire pour l'accès lecteur |
| API Audio | `app/api/reader/editions/[id]/audio/route.ts` | Génère un flux audio TTS |
| API TOC | `app/api/reader/editions/[id]/toc/route.ts` | Fournit la table des matières |
| API Search | `app/api/reader/search/route.ts` | Recherche plein texte |
| Lecteur User | `components/pages/user/PDFReader.tsx` | Affiche le PDF avec `react-pdf` (`<Document>` + `<Page>`) |
| Lecteur Demo | `components/pages/public/PDFReaderDemo.tsx` | Version démo avec watermark et limite de pages |
| Client Lecture | `app/(user)/espace-abonne/lecture/[id]/LectureClient.tsx` | Passe `forcedEditionId` au composant `PDFReader` |
| Librairie PDF | `lib/edition-pdf.ts` | Résout les URLs PDF depuis le record Strapi |
| Strapi Reader | `lib/reader-strapi.ts` | Client Strapi avec cache, progressive fallback |
| pdfjs Client | `lib/pdfjs-client.ts` | Configure le worker pdf.js pour `react-pdf` |
| pdfjs Server | `lib/pdfjs-server.ts` | Options pdf.js pour le rendu serveur |

### 1.2 Flux actuel de lecture d'une édition

```
Abonné → /espace-abonne/lecture/[id]
    → LectureClient.tsx → PDFReader.tsx
        → react-pdf charge le PDF via api/reader/editions/[id]
            → vérification session + droits d'accès
            → proxy du PDF depuis Strapi
            → rendu vectoriel dans le navigateur
```

### 1.3 Nouveau package

| Fichier | Rôle |
|---|---|
| `packages/image-document-reader/client/ImageDocumentReader.tsx` | Composant React autonome (~1045 lignes). Reçoit `totalPages`, `getPageUrl(pageNumber)`, `storageId`, `title`, `subtitle`. Gère zoom, flip 3D, thumbnails, mode livre/continu, touch gestures, plein écran. |
| `packages/image-document-reader/server/pdfConversionService.ts` | Service Node.js : convertit un buffer PDF en images WebP page par page via `pdfjs-dist` + `canvas` + `sharp`. Expose `convertPdfBuffer()` et `convertPdfToImages()`. |

**Interface du lecteur (immuable) :**

```typescript
interface ImageDocumentReaderProps {
  totalPages: number;              // Nombre total de pages
  title: string;                   // Titre de l'édition
  subtitle: string;                // Sous-titre
  getPageUrl: (pageNumber: number) => string;  // Fonction retournant l'URL de l'image
  storageId: string;               // ID unique pour local-storage (reprise de lecture)
  variant?: "CT" | "WSL";          // Thème visuel
  initialPage?: number;            // Page de départ
  onPageChange?: (page: number) => void;
  showSubscribeButton?: boolean;
  subscribeUrl?: string;
  subscribeText?: string;
}
```

---

## 2. Analyse de l'architecture cible

### 2.1 Flux cible de lecture

```
Abonné → /espace-abonne/lecture/[id]
    → LectureClient.tsx → PDFReader.tsx (nouveau wrapper)
        → Appel API /api/reader/editions/[id]/metadata → { totalPages, title, subtitle }
        → Affichage ImageDocumentReader avec getPageUrl = /api/reader/editions/[id]/pages/{n}/image
            → vérification session + droits d'accès (identiques à l'API actuelle)
            → sert l'image WebP depuis le cache disque
            → si absente, conversion à la volée depuis le PDF original
```

### 2.2 Structure de stockage

```
/opt/ct/storage/editions-images/
  {editionId}/
    metadata.json        → { totalPages, convertedAt, pdfHash, version }
    page-1.webp
    page-2.webp
    ...
    page-N.webp
```

### 2.3 Nouvelles APIs à créer

| Route | Méthode | Rôle | Authentification |
|---|---|---|---|
| `/api/reader/editions/[id]/metadata` | GET | Retourne `{ title, subtitle, totalPages, type }` | Session abonné |
| `/api/reader/editions/[id]/pages/[page]/image` | GET | Sert une image WebP (cache ou conversion à la volée) | Session abonné |
| `/api/demo/editions/[id]/metadata` | GET | Métadonnées pour le lecteur démo | Aucune |
| `/api/demo/editions/[id]/pages/[page]/image` | GET | Image pour le lecteur démo (watermark, limite pages) | Aucune |
| `/api/admin/editions/[id]/convert` | POST | Déclenche la conversion d'une édition (admin uniquement) | Session admin |
| `/api/admin/editions/[id]/conversion-status` | GET | Statut de conversion d'une édition | Session admin |

---

## 3. Prérequis techniques (infrastructure)

### 3.1 Dépendances npm à ajouter

```json
{
  "sharp": "^0.33.0",
  "canvas": "^2.11.0"
}
```

> **Note :** `pdfjs-dist` v5.4.296 est déjà installé. Le `pdfConversionService.ts` utilise cependant le chemin legacy `pdfjs-dist/legacy/build/pdf.js`. Il faudra **adapter l'import pour la v5** (voir §3.4).

### 3.2 Mise à jour du Dockerfile

Le `Dockerfile` actuel utilise `node:20-alpine`. Les packages `sharp` et `canvas` nécessitent des dépendances système natives.

**Modifications à apporter au `Dockerfile` :**

```dockerfile
# ── Stage 1: deps ──────────────────────────────────────────────────────────────
FROM node:20-alpine AS deps
WORKDIR /app

# Dépendances natives pour sharp (libvips) et canvas (cairo, pango, jpeg, gif)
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

COPY package.json package-lock.json* ./
COPY scripts/ ./scripts/
RUN npm ci --legacy-peer-deps

# ── Stage 2: builder ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

# Mêmes dépendances natives nécessaires pour le build (canvas compile en native)
RUN apk add --no-cache \
    vips-dev \
    build-base \
    cairo-dev \
    pango-dev \
    libjpeg-turbo-dev \
    giflib-dev \
    pixman-dev

COPY --from=deps /app/node_modules ./node_modules
COPY . .
# ... reste inchangé ...
```

### 3.3 Volume Docker pour le stockage des images

Ajouter au `docker-compose.yml` (service `nextjs`) :

```yaml
services:
  nextjs:
    # ... existant ...
    volumes:
      - edition_images:/app/storage/editions-images

volumes:
  edition_images:
```

### 3.4 Compatibilité pdfjs-dist v5

Le `pdfConversionService.ts` utilise actuellement :

```typescript
const requireModule = createRequire(import.meta.url);
const pdfjsLib = requireModule("pdfjs-dist/legacy/build/pdf.js");
```

**Problème :** `pdfjs-dist` v5 ne distribue plus le chemin `legacy/build/pdf.js`.

**Solution :** Adapter l'import pour la v5 en utilisant l'API ESM directe :

```typescript
// Remplacer par :
import * as pdfjsLib from "pdfjs-dist";
// ou pour le build legacy :
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
```

**Alternative :** Downgrader à `pdfjs-dist@4.10.38` si l'adaptation ESM s'avère trop complexe.

**Décision :** À valider lors du développement. L'approche recommandée est l'adaptation ESM v5 pour rester cohérent avec le reste du projet.

### 3.5 Dimensionnement disque

| Donnée | Estimation |
|---|---|
| Taille par page WebP (qualité 92, densité 180 DPI) | 300–500 Ko |
| Taille par édition (24 pages) | ~10 Mo |
| Estimation pour 500 éditions historiques | ~5 Go |
| Marge de sécurité (×3, éditions futures) | ~15 Go |

**Recommandation :** Prévoir 20 Go minimum pour le volume `edition_images`.

---

## 4. Plan de migration des données — Batch processing des PDF existants

> **Objectif :** À la fin de cette phase, **tous les PDF existants ont leurs images WebP déjà converties en cache**. Aucune conversion à la volée ne sera nécessaire pour les éditions historiques.

### 4.1 Script de conversion batch

Un script Node.js sera créé : `scripts/convert-all-editions.mjs`

**Fonctionnement :**

1. Se connecte à l'API Strapi (strapi-abonnement-numerique) avec le token admin
2. Récupère la liste complète de toutes les éditions ayant un PDF (filtre `filters[pdfUrl][$notNull]`)
3. Pour chaque édition :
   - Vérifie si le cache existe déjà (`/app/storage/editions-images/{id}/metadata.json`)
   - Si absent ou hash PDF différent : télécharge le PDF, convertit en WebP, sauvegarde
   - Si présent : vérifie l'intégrité (toutes les pages présentes), re-convertit si nécessaire
4. Logs détaillés avec progression, temps par édition, erreurs
5. Rapport final : `N` éditions traitées, `M` succès, `K` échecs

**Commande d'exécution :**

```bash
# En local (dev)
node scripts/convert-all-editions.mjs

# Sur le VPS (dans le conteneur)
docker exec ct-nextjs-1 node scripts/convert-all-editions.mjs
```

**Caractéristiques du script :**

- **Parallélisme contrôlé :** Traitement de 2 éditions en parallèle maximum (évite de saturer le CPU/RAM du VPS)
- **Reprise sur erreur :** Sauvegarde la progression dans un fichier `conversion-progress.json` pour pouvoir reprendre après un crash
- **Timeout par édition :** 5 minutes max par édition (au-delà, l'édition est marquée comme échouée)
- **Validation d'intégrité :** Après conversion, vérifie que le nombre de pages correspond

### 4.2 Script de conversion — Code (pseudo-structure)

```javascript
// scripts/convert-all-editions.mjs
import { fetchEditionList, downloadEditionPdf } from "../lib/edition-batch";
import { convertPdfToImages } from "../packages/image-document-reader/server/pdfConversionService";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const STORAGE_ROOT = process.env.PRIVATE_STORAGE_ROOT ?? path.join(process.cwd(), "storage");
const IMAGES_DIR = path.join(STORAGE_ROOT, "editions-images");
const PROGRESS_FILE = path.join(STORAGE_ROOT, "conversion-progress.json");
const MAX_PARALLEL = 2;
const EDITION_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

async function computePdfHash(pdfPath) {
  const buffer = await fs.promises.readFile(pdfPath);
  return crypto.createHash("sha256").update(buffer).digest("hex").slice(0, 16);
}

async function convertEdition(edition, strapiToken) {
  const editionDir = path.join(IMAGES_DIR, edition.documentId);
  const metadataPath = path.join(editionDir, "metadata.json");

  // 1. Télécharger le PDF
  const pdfPath = await downloadEditionPdf(edition, strapiToken);

  // 2. Calculer le hash du PDF
  const pdfHash = await computePdfHash(pdfPath);

  // 3. Vérifier si le cache est valide
  if (fs.existsSync(metadataPath)) {
    const meta = JSON.parse(await fs.promises.readFile(metadataPath, "utf-8"));
    if (meta.pdfHash === pdfHash) {
      // Vérifier que toutes les pages existent
      const allPagesExist = Array.from(
        { length: meta.totalPages },
        (_, i) => fs.existsSync(path.join(editionDir, `page-${i + 1}.webp`))
      ).every(Boolean);
      if (allPagesExist) {
        console.log(`  ✓ ${edition.documentId} : cache valide (${meta.totalPages} pages)`);
        return { status: "cached", pages: meta.totalPages };
      }
    }
  }

  // 4. Convertir
  console.log(`  ⟳ ${edition.documentId} : conversion en cours...`);
  await fs.promises.mkdir(editionDir, { recursive: true });

  const result = await convertPdfToImages({
    pdfPath,
    outputDir: editionDir,
    filenamePrefix: "page-",
    density: 180,
    quality: 92,
  });

  // 5. Sauvegarder les métadonnées
  await fs.promises.writeFile(metadataPath, JSON.stringify({
    totalPages: result.pageCount,
    convertedAt: new Date().toISOString(),
    pdfHash,
    version: 1,
    density: 180,
    quality: 92,
  }));

  console.log(`  ✓ ${edition.documentId} : ${result.pageCount} pages converties`);
  return { status: "converted", pages: result.pageCount };
}

async function main() {
  console.log("=== Conversion batch des éditions PDF ===\n");

  // Charger la progression précédente
  let progress = { completed: [], failed: [], lastIndex: 0 };
  if (fs.existsSync(PROGRESS_FILE)) {
    progress = JSON.parse(await fs.promises.readFile(PROGRESS_FILE, "utf-8"));
    console.log(`Reprise après ${progress.completed.length} succès, ${progress.failed.length} échecs`);
  }

  // Récupérer toutes les éditions
  const editions = await fetchEditionList();
  console.log(`${editions.length} éditions trouvées\n`);

  const pending = editions.slice(progress.lastIndex);
  const results = { success: 0, cached: 0, failed: 0, errors: [] };

  // Traitement par lots de MAX_PARALLEL
  for (let i = 0; i < pending.length; i += MAX_PARALLEL) {
    const batch = pending.slice(i, i + MAX_PARALLEL);
    const batchResults = await Promise.allSettled(
      batch.map(edition =>
        Promise.race([
          convertEdition(edition),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error("Timeout")), EDITION_TIMEOUT_MS)
          ),
        ])
      )
    );

    for (const [j, result] of batchResults.entries()) {
      const edition = batch[j];
      if (result.status === "fulfilled") {
        if (result.value.status === "cached") results.cached++;
        else results.success++;
        progress.completed.push(edition.documentId);
      } else {
        results.failed++;
        results.errors.push({ editionId: edition.documentId, error: result.reason?.message });
        progress.failed.push(edition.documentId);
      }
    }

    progress.lastIndex += batch.length;
    await fs.promises.writeFile(PROGRESS_FILE, JSON.stringify(progress, null, 2));
  }

  console.log(`\n=== Rapport final ===`);
  console.log(`Succès : ${results.success}`);
  console.log(`Cache valide : ${results.cached}`);
  console.log(`Échecs : ${results.failed}`);
  if (results.errors.length > 0) {
    console.log(`\nErreurs :`);
    results.errors.forEach(e => console.log(`  - ${e.editionId} : ${e.error}`));
  }
}

main().catch(console.error);
```

### 4.3 Fonctions batch utilitaires (`lib/edition-batch.ts`)

```typescript
// lib/edition-batch.ts
import "server-only";

const STRAPI_URL = process.env.STRAPI_URL ?? "http://localhost:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";

export async function fetchEditionList(): Promise<Array<{ documentId: string; pdfUrl: string; title: string }>> {
  const editions: any[] = [];
  let page = 1;

  while (true) {
    const params = new URLSearchParams({
      "pagination[page]": String(page),
      "pagination[pageSize]": "50",
      "publicationState": "preview",
      "fields[0]": "documentId",
      "fields[1]": "title",
      "fields[2]": "pdfUrl",
      "fields[3]": "pdf",
      "filters[pdfUrl][$notNull]": "true",
    });

    const res = await fetch(`${STRAPI_URL}/api/editions?${params}`, {
      headers: { Authorization: `Bearer ${STRAPI_TOKEN}` },
    });

    if (!res.ok) break;
    const json = await res.json();
    const data = json?.data ?? [];
    editions.push(...data);

    const pagination = json?.meta?.pagination;
    if (!pagination || page >= pagination.pageCount) break;
    page++;
  }

  return editions.map((e: any) => ({
    documentId: e.documentId,
    pdfUrl: e.pdfUrl,
    title: e.title,
  }));
}

export async function downloadEditionPdf(
  edition: { documentId: string; pdfUrl: string },
  strapiToken?: string
): Promise<string> {
  const fs = await import("fs/promises");
  const path = await import("path");
  const os = await import("os");

  const tmpDir = path.join(os.tmpdir(), "edition-pdf-batch");
  await fs.mkdir(tmpDir, { recursive: true });
  const destPath = path.join(tmpDir, `${edition.documentId}.pdf`);

  // Vérifier si déjà téléchargé
  try { await fs.access(destPath); return destPath; } catch {}

  const url = edition.pdfUrl.startsWith("http")
    ? edition.pdfUrl
    : `${STRAPI_URL}${edition.pdfUrl}`;

  const res = await fetch(url, {
    headers: strapiToken ? { Authorization: `Bearer ${strapiToken}` } : {},
  });

  if (!res.ok) throw new Error(`Téléchargement échoué : HTTP ${res.status}`);

  const buffer = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(destPath, buffer);
  return destPath;
}
```

### 4.4 Exécution du batch sur le VPS

```bash
# 1. Se connecter au VPS
ssh root@srv1603650.hstgr.cloud

# 2. Copier le script dans le conteneur (si pas déjà présent via le build)
docker cp scripts/convert-all-editions.mjs ct-nextjs-1:/app/scripts/

# 3. Exécuter le batch
docker exec ct-nextjs-1 node /app/scripts/convert-all-editions.mjs

# 4. Surveiller les logs
docker logs -f ct-nextjs-1 | grep "convert"
```

**Durée estimée :**
- Pour 200 éditions × 24 pages × 2 éditions en parallèle ≈ **30-60 minutes** sur le VPS
- Le script est **idempotent** — peut être relancé sans risque

---

## 5. Migration technologique — Implémentation du code

### 5.1 Étape 1 : Copie du package ImageDocumentReader

```bash
cp -r "c:\app\cameroun tribune\temp-ct\Journal-main\src\packages\image-document-reader" \
      "c:\app\cameroun tribune\next-abonnement-numerique\packages\image-document-reader"
```

**Fichiers copiés :**
- `packages/image-document-reader/client/ImageDocumentReader.tsx`
- `packages/image-document-reader/server/pdfConversionService.ts`

> ⚠️ **Ne pas modifier ces fichiers.** Toute adaptation nécessaire se fait dans les wrappers et les API routes.

### 5.2 Étape 2 : Adaptation de `pdfConversionService.ts` pour pdfjs-dist v5

Modifier l'import dans le fichier copié :

```typescript
// AVANT (incompatible v5)
const requireModule = createRequire(import.meta.url);
const pdfjsLib = requireModule("pdfjs-dist/legacy/build/pdf.js");

// APRÈS (compatible v5)
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
```

Supprimer également `import { createRequire } from "module";` s'il n'est plus utilisé.

### 5.3 Étape 3 : Installation des dépendances

```bash
cd "c:\app\cameroun tribune\abonnement"
npm install sharp canvas
```

### 5.4 Étape 4 : Mise à jour du Dockerfile

Appliquer les modifications décrites au §3.2.

### 5.5 Étape 5 : Création des nouvelles APIs

#### 5.5.1 API Métadonnées — `app/api/reader/editions/[id]/metadata/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";
import { fetchEditionRecord } from "@/lib/reader-strapi";
import { checkSubscriberReaderAccess } from "@/lib/reader-access";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session || session.accountType !== "subscriber") {
      return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
    }

    const { id } = await params;
    const edition = await fetchEditionRecord(id, {
      fields: ["documentId", "title", "date", "type", "typeLabel", "pageCount", "deletedAt", "pdfUrl", "pdf"],
    });

    if (!edition) return NextResponse.json({ error: "Édition introuvable." }, { status: 404 });
    if (edition.deletedAt) return NextResponse.json({ error: "Édition retirée." }, { status: 410 });

    const accessCheck = await checkSubscriberReaderAccess(session.userId, edition);
    if (!accessCheck.allowed) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    // Lire le cache pour obtenir le nombre réel de pages converties
    const path = await import("path");
    const fs = await import("fs/promises");
    const storageRoot = process.env.PRIVATE_STORAGE_ROOT ?? path.join(process.cwd(), "storage");
    const metadataPath = path.join(storageRoot, "editions-images", id, "metadata.json");

    let totalPages = 0;
    try {
      const metaRaw = await fs.readFile(metadataPath, "utf-8");
      const meta = JSON.parse(metaRaw);
      totalPages = meta.totalPages ?? 0;
    } catch {
      // Cache non disponible — retourner 0 (le lecteur affichera l'écran de chargement)
      totalPages = 0;
    }

    return NextResponse.json({
      id: edition.documentId,
      title: String(edition.title ?? ""),
      subtitle: String(edition.typeLabel ?? edition.type ?? ""),
      totalPages,
      type: String(edition.type ?? ""),
      date: String(edition.date ?? ""),
    });
  } catch (error) {
    console.error("[reader/metadata]", error);
    return NextResponse.json({ error: "Erreur serveur." }, { status: 500 });
  }
}
```

#### 5.5.2 API Image par page — `app/api/reader/editions/[id]/pages/[page]/image/route.ts`

```typescript
import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";
import { fetchEditionRecord } from "@/lib/reader-strapi";
import { checkSubscriberReaderAccess } from "@/lib/reader-access";
import { resolveEditionPdfUrl } from "@/lib/edition-pdf";
import { strapiBaseUrl } from "@/lib/reader-strapi";
import { convertPdfBuffer } from "@/packages/image-document-reader/server/pdfConversionService";
import path from "path";
import fs from "fs";
import fsp from "fs/promises";

export const dynamic = "force-dynamic";

const STORAGE_ROOT = process.env.PRIVATE_STORAGE_ROOT ?? path.join(process.cwd(), "storage");
const IMAGES_DIR = path.join(STORAGE_ROOT, "editions-images");

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; page: string }> }
) {
  try {
    // 1. Authentification
    const session = await getSessionFromRequest(request);
    if (!session || session.accountType !== "subscriber") {
      return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
    }

    const { id, page } = await params;
    const pageNumber = parseInt(page, 10);
    if (isNaN(pageNumber) || pageNumber < 1) {
      return NextResponse.json({ error: "Numéro de page invalide." }, { status: 400 });
    }

    // 2. Vérifier les droits d'accès
    const edition = await fetchEditionRecord(id, {
      fields: ["documentId", "deletedAt", "pdfUrl", "pdf", "pageCount"],
    });

    if (!edition) return NextResponse.json({ error: "Édition introuvable." }, { status: 404 });
    if (edition.deletedAt) return NextResponse.json({ error: "Édition retirée." }, { status: 410 });

    const accessCheck = await checkSubscriberReaderAccess(session.userId, edition);
    if (!accessCheck.allowed) {
      return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
    }

    // 3. Servir depuis le cache si disponible
    const editionDir = path.join(IMAGES_DIR, id);
    const imagePath = path.join(editionDir, `page-${pageNumber}.webp`);

    if (fs.existsSync(imagePath)) {
      const buffer = await fsp.readFile(imagePath);
      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public, max-age=86400, immutable",
          "Content-Length": String(buffer.length),
        },
      });
    }

    // 4. Cache miss — conversion à la volée
    const pdfUrl = resolveEditionPdfUrl(edition, strapiBaseUrl);
    if (!pdfUrl) {
      return NextResponse.json({ error: "Aucun PDF rattaché à cette édition." }, { status: 404 });
    }

    // Télécharger le PDF
    const pdfRes = await fetch(pdfUrl, { cache: "no-store" });
    if (!pdfRes.ok) {
      return NextResponse.json({ error: "PDF source indisponible." }, { status: 502 });
    }

    const pdfBuffer = Buffer.from(await pdfRes.arrayBuffer());

    // Convertir la page demandée (et les pages adjacentes pour préchargement)
    await fsp.mkdir(editionDir, { recursive: true });

    let pageBuffer: Buffer | null = null;

    await convertPdfBuffer(pdfBuffer, {
      density: 180,
      quality: 92,
      onPageConverted: async (convertedPage, webpBuffer) => {
        const outPath = path.join(editionDir, `page-${convertedPage}.webp`);
        await fsp.writeFile(outPath, webpBuffer);
        if (convertedPage === pageNumber) {
          pageBuffer = webpBuffer;
        }
      },
    });

    if (!pageBuffer) {
      return NextResponse.json({ error: "Page introuvable dans le PDF." }, { status: 404 });
    }

    return new NextResponse(pageBuffer, {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=86400, immutable",
        "Content-Length": String(pageBuffer.length),
      },
    });
  } catch (error) {
    console.error("[reader/page-image]", error);
    return NextResponse.json({ error: "Erreur lors de la génération de l'image." }, { status: 500 });
  }
}
```

#### 5.5.3 API Démo Métadonnées — `app/api/demo/editions/[id]/metadata/route.ts`

Même logique que l'API reader mais sans vérification de session. La limite de pages est gérée côté client via `showSubscribeButton`.

#### 5.5.4 API Démo Image — `app/api/demo/editions/[id]/pages/[page]/image/route.ts`

Version simplifiée de l'API image, avec watermark appliqué sur les pages au-delà de la limite démo.

### 5.6 Étape 6 : Nouveaux wrappers composants

#### 5.6.1 Archivage des anciens lecteurs

```bash
cd "c:\app\cameroun tribune\abonnement"
mkdir -p components/pages/old
mv components/pages/user/PDFReader.tsx components/pages/old/PDFReader.tsx
mv components/pages/public/PDFReaderDemo.tsx components/pages/old/PDFReaderDemo.tsx
```

#### 5.6.2 Nouveau wrapper User — `components/pages/user/PDFReader.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import { ImageDocumentReader } from "@/packages/image-document-reader/client/ImageDocumentReader";
import { useApp } from "@/contexts/AppContext";

interface PdfReaderProps {
  forcedEditionId?: string;
}

export default function PDFReader({ forcedEditionId }: PdfReaderProps) {
  const [metadata, setMetadata] = useState<{
    title: string;
    subtitle: string;
    totalPages: number;
  } | null>(null);
  const [error, setError] = useState("");
  const { readingEdition } = useApp();

  const editionId = forcedEditionId ?? readingEdition;

  useEffect(() => {
    if (!editionId) return;

    fetch(`/api/reader/editions/${editionId}/metadata`, { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `Erreur ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data.totalPages === 0) {
          // Lancer la conversion automatiquement
          return fetch(`/api/reader/editions/${editionId}/pages/1/image`, { credentials: "include" })
            .then(async (imgRes) => {
              if (!imgRes.ok) throw new Error("Conversion échouée");
              // Re-fetch metadata après conversion
              const metaRes = await fetch(`/api/reader/editions/${editionId}/metadata`, { credentials: "include" });
              return metaRes.json();
            });
        }
        return data;
      })
      .then(setMetadata)
      .catch((err) => setError(err.message));
  }, [editionId]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  if (!metadata || metadata.totalPages === 0) {
    return (
      <ImageDocumentReader
        totalPages={0}
        title="Chargement..."
        subtitle=""
        getPageUrl={() => ""}
        storageId={editionId ?? "unknown"}
        variant="CT"
      />
    );
  }

  return (
    <ImageDocumentReader
      totalPages={metadata.totalPages}
      title={metadata.title}
      subtitle={metadata.subtitle}
      getPageUrl={(pageNumber) => `/api/reader/editions/${editionId}/pages/${pageNumber}/image`}
      storageId={editionId ?? "unknown"}
      variant="CT"
    />
  );
}
```

#### 5.6.3 Nouveau wrapper Demo — `components/pages/public/PDFReaderDemo.tsx`

Même structure que le wrapper User mais pointe vers les APIs `/api/demo/...` et ajoute `showSubscribeButton={true}` après la limite de pages démo.

### 5.7 Étape 7 : Hook de conversion automatique

Pour éviter que le premier abonné n'attende la conversion complète, on peut déclencher la conversion dès l'accès à la page de métadonnées :

```typescript
// Dans l'API metadata, après avoir vérifié les droits :
if (totalPages === 0) {
  // Déclencher la conversion en arrière-plan (fire-and-forget)
  fetch(`${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/api/reader/editions/${id}/pages/1/image`, {
    headers: { Cookie: request.headers.get("cookie") ?? "" },
  }).catch(() => {});
}
```

---

## 6. Stratégie de déploiement et basculement

### 6.1 Ordre des opérations

| Ordre | Étape | Environnement | Risque |
|---|---|---|---|
| 1 | Mise à jour `package.json` (sharp, canvas) | Local → VPS | Faible |
| 2 | Mise à jour `Dockerfile` (dépendances natives) | Local → VPS | Moyen |
| 3 | Copie du package `ImageDocumentReader` | Local → VPS | Faible |
| 4 | Adaptation `pdfjs-dist` v5 dans `pdfConversionService` | Local | Faible |
| 5 | Création des nouvelles APIs (metadata, image) | Local → VPS | Faible |
| 6 | Création des nouveaux wrappers composants | Local → VPS | Faible |
| 7 | Build et déploiement sur le VPS | VPS | Moyen |
| 8 | **Exécution du batch de conversion des PDF existants** | VPS | Élevé |
| 9 | Vérification du cache (toutes les pages présentes) | VPS | Faible |
| 10 | Basculement des composants (ancien → nouveau) | VPS | Critique |
| 11 | Tests de validation | VPS | Faible |

### 6.2 Stratégie de basculement progressif

Pour minimiser les risques, on peut utiliser un **feature flag** :

```typescript
// lib/reader-config.ts
export const USE_IMAGE_READER = process.env.USE_IMAGE_READER === "true";
```

Dans `LectureClient.tsx` :

```typescript
import { USE_IMAGE_READER } from "@/lib/reader-config";

// ...
if (USE_IMAGE_READER) {
  return <PDFReaderV2 forcedEditionId={editionId} />;
}
return <PDFReader forcedEditionId={editionId} />;
```

Cela permet de basculer instantanément en changeant une variable d'environnement dans `docker-compose.yml` :

```yaml
environment:
  USE_IMAGE_READER: "true"   # ← bascule ici
```

### 6.3 Déploiement

```bash
# Build sans cache
docker build --no-cache -t nextjs-abonnement:latest \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud .

# Redémarrage
docker compose stop nextjs
docker compose rm -f nextjs
docker compose up -d nextjs
```

---

## 7. Plan de rollback

### 7.1 Rollback immédiat (< 2 minutes)

Si le nouveau lecteur pose problème en production :

```bash
# 1. Désactiver le feature flag
# Dans docker-compose.yml : USE_IMAGE_READER: "false"
docker compose up -d nextjs

# 2. Si le problème persiste, restaurer l'image Docker précédente
docker tag nextjs-abonnement:previous nextjs-abonnement:latest
docker compose stop nextjs && docker compose rm -f nextjs && docker compose up -d nextjs
```

### 7.2 Points de restauration

- **Image Docker :** Toujours garder l'image précédente taggée `nextjs-abonnement:previous` avant de déployer
- **Code source :** Un commit git marque l'état stable avant migration (`git tag pre-image-reader-migration`)
- **Composants archivés :** `components/pages/old/PDFReader.tsx` et `PDFReaderDemo.tsx` restent disponibles

---

## 8. Checklist de validation

### 8.1 Pré-migration

- [ ] `sharp` et `canvas` installés dans `package.json`
- [ ] `Dockerfile` mis à jour avec dépendances natives Alpine
- [ ] Package `ImageDocumentReader` copié sans modification
- [ ] `pdfConversionService` adapté pour `pdfjs-dist` v5
- [ ] Build Next.js réussi en local (`npm run build`)
- [ ] APIs metadata et image fonctionnelles en local
- [ ] Nouveaux wrappers composants fonctionnels en local
- [ ] Volume `edition_images` configuré dans `docker-compose.yml`

### 8.2 Migration des données

- [ ] Script `convert-all-editions.mjs` testé localement sur 1 édition
- [ ] Script exécuté sur le VPS avec succès
- [ ] Rapport de conversion : tous les PDF historiques convertis
- [ ] Vérification : chaque dossier d'édition contient `metadata.json` + `page-N.webp`
- [ ] Vérification intégrité : `metadata.json` contient `pdfHash`, `totalPages`, `convertedAt`
- [ ] Aucun fichier PDF temporaire laissé dans `/tmp`

### 8.3 Post-migration

- [ ] Feature flag `USE_IMAGE_READER` activé
- [ ] Page `/espace-abonne/lecture/[id]` fonctionnelle (abonné authentifié)
- [ ] Page démo fonctionnelle
- [ ] Zoom, flip 3D, thumbnails, mode livre/continu fonctionnels
- [ ] Reprise de lecture (localStorage) fonctionnelle
- [ ] Plein écran fonctionnel
- [ ] Touch gestures fonctionnels sur mobile
- [ ] Temps de chargement première page < 2 secondes (cache hit)
- [ ] Aucune erreur 404 sur les images de page
- [ ] Aucune erreur 500 dans les logs
- [ ] Les anciens lecteurs (`components/pages/old/`) sont archivés mais préservés
- [ ] Les APIs legacy (`audio`, `toc`, `search`, `content`) ne sont pas impactées

---

## 9. Suivi post-migration

### 9.1 Métriques à surveiller

| Métrique | Outil | Seuil d'alerte |
|---|---|---|
| Temps de réponse API `/pages/{n}/image` | Logs Next.js | > 500ms en cache, > 5s en conversion |
| Taux d'erreur 5xx | `docker logs ct-nextjs-1` | > 1% des requêtes |
| Espace disque `/opt/ct/storage/editions-images` | `df -h` | > 80% du volume |
| Mémoire conteneur `ct-nextjs-1` | `docker stats` | > 512 MB |

### 9.2 Maintenance continue

- **Nouvelles éditions :** La conversion à la volée gère automatiquement les nouveaux uploads. Pas d'action manuelle nécessaire.
- **Invalidation de cache :** Si une édition PDF est mise à jour dans Strapi, supprimer le dossier correspondant dans `editions-images/` pour forcer la re-conversion.
- **Nettoyage :** Un cron mensuel peut supprimer les images d'éditions supprimées (vérifier `deletedAt` dans Strapi).

### 9.3 Évolutions futures possibles

- **Pre-warming via Webhook Strapi :** Déclencher la conversion automatiquement lors de l'upload d'un PDF dans le CMS
- **CDN :** Déplacer les images vers un bucket S3/CloudFront pour les servir via CDN
- **Qualité adaptative :** Générer plusieurs résolutions (thumbnail, medium, full) pour optimiser les temps de chargement
- **OCR :** Extraire le texte pendant la conversion pour réactiver la recherche textuelle (sans pénaliser les performances d'affichage)

---

## Références

| Ressource | Chemin |
|---|---|
| Package ImageDocumentReader (client) | `packages/image-document-reader/client/ImageDocumentReader.tsx` |
| Package ImageDocumentReader (server) | `packages/image-document-reader/server/pdfConversionService.ts` |
| API Edition actuelle | `app/api/reader/editions/[id]/route.ts` |
| Lecteur User actuel | `components/pages/user/PDFReader.tsx` |
| Lecteur Demo actuel | `components/pages/public/PDFReaderDemo.tsx` |
| Client Lecture | `app/(user)/espace-abonne/lecture/[id]/LectureClient.tsx` |
| Librairie PDF | `lib/edition-pdf.ts` |
| Librairie Strapi Reader | `lib/reader-strapi.ts` |
| Librairie pdfjs Client | `lib/pdfjs-client.ts` |
| Librairie pdfjs Server | `lib/pdfjs-server.ts` |
