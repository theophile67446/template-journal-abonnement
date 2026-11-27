import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import {
  createBreakingEntry,
  listBreakingEntries,
} from "@/lib/breaking-news-admin";

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  try {
    const { searchParams } = new URL(req.url);
    const data = await listBreakingEntries(session.strapiToken, searchParams);
    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur liste";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const payload = {
      ...body,
      createdByAdmin: body.createdByAdmin ?? session.email,
    };
    const data = await createBreakingEntry(
      session.strapiToken,
      payload,
      session.email
    );
    return NextResponse.json(data, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur création";
    console.error("[breaking-news POST] Erreur:", message);
    // Retourner un objet structuré { error: { message } } pour que le client
    // puisse extraire e?.error?.message correctement
    return NextResponse.json({ error: { message } }, { status: 400 });
  }
}
