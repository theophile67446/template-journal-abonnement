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
  query += "&populate[subscriber][fields][0]=name&populate[subscriber][fields][1]=email&populate[subscriber][fields][2]=accountStatus&populate[subscriber][fields][3]=documentId";
  query += "&fields[0]=documentId&fields[1]=planCode&fields[2]=planLabel&fields[3]=status&fields[4]=coversDigital&fields[5]=coversPdf&fields[6]=startDate&fields[7]=endDate&fields[8]=autoRenew&fields[9]=paymentMethod&fields[10]=notes";

  if (search) {
    query += `&filters[$or][0][planLabel][$containsi]=${encodeURIComponent(search)}`;
    query += `&filters[$or][1][planCode][$containsi]=${encodeURIComponent(search)}`;
    query += `&filters[$or][2][subscriber][name][$containsi]=${encodeURIComponent(search)}`;
    query += `&filters[$or][3][subscriber][email][$containsi]=${encodeURIComponent(search)}`;
  }
  if (status) {
    query += `&filters[status][$eq]=${encodeURIComponent(status)}`;
  }
  query += "&sort[0]=createdAt:desc";

  const [res, cTotal, cActif, cExpire, cSuspendu, cEnAttente] = await Promise.all([
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscriptions?${query}`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(10_000) }),
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscriptions?pagination[pageSize]=1&pagination[page]=1&fields[0]=documentId`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }),
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscriptions?pagination[pageSize]=1&fields[0]=documentId&filters[status][$eq]=actif`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }),
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscriptions?pagination[pageSize]=1&fields[0]=documentId&filters[status][$eq]=expiré`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }),
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscriptions?pagination[pageSize]=1&fields[0]=documentId&filters[status][$eq]=suspendu`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }),
    fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscriptions?pagination[pageSize]=1&fields[0]=documentId&filters[status][$eq]=en_attente`, { headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }),
  ]);

  if (!res.ok) return NextResponse.json({ error: "Erreur Strapi CT." }, { status: res.status });
  const data = await res.json();

  const [dTotal, dActif, dExpire, dSuspendu, dEnAttente] = await Promise.all([
    cTotal.json().catch(() => ({})),
    cActif.json().catch(() => ({})),
    cExpire.json().catch(() => ({})),
    cSuspendu.json().catch(() => ({})),
    cEnAttente.json().catch(() => ({})),
  ]);

  data.meta = data.meta ?? {};
  data.meta.counts = {
    total:      dTotal?.meta?.pagination?.total ?? 0,
    actif:      dActif?.meta?.pagination?.total ?? 0,
    expiré:     dExpire?.meta?.pagination?.total ?? 0,
    suspendu:   dSuspendu?.meta?.pagination?.total ?? 0,
    en_attente: dEnAttente?.meta?.pagination?.total ?? 0,
  };

  // Flatten data to simpler shape
  const items = (data.data ?? []).map((item: Record<string, unknown>) => {
    const sub = item.subscriber as Record<string, unknown> | null;
    return {
      documentId: item.documentId,
      planCode: item.planCode,
      planLabel: item.planLabel,
      status: item.status,
      coversDigital: item.coversDigital,
      coversPdf: item.coversPdf,
      startDate: item.startDate,
      endDate: item.endDate,
      autoRenew: item.autoRenew,
      paymentMethod: item.paymentMethod,
      notes: item.notes,
      subscriber: sub ? { documentId: sub.documentId, name: sub.name, email: sub.email, accountStatus: sub.accountStatus } : null,
    };
  });

  return NextResponse.json({ data: items, meta: data.meta });
}

export async function POST(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Corps requis." }, { status: 400 });

  const payload: Record<string, unknown> = { data: body };
  const res = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscriptions`, {
    method: "POST", headers: ctHeaders(), body: JSON.stringify(payload), cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) return NextResponse.json({ error: data?.error?.message ?? "Erreur création." }, { status: res.status });
  return NextResponse.json(data);
}
