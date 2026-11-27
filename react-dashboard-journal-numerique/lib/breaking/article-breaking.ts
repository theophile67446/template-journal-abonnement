import { fromDatetimeLocal, toDatetimeLocal } from "./datetime";
import { popupDurationFromStorage, popupDurationToStorage, prepareBreakingPayload } from "./popup-duration";
import {
  displayModesNeedImage,
  legacyLevelToPriority,
  normalizeDisplayModeList,
  priorityToLegacyLevel,
  sanitizeDisplayModes,
  type DisplayMode,
  type Priority,
} from "./display-rules";
import { stripBreakingCmPublicationStatus } from "./cm-payload";

const BN_UID = "api::breaking-news.breaking-news";

function stripUndefined(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && value !== null) out[key] = value;
  }
  return out;
}

function parseStrapiError(body: unknown, fallback: string): string {
  if (!body || typeof body !== "object") return fallback;
  const err = body as {
    error?: { message?: string; details?: { errors?: Array<{ message?: string; path?: string[] }> } };
    message?: string;
  };
  const details = err.error?.details?.errors;
  if (Array.isArray(details) && details.length > 0) {
    return details.map((e) => e.message || e.path?.join(".")).filter(Boolean).join(" — ");
  }
  return err.error?.message ?? err.message ?? fallback;
}

export interface ArticleBreakingConfig {
  priority: Priority;
  displayModes: DisplayMode[];
  futureDate: boolean;
  startAt: string;
  expiresAt: string;
  popupDurationSec: "5" | "10" | "15" | "permanent";
  imageId: number | null;
  sortOrder: number;
}

export interface LinkedBreakingNews {
  documentId: string;
  priority?: Priority | string;
  level?: string;
  displayModes?: unknown;
  status?: string;
  startAt?: string;
  expiresAt?: string;
  popupDurationSec?: string;
  image?: { id: number; url?: string } | null;
  sortOrder?: number;
}

export function defaultArticleBreakingConfig(): ArticleBreakingConfig {
  return {
    priority: "normal",
    displayModes: ["ticker"],
    futureDate: false,
    startAt: "",
    expiresAt: "",
    popupDurationSec: "10",
    imageId: null,
    sortOrder: 0,
  };
}

export function configFromLinkedEntry(
  entry?: LinkedBreakingNews | null
): ArticleBreakingConfig {
  if (!entry) return defaultArticleBreakingConfig();
  const priority =
    entry.priority && typeof entry.priority === "string"
      ? (entry.priority as Priority)
      : legacyLevelToPriority(entry.level ?? "info");

  return {
    priority,
    displayModes: normalizeDisplayModeList(entry.displayModes),
    futureDate: entry.status === "scheduled",
    startAt: toDatetimeLocal(entry.startAt) || "",
    expiresAt: toDatetimeLocal(entry.expiresAt) || "",
    popupDurationSec: popupDurationFromStorage(
      entry.popupDurationSec
    ) as ArticleBreakingConfig["popupDurationSec"],
    imageId: entry.image?.id ?? null,
    sortOrder: entry.sortOrder ?? 0,
  };
}

export function buildArticleBreakingPayload(opts: {
  articleTitle: string;
  articleDocumentId: string;
  config: ArticleBreakingConfig;
  coverId?: number | null;
  adminEmail?: string;
}): Record<string, unknown> {
  const { articleTitle, articleDocumentId, config, coverId, adminEmail } = opts;
  const sanitizedModes = sanitizeDisplayModes(config.priority, config.displayModes);
  const finalStatus = config.futureDate ? "scheduled" : "active";
  const startIso = config.futureDate
    ? fromDatetimeLocal(config.startAt)
    : new Date().toISOString();
  const expiresIso = fromDatetimeLocal(config.expiresAt);
  const includeImage = displayModesNeedImage(sanitizedModes);
  const imageId = includeImage ? config.imageId ?? coverId ?? null : null;

  const raw: Record<string, unknown> = {
    title: articleTitle.trim(),
    text: articleTitle.trim(),
    priority: config.priority,
    level: priorityToLegacyLevel(config.priority),
    displayModes: sanitizedModes,
    status: finalStatus,
    isActive: finalStatus === "active",
    startAt: startIso,
    publishedDate: startIso,
    expiresAt: expiresIso,
    popupDurationSec: popupDurationToStorage(config.popupDurationSec),
    sortOrder: config.sortOrder,
    order: config.sortOrder,
    article: { connect: [{ documentId: articleDocumentId }] },
    createdByAdmin: adminEmail,
  };

  if (imageId != null) raw.image = imageId;

  return stripBreakingCmPublicationStatus(
    prepareBreakingPayload(stripUndefined(raw))
  );
}

export function validateArticleBreakingConfig(
  config: ArticleBreakingConfig
): string | null {
  if (config.displayModes.length === 0) {
    return "Sélectionnez au moins un mode d'affichage";
  }
  if (config.futureDate) {
    if (!config.startAt) return "Indiquez la date de début";
    if (new Date(config.startAt) <= new Date()) {
      return "La date de début doit être dans le futur";
    }
  }
  if (config.startAt && config.expiresAt) {
    if (new Date(config.expiresAt) <= new Date(config.startAt)) {
      return "La date de fin doit être postérieure au début";
    }
  }
  const needsSummary =
    config.displayModes.includes("web_push") ||
    config.displayModes.includes("mobile_push");
  if (needsSummary) {
    return "Les notifications push ne sont pas disponibles depuis un article — décochez-les";
  }
  return null;
}

export async function upsertArticleBreakingNews(opts: {
  articleDocumentId: string;
  articleTitle: string;
  coverId?: number | null;
  config: ArticleBreakingConfig;
  existingDocumentId?: string;
  adminEmail?: string;
}): Promise<string> {
  const trimmedTitle = opts.articleTitle.trim();
  if (!trimmedTitle) {
    throw new Error("Le titre de l'article est obligatoire pour le breaking news");
  }

  const payload = buildArticleBreakingPayload(opts);

  if (opts.existingDocumentId) {
    const res = await fetch(
      `/api/admin/breaking-news/${opts.existingDocumentId}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(parseStrapiError(e, "Erreur mise à jour breaking news"));
    }
    return opts.existingDocumentId;
  }

  const res = await fetch("/api/admin/breaking-news", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(parseStrapiError(e, "Erreur création breaking news"));
  }
  const data = await res.json();
  const id = data?.data?.documentId ?? data?.documentId;
  if (!id) throw new Error("Réponse breaking news invalide");
  return id;
}

export async function disableLinkedBreakingNews(documentId: string) {
  await fetch(`/api/admin/breaking-news/${documentId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isActive: false }),
  });
}

export function articleBreakingCtaPath(slug?: string): string {
  if (!slug?.trim()) return "/article/{slug}";
  return `/article/${slug.trim()}`;
}
