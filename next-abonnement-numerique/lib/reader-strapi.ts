import "server-only";

import type { SessionPayload } from "@/lib/session";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

export const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");

export const strapiApiToken = process.env.STRAPI_API_TOKEN;

const editionRecordCache = new Map<string, { record: Record<string, unknown>; expiresAt: number }>();
const EDITION_CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 20000;

export const READER_EDITION_FIELDS = [
  "documentId",
  "title",
  "date",
  "type",
  "typeLabel",
  "publicationStatus",
  "deletedAt",
  "pageCount",
  "pages",
  "coverUrl",
  "readerPages",
  "articleHighlights",
  "summary",
  "pdfUrl",
  "pdf",
] as const;

/** Optional Strapi Cloud fields stripped on fallback. */
const OPTIONAL_STRAPI_FIELDS = new Set(["articleHighlights", "editionSections"]);

export function buildStrapiHeaders(extra?: Record<string, string>) {
  return {
    Accept: "application/json",
    ...(strapiApiToken ? { Authorization: `Bearer ${strapiApiToken}` } : {}),
    ...extra,
  };
}

export async function fetchWithTimeout(input: string, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function buildFieldsQuery(fields: readonly string[]): string {
  return fields.map((f, i) => `fields[${i}]=${encodeURIComponent(f)}`).join("&");
}

function parseEditionPayload(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as { data?: unknown };
  if (record.data && typeof record.data === "object" && !Array.isArray(record.data)) {
    return record.data as Record<string, unknown>;
  }
  if (Array.isArray(record.data) && record.data[0] && typeof record.data[0] === "object") {
    return record.data[0] as Record<string, unknown>;
  }
  return null;
}

function normalizeEditionRecord(record: Record<string, unknown>): Record<string, unknown> {
  const normalized = { ...record };

  if (typeof normalized.readerPages === "string") {
    try {
      const parsed = JSON.parse(normalized.readerPages) as unknown;
      if (Array.isArray(parsed)) {
        normalized.readerPages = parsed;
      }
    } catch {
      normalized.readerPages = [];
    }
  }

  if (typeof normalized.articleHighlights === "string") {
    try {
      const parsed = JSON.parse(normalized.articleHighlights) as unknown;
      if (Array.isArray(parsed)) {
        normalized.articleHighlights = parsed;
      }
    } catch {
      delete normalized.articleHighlights;
    }
  }

  if (typeof normalized.editionSections === "string") {
    try {
      const parsed = JSON.parse(normalized.editionSections) as unknown;
      if (Array.isArray(parsed)) {
        normalized.editionSections = parsed;
      }
    } catch {
      delete normalized.editionSections;
    }
  }

  return normalized;
}

async function fetchEditionFromUrl(url: string): Promise<Record<string, unknown> | null> {
  const response = await fetchWithTimeout(url, {
    headers: buildStrapiHeaders(),
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const json = await response.json().catch(() => null);
  const record = parseEditionPayload(json);
  return record ? normalizeEditionRecord(record) : null;
}

function stripOptionalFields(fields: readonly string[]): string[] {
  return fields.filter((field) => !OPTIONAL_STRAPI_FIELDS.has(field));
}

/** Load Strapi edition with progressive fallback (optional fields, no field filter). */
function buildEditionLookupUrls(editionKey: string, fields: readonly string[]): string[] {
  const key = editionKey.trim();
  const urls: string[] = [];
  const seen = new Set<string>();

  const push = (url: string) => {
    if (!seen.has(url)) {
      seen.add(url);
      urls.push(url);
    }
  };

  const fieldQuery = buildFieldsQuery(fields);
  const preview = "publicationState=preview";
  const encoded = encodeURIComponent(key);

  push(`${strapiBaseUrl}/api/editions/${encoded}?${fieldQuery}&${preview}`);
  push(`${strapiBaseUrl}/api/editions/${encoded}?${preview}`);

  const byDocumentId = new URLSearchParams();
  byDocumentId.set("publicationState", "preview");
  byDocumentId.set("filters[documentId][$eq]", key);
  byDocumentId.set("pagination[pageSize]", "1");
  fields.forEach((f, i) => byDocumentId.set(`fields[${i}]`, f));
  push(`${strapiBaseUrl}/api/editions?${byDocumentId.toString()}`);

  if (/^\d+$/.test(key)) {
    const byNumericId = new URLSearchParams(byDocumentId);
    byNumericId.delete("filters[documentId][$eq]");
    byNumericId.set("filters[id][$eq]", key);
    push(`${strapiBaseUrl}/api/editions?${byNumericId.toString()}`);
  }

  const bareList = new URLSearchParams();
  bareList.set("publicationState", "preview");
  bareList.set("filters[documentId][$eq]", key);
  bareList.set("pagination[pageSize]", "1");
  push(`${strapiBaseUrl}/api/editions?${bareList.toString()}`);

  return urls;
}

export async function fetchEditionRecord(
  documentId: string,
  options?: { fields?: readonly string[]; useCache?: boolean }
): Promise<Record<string, unknown> | null> {
  const editionKey = documentId.trim();
  if (!editionKey) return null;

  const useCache = options?.useCache !== false;
  if (useCache) {
    const cached = editionRecordCache.get(editionKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.record;
    }
  }

  const requestedFields = options?.fields ?? READER_EDITION_FIELDS;
  const fieldVariants: string[][] = [
    [...requestedFields],
    stripOptionalFields(requestedFields),
    ["documentId", "title", "date", "pageCount", "pages", "readerPages", "deletedAt", "pdfUrl", "pdf"],
  ];

  const urls: string[] = [];
  const seen = new Set<string>();

  for (const fields of fieldVariants) {
    for (const url of buildEditionLookupUrls(editionKey, fields)) {
      if (!seen.has(url)) {
        seen.add(url);
        urls.push(url);
      }
    }
  }

  let lastError: unknown = null;

  for (const url of urls) {
    try {
      const record = await fetchEditionFromUrl(url);
      if (record) {
        const cacheKey = String(record.documentId ?? editionKey);
        editionRecordCache.set(cacheKey, {
          record,
          expiresAt: Date.now() + EDITION_CACHE_TTL_MS,
        });
        if (cacheKey !== editionKey) {
          editionRecordCache.set(editionKey, {
            record,
            expiresAt: Date.now() + EDITION_CACHE_TTL_MS,
          });
        }
        return record;
      }
    } catch (error) {
      lastError = error;
    }
  }

  if (lastError instanceof Error && lastError.name === "AbortError") {
    throw new Error("Strapi met trop de temps a repondre.");
  }

  return null;
}

export function invalidateEditionCache(documentId: string) {
  editionRecordCache.delete(documentId);
}

function sessionStrapiHeaders(session: SessionPayload | null): Record<string, string> {
  const headers: Record<string, string> = buildStrapiHeaders({
    "Content-Type": "application/json",
  });
  if (session?.userId) {
    headers["X-Account-Id"] = session.userId;
    headers["X-Account-Type"] = session.accountType;
    if (session.email) {
      headers["X-Account-Email"] = session.email;
    }
  }
  return headers;
}

/** Fetch Strapi reader API with subscriber session headers (favoris, historique). */
export async function strapiReaderFetch(
  session: SessionPayload | null,
  path: string,
  init?: RequestInit
): Promise<Response> {
  const url = `${strapiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  return fetch(url, {
    ...init,
    headers: {
      ...sessionStrapiHeaders(session),
      ...(init?.headers as Record<string, string> | undefined),
    },
    cache: "no-store",
  });
}

export async function parseStrapiJson<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}
