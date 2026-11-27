import "server-only";

import { resolveEditionPdfUrl } from "@/lib/edition-pdf";
import { getDemoEditionPayload } from "@/lib/demo-edition";
import { strapiBaseUrl, strapiPublicUrl } from "@/lib/demo-strapi";

const DEFAULT_CACHE_TTL_MS = 900_000; // 15 min

export type DemoPdfStreamContext = {
  pdfUrl: string;
  editionId: string;
  pdfRequiresAuth: boolean;
};

type ValidatedEntry = {
  pdfUrl: string;
  pdfRequiresAuth: boolean;
  expiresAt: number;
};

const validatedByEditionId = new Map<string, ValidatedEntry>();

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value?.trim()) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function getCacheTtlMs(): number {
  return parsePositiveInt(process.env.DEMO_PDF_CACHE_TTL_MS, DEFAULT_CACHE_TTL_MS);
}

/** Le conteneur Next.js joint Strapi via le réseau Docker, pas l'URL publique :1337. */
function toInternalStrapiAssetUrl(pdfUrl: string): string {
  const normalized = pdfUrl.trim();
  if (!normalized) return normalized;

  const internalBase = strapiBaseUrl.replace(/\/$/, "");
  const publicBase = strapiPublicUrl.replace(/\/$/, "");

  if (normalized.startsWith(`${publicBase}/`)) {
    return `${internalBase}${normalized.slice(publicBase.length)}`;
  }

  if (/^https?:\/\//i.test(normalized)) {
    try {
      const parsed = new URL(normalized);
      if (parsed.pathname.startsWith("/uploads/")) {
        return `${internalBase}${parsed.pathname}`;
      }
    } catch {
      // ignore
    }
  }

  return resolveEditionPdfUrl({ pdfUrl: normalized }, strapiBaseUrl) ?? normalized;
}

async function resolveInternalPdfUrl(editionId: string): Promise<string | null> {
  const cached = validatedByEditionId.get(editionId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.pdfUrl;
  }

  const edition = await getDemoEditionPayload();
  if (!edition || edition.id !== editionId) return null;

  const rawPdfUrl = edition.pdfUrl;
  const pdfUrl = toInternalStrapiAssetUrl(rawPdfUrl);
  if (!pdfUrl) return null;

  validatedByEditionId.set(editionId, {
    pdfUrl,
    pdfRequiresAuth: pdfUrl.startsWith(strapiBaseUrl),
    expiresAt: Date.now() + getCacheTtlMs(),
  });
  return pdfUrl;
}

export type DemoPdfResolveResult =
  | { ok: true; context: DemoPdfStreamContext }
  | { ok: false; status: 403 | 404; error: string };

export async function resolveDemoPdfStreamContext(
  editionId: string
): Promise<DemoPdfResolveResult> {
  const normalizedId = editionId.trim();
  if (!normalizedId) {
    return { ok: false, status: 404, error: "Edition introuvable." };
  }

  const edition = await getDemoEditionPayload();
  if (!edition) {
    return { ok: false, status: 404, error: "Edition introuvable." };
  }

  if (edition.id !== normalizedId) {
    return { ok: false, status: 403, error: "Accès demo limité." };
  }

  const cached = validatedByEditionId.get(normalizedId);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      ok: true,
      context: {
        editionId: normalizedId,
        pdfUrl: cached.pdfUrl,
        pdfRequiresAuth: cached.pdfRequiresAuth,
      },
    };
  }

  const rawPdfUrl = edition.pdfUrl;
  const pdfUrl = toInternalStrapiAssetUrl(rawPdfUrl);
  if (!pdfUrl) {
    return {
      ok: false,
      status: 404,
      error: "Aucun PDF n'est rattache a cette edition.",
    };
  }

  const pdfRequiresAuth = pdfUrl.startsWith(strapiBaseUrl);
  validatedByEditionId.set(normalizedId, {
    pdfUrl,
    pdfRequiresAuth,
    expiresAt: Date.now() + getCacheTtlMs(),
  });

  return {
    ok: true,
    context: {
      editionId: normalizedId,
      pdfUrl,
      pdfRequiresAuth,
    },
  };
}

export function invalidateDemoPdfCache(): void {
  validatedByEditionId.clear();
}
