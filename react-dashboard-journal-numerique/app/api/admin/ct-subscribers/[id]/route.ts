import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";

const STRAPI_JOURNAL_NUMERIQUE_URL = (process.env.STRAPI_JOURNAL_NUMERIQUE_URL || process.env.STRAPI_CT_URL || "http://strapi-journal-numerique:1337").replace(/\/$/, "");
const STRAPI_JOURNAL_NUMERIQUE_API_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN || process.env.STRAPI_API_TOKEN || "";

function ctHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (STRAPI_JOURNAL_NUMERIQUE_API_TOKEN) h.Authorization = `Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}`;
  return h;
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  const res = await fetch(
    `${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?filters[documentId][$eq]=${encodeURIComponent(id)}&populate[subscription][populate]=*&fields[0]=documentId&fields[1]=name&fields[2]=email&fields[3]=phone&fields[4]=accountStatus&fields[5]=isActive&fields[6]=registeredAt&fields[7]=lastAccess&fields[8]=deletedAt&fields[9]=migratedFromAbonnement&fields[10]=abonnementId&fields[11]=mustChangePassword&fields[12]=failedLoginAttempts&pagination[pageSize]=1`,
    { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(10_000) }
  );

  if (!res.ok) return NextResponse.json({ error: "Introuvable." }, { status: res.status });
  const data = await res.json();
  const subscriber = data?.data?.[0];
  if (!subscriber) return NextResponse.json({ error: "Abonné introuvable." }, { status: 404 });
  return NextResponse.json({ ok: true, subscriber });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Corps invalide." }, { status: 400 });

  const allowed: Record<string, unknown> = {};
  if (body.name) allowed.name = body.name.trim();
  if (body.phone !== undefined) allowed.phone = body.phone?.trim() || null;
  if (body.accountStatus) allowed.accountStatus = body.accountStatus;
  if (body.isActive !== undefined) allowed.isActive = !!body.isActive;

  const res = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers/${id}`, {
    method: "PUT",
    headers: ctHeaders(),
    body: JSON.stringify({ data: allowed }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) return NextResponse.json({ error: "Erreur mise à jour." }, { status: res.status });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  // Soft delete : pose deletedAt
  const res = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers/${id}`, {
    method: "PUT",
    headers: ctHeaders(),
    body: JSON.stringify({ data: { deletedAt: new Date().toISOString(), isActive: false, accountStatus: "inactif" } }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) return NextResponse.json({ error: "Erreur suppression." }, { status: res.status });
  return NextResponse.json({ ok: true });
}
