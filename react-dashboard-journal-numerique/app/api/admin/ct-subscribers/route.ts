import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";

const STRAPI_JOURNAL_NUMERIQUE_URL = (process.env.STRAPI_JOURNAL_NUMERIQUE_URL || process.env.STRAPI_CT_URL || "http://strapi-journal-numerique:1337").replace(/\/$/, "");
const STRAPI_JOURNAL_NUMERIQUE_API_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN || process.env.STRAPI_API_TOKEN || "";

function ctHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (STRAPI_JOURNAL_NUMERIQUE_API_TOKEN) h.Authorization = `Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}`;
  return h;
}

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const url = new URL(req.url);
  const page = url.searchParams.get("page") || "1";
  const pageSize = url.searchParams.get("pageSize") || "20";
  const search = url.searchParams.get("search") || "";
  const status = url.searchParams.get("status") || "";

  let query = `pagination[page]=${page}&pagination[pageSize]=${pageSize}`;
  query += "&populate[subscription][fields][0]=status&populate[subscription][fields][1]=planLabel&populate[subscription][fields][2]=planCode&populate[subscription][fields][3]=endDate&populate[subscription][fields][4]=coversDigital&populate[subscription][fields][5]=coversPdf";
  query += "&fields[0]=documentId&fields[1]=name&fields[2]=email&fields[3]=phone&fields[4]=accountStatus&fields[5]=isActive&fields[6]=registeredAt&fields[7]=lastAccess&fields[8]=deletedAt&fields[9]=migratedFromAbonnement";

  if (search) {
    query += `&filters[$or][0][name][$containsi]=${encodeURIComponent(search)}`;
    query += `&filters[$or][1][email][$containsi]=${encodeURIComponent(search)}`;
    query += `&filters[$or][2][phone][$containsi]=${encodeURIComponent(search)}`;
  }
  if (status) {
    query += `&filters[accountStatus][$eq]=${encodeURIComponent(status)}`;
  }

  query += "&sort[0]=createdAt:desc";

  const [res, countTotal, countActif, countInactif, countSuspendu] = await Promise.all([
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?${query}`, {
      headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(10_000),
    }),
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?pagination[pageSize]=1&pagination[page]=1&fields[0]=documentId`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }),
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?pagination[pageSize]=1&pagination[page]=1&fields[0]=documentId&filters[accountStatus][$eq]=actif`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }),
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?pagination[pageSize]=1&pagination[page]=1&fields[0]=documentId&filters[accountStatus][$eq]=inactif`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }),
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?pagination[pageSize]=1&pagination[page]=1&fields[0]=documentId&filters[accountStatus][$eq]=suspendu`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }),
  ]);

  if (!res.ok) return NextResponse.json({ error: "Erreur Strapi CT." }, { status: res.status });
  const data = await res.json();

  const [dTotal, dActif, dInactif, dSuspendu] = await Promise.all([
    countTotal.json().catch(() => ({})),
    countActif.json().catch(() => ({})),
    countInactif.json().catch(() => ({})),
    countSuspendu.json().catch(() => ({})),
  ]);

  data.meta = data.meta ?? {};
  data.meta.counts = {
    total:    dTotal?.meta?.pagination?.total ?? 0,
    actif:    dActif?.meta?.pagination?.total ?? 0,
    inactif:  dInactif?.meta?.pagination?.total ?? 0,
    suspendu: dSuspendu?.meta?.pagination?.total ?? 0,
  };

  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const body = await req.json().catch(() => null);
  if (!body?.name || !body?.email) {
    return NextResponse.json({ error: "Nom et email requis." }, { status: 400 });
  }

  // Hasher le mot de passe si fourni
  let password = body.password || null;
  if (password) {
    const bcrypt = await import("bcryptjs");
    password = await bcrypt.hash(password, 12);
  }

  const res = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers`, {
    method: "POST",
    headers: ctHeaders(),
    body: JSON.stringify({
      data: {
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        phone: body.phone?.trim() || null,
        password,
        accountStatus: body.accountStatus || "actif",
        isActive: true,
        registeredAt: new Date().toISOString(),
      },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) return NextResponse.json({ error: data?.error?.message ?? "Erreur création." }, { status: res.status });

  // Créer l'abonnement si fourni
  if (body.subscription && data?.data?.documentId) {
    await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscriptions`, {
      method: "POST",
      headers: ctHeaders(),
      body: JSON.stringify({
        data: {
          subscriber: data.data.documentId,
          planCode: body.subscription.planCode || null,
          planLabel: body.subscription.planLabel || null,
          status: body.subscription.status || "en_attente",
          coversDigital: body.subscription.coversDigital ?? true,
          coversPdf: body.subscription.coversPdf ?? false,
          startDate: body.subscription.startDate || null,
          endDate: body.subscription.endDate || null,
        },
      }),
      cache: "no-store",
    });
  }

  return NextResponse.json({ ok: true, data: data?.data });
}
