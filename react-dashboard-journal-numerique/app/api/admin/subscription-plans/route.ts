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
  const pageSize = url.searchParams.get("pageSize") || "50";

  const query = `pagination[page]=${page}&pagination[pageSize]=${pageSize}&sort[0]=order:asc&sort[1]=name:asc`;
  const res = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/subscription-plans?${query}`, {
    headers: ctHeaders(), cache: "no-store", signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return NextResponse.json({ error: "Erreur Strapi CT." }, { status: res.status });
  const data = await res.json();
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const body = await req.json().catch(() => null);
  if (!body?.code || !body?.name) return NextResponse.json({ error: "Code et nom requis." }, { status: 400 });

  const res = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/subscription-plans`, {
    method: "POST", headers: ctHeaders(), body: JSON.stringify({ data: body }), cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) return NextResponse.json({ error: data?.error?.message ?? "Erreur création." }, { status: res.status });
  return NextResponse.json(data);
}
