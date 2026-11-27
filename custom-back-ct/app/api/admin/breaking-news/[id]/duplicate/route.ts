import { NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import {
  BN_UID,
  createEntry,
  duplicatePayload,
  fetchBreakingEntry,
  logBreakingAudit,
  unwrapEntry,
} from "@/lib/breaking-news-admin";

type RouteCtx = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: RouteCtx) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  try {
    const source = await fetchBreakingEntry(session.strapiToken, id);
    if (!source) {
      return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    }

    const payload = duplicatePayload(source);
    const created = await createEntry(
      session.strapiToken,
      BN_UID,
      payload
    );
    const record = unwrapEntry(created);

    if (record) {
      await logBreakingAudit(session.strapiToken, "duplicated", record, session.email, {
        previousSnapshot: source,
        newSnapshot: record,
      });
    }

    return NextResponse.json(created, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur duplication";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
