/**
 * GET /api/sponsored/campaigns — liste paginée (REST Strapi, statut métier fiable)
 */

import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { listCampaignsForAdmin } from "@/lib/sponsored/fetch-campaigns";
import type { CampaignStatus } from "@/components/pages/sponsored/CampaignStatusBadge";

const VALID_STATUSES = new Set<CampaignStatus>([
  "draft",
  "scheduled",
  "active",
  "boost_ended",
  "completed",
  "cancelled",
]);

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { searchParams } = new URL(req.url);
  const statuses = searchParams
    .getAll("status")
    .filter((s): s is CampaignStatus => VALID_STATUSES.has(s as CampaignStatus));

  try {
    const result = await listCampaignsForAdmin(session.strapiToken, {
      page: Number(searchParams.get("page") ?? 1) || 1,
      pageSize: Number(searchParams.get("pageSize") ?? 25) || 25,
      advertiserDocumentId: searchParams.get("advertiser") ?? undefined,
      sponsorshipModel: searchParams.get("model") ?? undefined,
      statuses: statuses.length > 0 ? statuses : undefined,
      dateFrom: searchParams.get("dateFrom") ?? undefined,
      dateTo: searchParams.get("dateTo") ?? undefined,
    });

    return NextResponse.json({
      campaigns: result.campaigns,
      total: result.total,
    });
  } catch {
    return NextResponse.json({ campaigns: [], total: 0 }, { status: 500 });
  }
}
