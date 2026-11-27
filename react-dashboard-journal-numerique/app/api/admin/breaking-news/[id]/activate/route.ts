import { NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { updateBreakingEntry } from "@/lib/breaking-news-admin";

type RouteCtx = { params: Promise<{ id: string }> };

export async function POST(_req: Request, { params }: RouteCtx) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  try {
    const data = await updateBreakingEntry(
      session.strapiToken,
      id,
      {
        status: "active",
        isActive: true,
        startAt: new Date().toISOString(),
        activatedAt: new Date().toISOString(),
      },
      session.email,
      "activated"
    );
    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur activation";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
