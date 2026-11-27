import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { listEntries, UID } from "@/lib/strapi";
import {
  candidateNeedsSlotCheck,
  detectSlotConflicts,
  formatSlotConflictMessage,
} from "@/lib/breaking/slot-conflict";

async function fetchBlockingEntries(token: string) {
  const [active, scheduled] = await Promise.all([
    listEntries(token, UID.breakingNews, {
      pageSize: 200,
      "filters[status][$eq]": "active",
      "fields[0]": "documentId",
      "fields[1]": "title",
      "fields[2]": "text",
      "fields[3]": "status",
      "fields[4]": "isActive",
      "fields[5]": "displayModes",
      "fields[6]": "startAt",
      "fields[7]": "publishedDate",
      "fields[8]": "expiresAt",
    }).catch(() => ({ results: [] })),
    listEntries(token, UID.breakingNews, {
      pageSize: 200,
      "filters[status][$eq]": "scheduled",
      "fields[0]": "documentId",
      "fields[1]": "title",
      "fields[2]": "text",
      "fields[3]": "status",
      "fields[4]": "isActive",
      "fields[5]": "displayModes",
      "fields[6]": "startAt",
      "fields[7]": "publishedDate",
      "fields[8]": "expiresAt",
    }).catch(() => ({ results: [] })),
  ]);

  const map = new Map<string, Record<string, unknown>>();
  for (const row of [...(active.results ?? []), ...(scheduled.results ?? [])]) {
    const id = String((row as Record<string, unknown>).documentId ?? "");
    if (id) map.set(id, row as Record<string, unknown>);
  }
  return [...map.values()];
}

/**
 * POST /api/admin/breaking-news/check-slots
 * Pré-validation des conflits d'emplacement (hors ticker).
 */
export async function POST(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const candidate = {
    displayModes: body.displayModes,
    startAt: body.startAt,
    expiresAt: body.expiresAt,
    publishedDate: body.publishedDate ?? body.startAt,
    status: body.status,
    isActive: body.isActive,
    documentId: body.documentId,
    title: body.title,
    text: body.text,
  };

  if (!candidateNeedsSlotCheck(candidate)) {
    return NextResponse.json({ blocked: false, conflicts: [], message: null });
  }

  const others = await fetchBlockingEntries(session.strapiToken);
  const conflicts = detectSlotConflicts(candidate, others, {
    excludeDocumentId:
      typeof body.excludeDocumentId === "string" ? body.excludeDocumentId : null,
  });

  return NextResponse.json({
    blocked: conflicts.length > 0,
    conflicts,
    message: conflicts.length > 0 ? formatSlotConflictMessage(conflicts) : null,
  });
}
