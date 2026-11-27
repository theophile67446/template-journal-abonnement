import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const STRAPI_JOURNAL_NUMERIQUE_URL = (process.env.STRAPI_JOURNAL_NUMERIQUE_URL || process.env.STRAPI_CT_URL || "http://strapi-journal-numerique:1337").replace(/\/$/, "");
const STRAPI_JOURNAL_NUMERIQUE_API_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN || process.env.STRAPI_API_TOKEN || "";

export async function POST(req: NextRequest) {
  const { email, token, newPassword } = await req.json().catch(() => ({}));

  if (!email || !token || !newPassword) {
    return NextResponse.json({ ok: false, error: "Email, token et nouveau mot de passe requis." }, { status: 400 });
  }
  if (newPassword.length < 6) {
    return NextResponse.json({ ok: false, error: "Le mot de passe doit contenir au moins 6 caractères." }, { status: 400 });
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (STRAPI_JOURNAL_NUMERIQUE_API_TOKEN) headers.Authorization = `Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}`;

  const findRes = await fetch(
    `${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?filters[email][$eqi]=${encodeURIComponent(email.toLowerCase())}&fields[0]=documentId&fields[1]=resetToken&fields[2]=resetTokenExpiry&pagination[pageSize]=1`,
    { headers, cache: "no-store", signal: AbortSignal.timeout(8_000) }
  );
  const findData = await findRes.json().catch(() => null);
  const subscriber = findData?.data?.[0];

  if (!subscriber) {
    return NextResponse.json({ ok: false, error: "Compte introuvable." }, { status: 404 });
  }
  if (subscriber.resetToken !== token.toUpperCase()) {
    return NextResponse.json({ ok: false, error: "Token invalide." }, { status: 400 });
  }
  if (!subscriber.resetTokenExpiry || new Date(subscriber.resetTokenExpiry) < new Date()) {
    return NextResponse.json({ ok: false, error: "Token expiré. Demandez un nouveau lien." }, { status: 400 });
  }

  const bcrypt = await import("bcryptjs");
  const hashed = await bcrypt.hash(newPassword, 12);

  await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers/${subscriber.documentId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ data: { password: hashed, resetToken: null, resetTokenExpiry: null, mustChangePassword: false } }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });

  return NextResponse.json({ ok: true });
}
