import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";

const CT_BACK_URL = (process.env.CT_BACK_URL || process.env.STRAPI_CT_URL || "http://strapi-ct:1337").replace(/\/$/, "");
const CT_BACK_API_TOKEN = process.env.CT_BACK_API_TOKEN || process.env.STRAPI_API_TOKEN || "";

function ctHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (CT_BACK_API_TOKEN) h.Authorization = `Bearer ${CT_BACK_API_TOKEN}`;
  return h;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;
  const { newPassword } = await req.json().catch(() => ({}));

  if (!newPassword || newPassword.length < 6) {
    return NextResponse.json({ error: "Mot de passe trop court (min. 6 caractères)." }, { status: 400 });
  }

  const bcrypt = await import("bcryptjs");
  const hashed = await bcrypt.hash(newPassword, 12);

  const res = await fetch(`${CT_BACK_URL}/api/ct-subscribers/${id}`, {
    method: "PUT",
    headers: ctHeaders(),
    body: JSON.stringify({ data: { password: hashed, mustChangePassword: true, failedLoginAttempts: 0, lockedUntil: null } }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) return NextResponse.json({ error: "Erreur lors du reset." }, { status: res.status });
  return NextResponse.json({ ok: true });
}
