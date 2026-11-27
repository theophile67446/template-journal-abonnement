import { popupDurationFromStorage } from "./popup-duration";

export interface NormalizedArticleRef {
  documentId?: string;
  title?: string;
  slug?: string;
  id?: number;
}

export interface NormalizedBreakingEntry {
  documentId: string;
  title?: string;
  text?: string;
  subtitle?: string;
  summary?: string;
  externalUrl?: string;
  link?: string;
  url?: string;
  priority?: string;
  level?: string;
  displayModes?: unknown;
  status?: string;
  isActive?: boolean;
  startAt?: string;
  publishedDate?: string;
  expiresAt?: string;
  popupDurationSec?: string;
  sortOrder?: number;
  order?: number;
  createdByAdmin?: string;
  updatedAt?: string;
  archivedAt?: string;
  article?: NormalizedArticleRef | null;
  image?: { id: number; url?: string } | null;
  [key: string]: unknown;
}

/** Normalise une relation Strapi (CM ou REST) en ref article. */
export function normalizeArticleRelation(value: unknown): NormalizedArticleRef | null {
  if (value == null) return null;

  if (typeof value === "string" && value.trim()) {
    return { documentId: value.trim() };
  }

  if (typeof value === "number") {
    return { id: value };
  }

  if (typeof value !== "object") return null;

  const obj = value as Record<string, unknown>;
  const nested =
    obj.data && typeof obj.data === "object"
      ? (obj.data as Record<string, unknown>)
      : obj;

  const documentId =
    typeof nested.documentId === "string"
      ? nested.documentId
      : typeof nested.document_id === "string"
        ? nested.document_id
        : undefined;

  const id = typeof nested.id === "number" ? nested.id : undefined;

  if (!documentId && id == null) return null;

  return {
    documentId: documentId ?? "",
    title: typeof nested.title === "string" ? nested.title : undefined,
    slug: typeof nested.slug === "string" ? nested.slug : undefined,
    id,
  };
}

export function hasLinkedArticle(
  article?: NormalizedArticleRef | null
): article is NormalizedArticleRef & { documentId: string } {
  return !!article?.documentId?.trim();
}

export function normalizeBreakingNewsEntry(
  raw: Record<string, unknown> | null | undefined,
  opts?: { strapiPublicUrl?: string }
): NormalizedBreakingEntry | null {
  if (!raw || typeof raw !== "object") return null;

  const documentId =
    typeof raw.documentId === "string"
      ? raw.documentId
      : typeof raw.document_id === "string"
        ? raw.document_id
        : "";

  if (!documentId) return null;

  const article = normalizeArticleRelation(raw.article);
  const publicBase = opts?.strapiPublicUrl?.replace(/\/$/, "") ?? "";

  let image: { id: number; url?: string } | null = null;
  const rawImage = raw.image;
  if (rawImage && typeof rawImage === "object") {
    const img = rawImage as Record<string, unknown>;
    const nested =
      img.data && typeof img.data === "object"
        ? (img.data as Record<string, unknown>)
        : img;
    const id = typeof nested.id === "number" ? nested.id : null;
    const urlRaw = typeof nested.url === "string" ? nested.url : undefined;
    if (id != null) {
      image = {
        id,
        url:
          urlRaw && publicBase && !urlRaw.startsWith("http")
            ? `${publicBase}${urlRaw}`
            : urlRaw,
      };
    }
  }

  return {
    ...raw,
    documentId,
    article,
    image,
    popupDurationSec: popupDurationFromStorage(raw.popupDurationSec),
  } as NormalizedBreakingEntry;
}
