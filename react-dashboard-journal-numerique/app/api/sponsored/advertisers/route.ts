/**
 * GET /api/sponsored/advertisers
 * Liste tous les annonceurs pour les dropdowns UI.
 */
import { NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { strapiRestGet } from "@/lib/sponsored/rest";

export async function GET() {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const p = new URLSearchParams({
    "fields[0]": "documentId",
    "fields[1]": "company_name",
    "pagination[limit]": "500",
    "sort[0]": "company_name:asc",
  });

  const res = await strapiRestGet(session.strapiToken, `/api/advertisers?${p}`);
  if (!res.ok) return NextResponse.json({ advertisers: [] });

  const json = await res.json().catch(() => ({ data: [] }));
  const advertisers = (json.data ?? []).map((a: Record<string, unknown>) => ({
    documentId: String(a.documentId ?? ""),
    name: String(a.company_name ?? a.name ?? a.documentId ?? ""),
  }));

  return NextResponse.json({ advertisers });
}
