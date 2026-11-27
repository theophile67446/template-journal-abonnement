/**
 * PUT /api/sponsored/campaigns/[id] — mise à jour métier via REST (statut, montant…)
 */

import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { strapiRestPut } from "@/lib/sponsored/rest";

const ALLOWED_FIELDS = new Set([
  "status",
  "priceAmount",
  "priceCurrency",
  "contractReference",
  "notes",
]);

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const data: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    if (ALLOWED_FIELDS.has(key)) data[key] = value;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Aucun champ autorisé" }, { status: 400 });
  }

  const res = await strapiRestPut(
    session.strapiToken,
    `/api/sponsored-campaigns/${encodeURIComponent(id)}`,
    data
  );

  const json = await res.json().catch(() => ({}));
  return NextResponse.json(json, { status: res.status });
}
