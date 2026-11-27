import "server-only";

import {
  absolutizeStrapiAssetUrl,
  resolveEditionPdfUrl,
} from "@/lib/edition-pdf";
import type { DemoEditionPayload } from "@/lib/demo-edition-types";
import {
  buildStrapiHeaders,
  fetchWithTimeout,
  strapiBaseUrl,
  strapiPublicUrl,
} from "@/lib/demo-strapi";

const DEFAULT_CACHE_TTL_MS = 300_000; // 5 min

const DEMO_FIELDS = [
  "documentId",
  "title",
  "date",
  "type",
  "typeLabel",
  "pageCount",
  "pages",
  "coverUrl",
  "pdfUrl",
  "deletedAt",
  "publicationStatus",
] as const;

type CacheEntry = {
  edition: DemoEditionPayload;
  expiresAt: number;
};

let editionCache: CacheEntry | null = null;

function buildFieldsQuery(fields: readonly string[]): string {
  return fields.map((f, i) => `fields[${i}]=${encodeURIComponent(f)}`).join("&");
}

function parseStrapiList(payload: unknown): Array<Record<string, unknown>> {
  if (!payload || typeof payload !== "object") return [];
  const record = payload as { data?: unknown };
  if (Array.isArray(record.data)) {
    return record.data.filter(
      (item): item is Record<string, unknown> =>
        typeof item === "object" && item !== null
    );
  }
  return [];
}

function mapEditionRecord(record: Record<string, unknown>): DemoEditionPayload | null {
  if (record.deletedAt) return null;

  const publicationStatus =
    typeof record.publicationStatus === "string" ? record.publicationStatus : "";
  if (publicationStatus !== "published") return null;

  const pdfUrl = resolveEditionPdfUrl(record, strapiPublicUrl);
  if (!pdfUrl) return null;

  const documentId =
    typeof record.documentId === "string" ? record.documentId.trim() : "";
  if (!documentId) return null;

  const title = typeof record.title === "string" ? record.title : "";
  const date = typeof record.date === "string" ? record.date : "";
  const type = typeof record.type === "string" ? record.type : "";
  const typeLabel =
    typeof record.typeLabel === "string" ? record.typeLabel : type;

  const rawCoverUrl = typeof record.coverUrl === "string" ? record.coverUrl : "";
  const coverUrl = rawCoverUrl
    ? absolutizeStrapiAssetUrl(rawCoverUrl, strapiPublicUrl)
    : "";

  const pageCount =
    (typeof record.pageCount === "number" && Number.isFinite(record.pageCount)
      ? record.pageCount
      : null) ??
    (typeof record.pages === "number" && Number.isFinite(record.pages)
      ? record.pages
      : null) ??
    0;

  return {
    id: documentId,
    title,
    date,
    type,
    typeLabel,
    coverUrl,
    pdfUrl,
    pageCount,
  };
}

async function fetchDemoEditionFromStrapi(): Promise<DemoEditionPayload | null> {
  const fieldsQuery = buildFieldsQuery(DEMO_FIELDS);
  const params = new URLSearchParams();
  params.set("filters[publicationStatus][$eq]", "published");
  params.set("filters[deletedAt][$null]", "true");
  params.set("sort[0]", "date:asc");
  params.set("pagination[pageSize]", "1");
  params.set("populate", "*");

  const url = `${strapiBaseUrl}/api/editions?${params.toString()}&${fieldsQuery}`;

  try {
    const response = await fetchWithTimeout(url, {
      headers: buildStrapiHeaders(),
      cache: "no-store",
    });
    if (!response.ok) return null;

    const json = await response.json().catch(() => null);
    const record = parseStrapiList(json)[0];
    if (!record) return null;
    return mapEditionRecord(record);
  } catch {
    return null;
  }
}

/** Édition démo (cache mémoire serveur, partagé page SSR + API). */
export async function getDemoEditionPayload(): Promise<DemoEditionPayload | null> {
  if (editionCache && editionCache.expiresAt > Date.now()) {
    return editionCache.edition;
  }

  const edition = await fetchDemoEditionFromStrapi();
  if (edition) {
    editionCache = {
      edition,
      expiresAt: Date.now() + DEFAULT_CACHE_TTL_MS,
    };
  } else {
    editionCache = null;
  }
  return edition;
}

export function invalidateDemoEditionCache(): void {
  editionCache = null;
}
