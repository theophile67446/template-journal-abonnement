/**
 * CT-DOC-SPONSOR-001 §M5.3 — Proxy stats campagne (Strapi stats-reader)
 */
import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { strapiRestGet } from "@/lib/sponsored/rest";
import { normalizeApiError } from "@/lib/strapi-auth";

function daysAgo(n: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") ?? daysAgo(30);
  const to = searchParams.get("to") ?? todayUTC();

  const qs = new URLSearchParams({ from, to });
  const res = await strapiRestGet(
    session.strapiToken,
    `/api/sponsored-campaigns/${encodeURIComponent(id)}/stats?${qs}`
  );

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return NextResponse.json(
      { error: normalizeApiError(json) || "Erreur stats campagne" },
      { status: res.status }
    );
  }

  return NextResponse.json(json);
}
