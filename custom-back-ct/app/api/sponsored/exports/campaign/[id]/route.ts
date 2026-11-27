/**
 * CT-DOC-SPONSOR-001 §M8.2 — Export CSV campagne
 * GET /api/sponsored/exports/campaign/[id]?from=YYYY-MM-DD&to=YYYY-MM-DD
 *
 * Colonnes : date, pageViews, uniqueSessions, outboundClicks, ctr,
 *            conversionCount, avgDwellSeconds, readCompleteCount,
 *            topReferrer1, topReferrer2, campaignStatus
 */

import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { SPONSORED_EXPORT_MAX_ROWS } from "@/lib/sponsoredFlags";
import {
  fetchAnalyticsDailies,
  resolveCampaignNumericId,
} from "@/lib/sponsored/analytics-query";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";
const BOM = "\uFEFF";

function sg(token: string, path: string) {
  return fetch(`${STRAPI}${path}`, {
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
}

function daysAgo(n: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function csvEscape(v: unknown): string {
  if (v == null) return "";
  const s = String(v);
  if (s.includes(";") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function csvResponse(lines: string[], filename: string) {
  const csvContent = lines.join("\r\n");
  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

function row(...cells: unknown[]): string {
  return cells.map(csvEscape).join(";");
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getValidSession();
    if (!session) return sessionExpiredResponse();

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const from = searchParams.get("from") ?? daysAgo(30);
    const to   = searchParams.get("to")   ?? todayUTC();

    // Résoudre statut de la campagne
    const campQs = new URLSearchParams({
      "filters[documentId][$eq]": id,
      "fields[0]": "status",
      "fields[1]": "endAt",
      "pagination[limit]": "1",
    });
    const campRes = await sg(session.strapiToken, `/api/sponsored-campaigns?${campQs}`);
    const campJson = await campRes.json().catch(() => ({}));
    const camp = campJson?.data?.[0];
    if (!camp) {
      const lines = [BOM + row("ERREUR", "Campagne introuvable")];
      const filename = `campagne-introuvable-${todayUTC()}.csv`;
      return csvResponse(lines, filename);
    }

    const campaignNumericId = await resolveCampaignNumericId(session.strapiToken, id);
    const dailies = campaignNumericId
      ? await fetchAnalyticsDailies(session.strapiToken, {
          from,
          to,
          campaignNumericId,
          limit: SPONSORED_EXPORT_MAX_ROWS,
          populateCampaign: false,
        })
      : [];

    // Construire le CSV
    const header = row(
      "Date",
      "Vues (pageViews)",
      "Sessions uniques",
      "Clics sortants",
      "CTR (%)",
      "Conversions",
      "Dwell moyen (s)",
      "Lectures complètes",
      "Top référent 1",
      "Top référent 2",
      "Statut campagne"
    );

    const lines: string[] = [BOM + header];

    for (const d of dailies) {
      const refs: { referrer?: string; count?: number }[] = Array.isArray(d.topReferrers)
        ? d.topReferrers
        : [];
      lines.push(
        row(
          d.date ?? "",
          d.pageViews ?? 0,
          d.uniqueSessions ?? 0,
          d.outboundClicks ?? 0,
          typeof d.ctr === "number" ? d.ctr.toFixed(2) : "0.00",
          d.conversionCount ?? 0,
          d.avgDwellSeconds ?? 0,
          d.readCompleteCount ?? 0,
          refs[0]?.referrer ?? "",
          refs[1]?.referrer ?? "",
          camp.status ?? ""
        )
      );
    }

    const dateSlug = todayUTC();
    const filename = `campagne-${id.slice(0, 8)}-${dateSlug}.csv`;

    return csvResponse(lines, filename);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const lines = [BOM + row("ERREUR", msg)];
    const filename = `campagne-erreur-${todayUTC()}.csv`;
    return csvResponse(lines, filename);
  }
}
