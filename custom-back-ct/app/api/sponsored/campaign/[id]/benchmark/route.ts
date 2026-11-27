/**
 * CT-DOC-SPONSOR-001 §M5.3 — Proxy benchmark campagne (Strapi stats-reader)
 */
import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { strapiRestGet } from "@/lib/sponsored/rest";
import { normalizeApiError } from "@/lib/strapi-auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  const res = await strapiRestGet(
    session.strapiToken,
    `/api/sponsored-campaigns/${encodeURIComponent(id)}/benchmark`
  );

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return NextResponse.json(
      { error: normalizeApiError(json) || "Erreur benchmark" },
      { status: res.status }
    );
  }

  return NextResponse.json(json);
}
