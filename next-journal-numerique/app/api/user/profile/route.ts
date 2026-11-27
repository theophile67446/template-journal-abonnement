import { NextRequest, NextResponse } from "next/server";
import { verifyCtSession } from "@/lib/ct-session";
import { CT_SESSION_COOKIE } from "@/lib/auth-cookies";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

const STRAPI_JOURNAL_NUMERIQUE_URL = (
  process.env.STRAPI_JOURNAL_NUMERIQUE_URL ||
  process.env.STRAPI_CT_URL ||
  "http://strapi-journal-numerique:1337"
).replace(/\/$/, "");

const STRAPI_JOURNAL_NUMERIQUE_API_TOKEN =
  process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN ||
  process.env.STRAPI_API_TOKEN ||
  "";

function strapiHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (STRAPI_JOURNAL_NUMERIQUE_API_TOKEN) h.Authorization = `Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}`;
  return h;
}

const NO_STORE = { "Cache-Control": "no-store" };

async function getAuthenticatedUserId(): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(CT_SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifyCtSession(token);
  if (!session?.userId || session.accountType !== "subscriber") return null;
  return session.userId;
}

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ ok: false, error: "Non authentifié." }, { status: 401, headers: NO_STORE });
  }

  const res = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers/me`, {
    headers: {
      ...strapiHeaders(),
      "X-Account-Id": userId,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });

  if (!res.ok) {
    return NextResponse.json({ ok: false, error: "Profil introuvable." }, { status: res.status, headers: NO_STORE });
  }

  const data = await res.json().catch(() => null);
  return NextResponse.json(data, { headers: NO_STORE });
}

export async function PUT(req: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ ok: false, error: "Non authentifié." }, { status: 401, headers: NO_STORE });
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ ok: false, error: "Corps de requête invalide." }, { status: 400 });
  }

  // Champs autorisés à modifier
  const allowed: Record<string, unknown> = {};
  if (body.name?.toString().trim()) allowed.name = body.name.toString().trim();
  if (body.phone !== undefined) allowed.phone = body.phone?.toString().trim() || null;

  if (Object.keys(allowed).length === 0) {
    return NextResponse.json({ ok: false, error: "Aucun champ valide à modifier." }, { status: 400 });
  }

  // Trouver l'ID numérique du subscriber pour le PUT Strapi
  const findRes = await fetch(
    `${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?filters[documentId][$eq]=${encodeURIComponent(userId)}&fields[0]=id&pagination[pageSize]=1`,
    { headers: strapiHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }
  );

  const findData = await findRes.json().catch(() => null);
  const documentId = findData?.data?.[0]?.documentId;
  if (!documentId) {
    return NextResponse.json({ ok: false, error: "Abonné introuvable." }, { status: 404 });
  }

  const updateRes = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers/${documentId}`, {
    method: "PUT",
    headers: strapiHeaders(),
    body: JSON.stringify({ data: allowed }),
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });

  if (!updateRes.ok) {
    return NextResponse.json({ ok: false, error: "Erreur lors de la mise à jour." }, { status: updateRes.status });
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
