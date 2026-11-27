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
      { status: "disabled", isActive: false },
      session.email,
      "deactivated"
    );
    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur désactivation";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
