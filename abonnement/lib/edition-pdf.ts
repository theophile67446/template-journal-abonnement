export type EditionProcessingStatus =
  | "missing"
  | "queued"
  | "processing"
  | "ready"
  | "failed";

type StrapiRecord = Record<string, unknown>;

const DIRECT_URL_FIELDS = [
  "pdfUrl",
  "webPdfUrl",
  "sourcePdfUrl",
  "documentUrl",
  "fileUrl",
] as const;

const MEDIA_FIELDS = [
  "pdf",
  "pdfFile",
  "webPdf",
  "sourcePdf",
  "document",
  "file",
] as const;

function isRecord(value: unknown): value is StrapiRecord {
  return typeof value === "object" && value !== null;
}

function resolveMediaUrl(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (!isRecord(value)) {
    return null;
  }

  if (typeof value.url === "string" && value.url.trim()) {
    return value.url;
  }

  if (Array.isArray(value.data) && value.data.length > 0) {
    return resolveMediaUrl(value.data[0]);
  }

  if (isRecord(value.data)) {
    return resolveMediaUrl(value.data);
  }

  return null;
}

export function absolutizeStrapiAssetUrl(
  url: string,
  strapiBaseUrl?: string
): string {
  if (!url.trim()) {
    return url;
  }

  if (/^(https?:\/\/|data:|blob:)/i.test(url)) {
    return url;
  }

  if (!strapiBaseUrl) {
    return url;
  }

  return `${strapiBaseUrl.replace(/\/$/, "")}${url.startsWith("/") ? url : `/${url}`}`;
}

export function resolveEditionPdfUrl(
  record: StrapiRecord,
  strapiBaseUrl?: string
): string | null {
  for (const field of DIRECT_URL_FIELDS) {
    const value = record[field];
    if (typeof value === "string" && value.trim()) {
      return absolutizeStrapiAssetUrl(value, strapiBaseUrl);
    }
  }

  for (const field of MEDIA_FIELDS) {
    const value = resolveMediaUrl(record[field]);
    if (value) {
      return absolutizeStrapiAssetUrl(value, strapiBaseUrl);
    }
  }

  return null;
}

export function resolveEditionProcessingStatus(
  record: StrapiRecord,
  hasPdf: boolean
): EditionProcessingStatus {
  const rawStatus = record.processingStatus;
  if (typeof rawStatus === "string" && rawStatus.trim()) {
    switch (rawStatus) {
      case "queued":
      case "processing":
      case "ready":
      case "failed":
      case "missing":
        return rawStatus;
      default:
        break;
    }
  }

  return hasPdf ? "ready" : "missing";
}