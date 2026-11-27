import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifyCtSession } from "@/lib/ct-session";
import { CT_SESSION_COOKIE } from "@/lib/auth-cookies";
import { createCtSession, setCtSessionCookie } from "@/lib/ct-session-create";

export const dynamic = "force-dynamic";

const STRAPI_JOURNAL_NUMERIQUE_URL = (process.env.STRAPI_JOURNAL_NUMERIQUE_URL || process.env.STRAPI_CT_URL || "http://strapi-journal-numerique:1337").replace(/\/$/, "");
const STRAPI_JOURNAL_NUMERIQUE_API_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN || process.env.STRAPI_API_TOKEN || "";

export async function POST(req: NextRequest) {
  const jar = await cookies();
  const sessionToken = jar.get(CT_SESSION_COOKIE)?.value;
  if (!sessionToken) {
    return NextResponse.json({ ok: false, error: "Non authentifié." }, { status: 401 });
  }

  const session = await verifyCtSession(sessionToken);
  if (!session || session.accountType !== "subscriber") {
    return NextResponse.json({ ok: false, error: "Session invalide." }, { status: 401 });
  }

  const { currentPassword, newPassword } = await req.json().catch(() => ({}));
  if (!newPassword || newPassword.length < 6) {
    return NextResponse.json({ ok: false, error: "Le nouveau mot de passe doit contenir au moins 6 caractères." }, { status: 400 });
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (STRAPI_JOURNAL_NUMERIQUE_API_TOKEN) headers.Authorization = `Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}`;

  // Récupérer le subscriber pour vérifier le mot de passe actuel
  const findRes = await fetch(
    `${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?filters[documentId][$eq]=${encodeURIComponent(session.userId)}&fields[0]=documentId&fields[1]=password&fields[2]=mustChangePassword&pagination[pageSize]=1`,
    { headers, cache: "no-store", signal: AbortSignal.timeout(8_000) }
  );
  const findData = await findRes.json().catch(() => null);
  const subscriber = findData?.data?.[0];
  if (!subscriber) {
    return NextResponse.json({ ok: false, error: "Compte introuvable." }, { status: 404 });
  }

  // Si pas mustChangePassword, vérifier le mot de passe actuel
  if (!session.mustChangePassword && !subscriber.mustChangePassword) {
    if (!currentPassword) {
      return NextResponse.json({ ok: false, error: "Mot de passe actuel requis." }, { status: 400 });
    }
    const bcrypt = await import("bcryptjs");
    const stored = subscriber.password ?? "";
    const valid = stored.startsWith("$2")
      ? await bcrypt.compare(currentPassword, stored)
      : stored === currentPassword;
    if (!valid) {
      return NextResponse.json({ ok: false, error: "Mot de passe actuel incorrect." }, { status: 401 });
    }
  }

  const bcrypt = await import("bcryptjs");
  const hashed = await bcrypt.hash(newPassword, 12);

  await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers/${subscriber.documentId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ data: { password: hashed, mustChangePassword: false } }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });

  // Renouveler la session sans mustChangePassword
  const newToken = await createCtSession({
    userId: session.userId,
    email: session.email,
    accountType: "subscriber",
    mustChangePassword: false,
  });
  const response = NextResponse.json({ ok: true });
  setCtSessionCookie(response, newToken);
  return response;
}
