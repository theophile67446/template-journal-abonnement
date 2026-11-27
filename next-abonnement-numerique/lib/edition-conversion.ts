import "server-only";

import { createHash } from "node:crypto";
import type { ConvertPdfBufferOptions } from "@/packages/image-document-reader/server/pdfConversionService";
import { convertPdfBuffer } from "@/packages/image-document-reader/server/pdfConversionService";
import { resolveEditionPdfUrl } from "@/lib/edition-pdf";
import { fetchEditionRecord, strapiBaseUrl } from "@/lib/reader-strapi";
import {
  getMetadataFromR2,
  pageExistsInR2,
  uploadMetadataToR2,
  uploadPageToR2,
} from "@/lib/r2-client";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EditionImageMetadata {
  editionId: string;
  totalPages: number;
  convertedAt: string;
  pdfHash: string;
  version: 1;
  density: number;
  quality: number;
}

export interface ConvertEditionOptions {
  editionId: string;
  pdfUrl: string;
  density?: number;
  quality?: number;
  onProgress?: (page: number, total: number) => void;
}

const DEFAULT_DENSITY = 180;
const DEFAULT_QUALITY = 92;

// ─── PDF Hash ─────────────────────────────────────────────────────────────────

function computePdfHash(pdfBuffer: Buffer): string {
  return createHash("sha256").update(pdfBuffer).digest("hex").slice(0, 16);
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

async function getEditionMetadataFromR2(
  editionId: string
): Promise<EditionImageMetadata | null> {
  const raw = await getMetadataFromR2(editionId);
  if (!raw) return null;
  if (
    typeof raw.totalPages !== "number" ||
    raw.totalPages <= 0 ||
    typeof raw.editionId !== "string"
  ) {
    console.warn("[conversion] metadata R2 invalides pour", editionId);
    return null;
  }
  return raw as unknown as EditionImageMetadata;
}

// ─── Needs conversion check ───────────────────────────────────────────────────

async function editionNeedsConversion(
  editionId: string,
  pdfHash: string
): Promise<boolean> {
  const metadata = await getEditionMetadataFromR2(editionId);
  if (!metadata) return true;

  // Hash different => PDF has been updated
  if (metadata.pdfHash !== pdfHash) return true;

  // Check if first and last pages exist (spot check)
  const firstExists = await pageExistsInR2(editionId, 1);
  if (!firstExists) return true;

  if (metadata.totalPages > 1) {
    const lastExists = await pageExistsInR2(editionId, metadata.totalPages);
    if (!lastExists) return true;
  }

  return false;
}

// ─── Core conversion ──────────────────────────────────────────────────────────

async function convertAndUploadEdition(
  options: ConvertEditionOptions
): Promise<EditionImageMetadata> {
  const density = options.density ?? DEFAULT_DENSITY;
  const quality = options.quality ?? DEFAULT_QUALITY;

  // Download PDF
  console.info(`[conversion] telechargement PDF: ${options.editionId}`);
  const pdfResponse = await fetch(options.pdfUrl, { cache: "no-store" });
  if (!pdfResponse.ok) {
    throw new Error(
      `Impossible de telecharger le PDF (${pdfResponse.status})`
    );
  }

  const pdfBuffer = Buffer.from(await pdfResponse.arrayBuffer());
  const pdfHash = computePdfHash(pdfBuffer);

  // Check if already converted with same hash
  const needsConversion = await editionNeedsConversion(options.editionId, pdfHash);
  if (!needsConversion) {
    const existing = await getEditionMetadataFromR2(options.editionId);
    if (existing) {
      console.info(
        `[conversion] cache hit: ${options.editionId} (${existing.totalPages} pages)`
      );
      return existing;
    }
  }

  console.info(
    `[conversion] debut conversion: ${options.editionId} (${(pdfBuffer.length / 1024 / 1024).toFixed(1)} Mo)`
  );

  let totalPages = 0;

  const convertOptions: ConvertPdfBufferOptions = {
    density,
    quality,
    onPageConverted: async (pageNumber, webpBuffer) => {
      totalPages = Math.max(totalPages, pageNumber);
      try {
        await uploadPageToR2(options.editionId, pageNumber, webpBuffer);
        options.onProgress?.(pageNumber, totalPages);
      } catch (uploadError) {
        console.error(
          `[conversion] echec upload page ${pageNumber}:`,
          (uploadError as Error).message
        );
        // Retry once
        try {
          await new Promise((r) => setTimeout(r, 2000));
          await uploadPageToR2(options.editionId, pageNumber, webpBuffer);
        } catch {
          throw new Error(
            `Echec upload page ${pageNumber} apres retry`
          );
        }
      }
    },
  };

  try {
    totalPages = await convertPdfBuffer(pdfBuffer, convertOptions);
  } catch (error) {
    const err = error as Error;
    console.error(
      `[conversion] echec conversion ${options.editionId}: ${err.message}`,
      err.stack?.substring(0, 800)
    );
    throw error;
  }

  // Upload metadata
  const metadata: EditionImageMetadata = {
    editionId: options.editionId,
    totalPages,
    convertedAt: new Date().toISOString(),
    pdfHash,
    version: 1,
    density,
    quality,
  };

  await uploadMetadataToR2(options.editionId, metadata as unknown as Record<string, unknown>);

  console.info(
    `[conversion] termine: ${options.editionId} (${totalPages} pages, hash ${pdfHash})`
  );

  return metadata;
}

// ─── Convert from Strapi ────────────────────────────────────────────────────

async function convertEditionFromStrapi(
  editionId: string
): Promise<EditionImageMetadata> {
  const edition = await fetchEditionRecord(editionId, {
    fields: ["documentId", "pdfUrl", "pdf", "title", "date", "deletedAt"],
  });

  if (!edition) {
    throw new Error(`Edition introuvable: ${editionId}`);
  }

  const pdfUrl = resolveEditionPdfUrl(edition, strapiBaseUrl);
  if (!pdfUrl) {
    throw new Error(`Aucun PDF pour l'edition: ${editionId}`);
  }

  return convertAndUploadEdition({
    editionId,
    pdfUrl,
  });
}

// ─── Total pages ──────────────────────────────────────────────────────────────

async function getTotalPagesFromR2(editionId: string): Promise<number> {
  const metadata = await getEditionMetadataFromR2(editionId);
  if (metadata?.totalPages && metadata.totalPages > 0) {
    return metadata.totalPages;
  }

  // Pas de metadata, mais des images peuvent exister (conversion partielle)
  // Scanner les pages existantes en binaire exponentiel
  let low = 0;
  let high = 1;

  // Trouver une borne superieure (verifie pages 1, 2, 4, 8, 16...)
  while (await pageExistsInR2(editionId, high)) {
    low = high;
    high *= 2;
    if (high > 1000) break; // securite
  }

  // Si aucune page n'existe
  if (low === 0) return 0;

  // Recherche binaire pour trouver la derniere page existante
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const exists = await pageExistsInR2(editionId, mid);
    if (exists) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }

  const discoveredPages = low;
  console.info(`[conversion] pages decouvertes pour ${editionId}: ${discoveredPages} (metadata absent)`);
  return discoveredPages;
}

// ─── Exports ──────────────────────────────────────────────────────────────────

export {
  getEditionMetadataFromR2,
  computePdfHash,
  editionNeedsConversion,
  convertAndUploadEdition,
  convertEditionFromStrapi,
  getTotalPagesFromR2,
};
