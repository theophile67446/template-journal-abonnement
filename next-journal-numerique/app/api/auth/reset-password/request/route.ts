import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const STRAPI_JOURNAL_NUMERIQUE_URL = (process.env.STRAPI_JOURNAL_NUMERIQUE_URL || process.env.STRAPI_CT_URL || "http://strapi-journal-numerique:1337").replace(/\/$/, "");
const STRAPI_JOURNAL_NUMERIQUE_API_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN || process.env.STRAPI_API_TOKEN || "";

export async function POST(req: NextRequest) {
  const { email } = await req.json().catch(() => ({}));
  if (!email?.toString().trim()) {
    return NextResponse.json({ ok: false, error: "Email requis." }, { status: 400 });
  }

  const normalizedEmail = email.toString().trim().toLowerCase();

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (STRAPI_JOURNAL_NUMERIQUE_API_TOKEN) headers.Authorization = `Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}`;

  // Trouver le subscriber
  const findRes = await fetch(
    `${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?filters[email][$eqi]=${encodeURIComponent(normalizedEmail)}&fields[0]=documentId&fields[1]=name&fields[2]=email&pagination[pageSize]=1`,
    { headers, cache: "no-store", signal: AbortSignal.timeout(8_000) }
  );
  const findData = await findRes.json().catch(() => null);
  const subscriber = findData?.data?.[0];

  // Répondre toujours OK (anti-enumeration)
  if (!subscriber) {
    return NextResponse.json({ ok: true });
  }

  // Générer un token de reset (6 chars alphanumérique)
  const token = Math.random().toString(36).substring(2, 8).toUpperCase();
  const expiry = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1h

  await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers/${subscriber.documentId}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ data: { resetToken: token, resetTokenExpiry: expiry } }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });

  // TODO: envoyer l'email avec le token (intégrer service email)
  // Pour l'instant, le token est loggué (à remplacer par envoi email en production)
  console.log(`[reset-password] Token pour ${normalizedEmail}: ${token}`);

  return NextResponse.json({ ok: true });
}
