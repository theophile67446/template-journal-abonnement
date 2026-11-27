/**
 * CT-DOC-SPONSOR-001 §M10 — Proxy re-boost campagne
 * POST /api/sponsored/campaign/[id]/reboost
 * Body : { durationHours: number }
 *
 * Transmet à Strapi POST /api/sponsored-campaigns/:id/reboost
 * Protégé par session admin.
 */

import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const res = await fetch(
    `${STRAPI}/api/sponsored-campaigns/${id}/reboost`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.strapiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    }
  );

  const json = await res.json().catch(() => ({}));
  return NextResponse.json(json, { status: res.status });
}
