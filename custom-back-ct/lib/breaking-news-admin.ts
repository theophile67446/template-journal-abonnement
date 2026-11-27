/**
 * CT-DOC-BREAKING-001 — Helpers API admin breaking news (PROMPT 8.1)
 */

import {
  createEntry,
  getEntry,
  listEntries,
  updateEntry,
  UID,
} from "@/lib/strapi";
import {
  normalizeBreakingEntry,
  popupDurationFromStorage,
  prepareBreakingPayload,
} from "@/lib/breaking/popup-duration";
import { stripBreakingCmPublicationStatus } from "@/lib/breaking/cm-payload";
import { fetchBreakingNewsForAdmin } from "@/lib/breaking/fetch-entry";

export const BN_UID = UID.breakingNews;
export const AUDIT_UID = "api::breaking-news-audit-log.breaking-news-audit-log";

export type BreakingAuditAction =
  | "created"
  | "updated"
  | "activated"
  | "deactivated"
  | "expired"
  | "archived"
  | "duplicated"
  | "push_sent"
  | "deleted_soft";

const SNAPSHOT_FIELDS = [
  "documentId",
  "text",
  "title",
  "link",
  "externalUrl",
  "level",
  "priority",
  "status",
  "isActive",
  "displayModes",
  "startAt",
  "expiresAt",
  "order",
  "sortOrder",
] as const;

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";

export function unwrapEntry(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.data && typeof obj.data === "object") {
    return obj.data as Record<string, unknown>;
  }
  return obj;
}

export function toSnapshot(record: Record<string, unknown> | null | undefined) {
  if (!record) return null;
  const out: Record<string, unknown> = {};
  for (const key of SNAPSHOT_FIELDS) {
    if (record[key] !== undefined) out[key] = record[key];
  }
  return Object.keys(out).length > 0 ? out : null;
}

async function cmAuditCreate(
  token: string,
  payload: Record<string, unknown>
) {
  const res = await fetch(
    `${STRAPI}/content-manager/collection-types/${AUDIT_UID}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string } })?.error?.message ??
        `Audit log failed (${res.status})`
    );
  }
  return res.json();
}

export async function logBreakingAudit(
  token: string,
  action: BreakingAuditAction,
  record: Record<string, unknown>,
  actorEmail: string,
  options: {
    previousSnapshot?: Record<string, unknown> | null;
    newSnapshot?: Record<string, unknown> | null;
  } = {}
) {
  const documentId = record.documentId;
  if (!documentId || typeof documentId !== "string") {
    throw new Error("Audit: documentId manquant sur l'enregistrement");
  }

  return cmAuditCreate(token, {
    breakingNews: { connect: [{ documentId }] },
    action,
    actorEmail,
    previousSnapshot: toSnapshot(options.previousSnapshot ?? null),
    newSnapshot: toSnapshot(options.newSnapshot ?? record),
    occurredAt: new Date().toISOString(),
  });
}

export async function fetchBreakingEntry(
  token: string,
  documentId: string,
  params?: Record<string, string | number | boolean>
) {
  if (!params || Object.keys(params).length === 0) {
    return fetchBreakingNewsForAdmin(token, documentId);
  }
  const raw = await getEntry(token, BN_UID, documentId, {
    ...params,
  });
  const entry = unwrapEntry(raw);
  return entry ? normalizeBreakingEntry(entry) : null;
}

export async function listBreakingEntries(
  token: string,
  searchParams: URLSearchParams
) {
  const page = searchParams.get("page") ?? "1";
  const pageSize = searchParams.get("pageSize") ?? "25";
  const sort = searchParams.get("sort") ?? "updatedAt:desc";
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");

  const params: Record<string, string | number | boolean> = {
    page: Number(page) || 1,
    pageSize: Number(pageSize) || 25,
    sort,
  };

  if (status) params["filters[status][$eq]"] = status;
  if (priority) params["filters[priority][$eq]"] = priority;

  return listEntries(token, BN_UID, params);
}

export async function fetchAuditTrail(token: string, documentId: string) {
  const q = new URLSearchParams({
    "filters[breakingNews][documentId][$eq]": documentId,
    "sort[0]": "occurredAt:desc",
    "pagination[limit]": "100",
  });

  const res = await fetch(`${STRAPI}/api/breaking-news-audit-logs?${q}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) return [];
  const json = (await res.json().catch(() => ({}))) as { data?: unknown[] };
  return json.data ?? [];
}

export async function createBreakingEntry(
  token: string,
  data: Record<string, unknown>,
  actorEmail: string
) {
  const created = await createEntry(
    token,
    BN_UID,
    stripBreakingCmPublicationStatus(prepareBreakingPayload(data))
  );
  const record = unwrapEntry(created);
  if (record) {
    logBreakingAudit(token, "created", record, actorEmail, {
      newSnapshot: record,
    }).catch(() => {});
  }
  return created;
}

export async function updateBreakingEntry(
  token: string,
  documentId: string,
  data: Record<string, unknown>,
  actorEmail: string,
  auditAction: BreakingAuditAction = "updated"
) {
  const before = await fetchBreakingEntry(token, documentId);
  const updated = await updateEntry(
    token,
    BN_UID,
    documentId,
    stripBreakingCmPublicationStatus(prepareBreakingPayload(data))
  );
  const record = unwrapEntry(updated);
  if (record) {
    logBreakingAudit(token, auditAction, record, actorEmail, {
      previousSnapshot: before,
      newSnapshot: record,
    }).catch(() => {});
  }
  return updated;
}

export function duplicatePayload(source: Record<string, unknown>) {
  const base = String(source.title ?? source.text ?? "").trim();
  const suffix = " (copie)";

  return {
    title: `${base}${suffix}`,
    text: `${base}${suffix}`,
    subtitle: source.subtitle ?? undefined,
    summary: source.summary ?? undefined,
    link: source.link ?? source.externalUrl ?? undefined,
    externalUrl: source.externalUrl ?? source.link ?? undefined,
    level: source.level ?? "info",
    priority: source.priority ?? "normal",
    displayModes: source.displayModes ?? ["ticker"],
    isActive: false,
    sortOrder: source.sortOrder ?? source.order ?? 0,
    order: source.sortOrder ?? source.order ?? 0,
    popupDurationSec: popupDurationFromStorage(source.popupDurationSec ?? "10"),
    startAt: null,
    expiresAt: null,
    publishedDate: null,
    pushSentAt: null,
    webPushSentAt: null,
    archivedAt: null,
    activatedAt: null,
  };
}

export { createEntry, updateEntry, getEntry, listEntries };
