import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import {
  fetchAuditTrail,
  fetchBreakingEntry,
  updateBreakingEntry,
} from "@/lib/breaking-news-admin";

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: RouteCtx) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  try {
    const entry = await fetchBreakingEntry(session.strapiToken, id);
    if (!entry) {
      return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    }
    const auditTrail = await fetchAuditTrail(session.strapiToken, id);
    return NextResponse.json({ data: entry, auditTrail });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur lecture";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: RouteCtx) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const data = await updateBreakingEntry(
      session.strapiToken,
      id,
      body,
      session.email,
      "updated"
    );
    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur mise à jour";
    console.error("[breaking-news PUT] Erreur:", message);
    return NextResponse.json({ error: { message } }, { status: 400 });
  }
}

/** Soft archive (CDC §10.2 DELETE) */
export async function DELETE(_req: NextRequest, { params }: RouteCtx) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  try {
    const before = await fetchBreakingEntry(session.strapiToken, id);
    if (!before) {
      return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    }

    const data = await updateBreakingEntry(
      session.strapiToken,
      id,
      {
        status: "archived",
        isActive: false,
        archivedAt: new Date().toISOString(),
      },
      session.email,
      "deleted_soft"
    );
    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur archivage";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
