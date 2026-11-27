/**
 * CT-DOC-SPONSOR-001 §M8.1 — Export CSV global
 * GET /api/sponsored/exports/global?from=YYYY-MM-DD&to=YYYY-MM-DD&includeCompleted=true
 *
 * Une ligne par campagne × une ligne par jour.
 * Colonnes : date, campaignId, articleTitle, advertiserName, sponsorshipModel,
 *            pageViews, uniqueSessions, outboundClicks, ctr, conversionCount,
 *            avgDwellSeconds, readCompleteCount, campaignStatus
 */

import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { SPONSORED_EXPORT_MAX_ROWS } from "@/lib/sponsoredFlags";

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

export async function GET(req: NextRequest) {
  try {
    const session = await getValidSession();
    if (!session) return sessionExpiredResponse();

    const { searchParams } = new URL(req.url);
    const from             = searchParams.get("from") ?? daysAgo(30);
    const to               = searchParams.get("to")   ?? todayUTC();
    const includeCompleted = searchParams.get("includeCompleted") !== "false";

    // Tous les agrégats daily dans la période, avec populate campaign→article+advertiser
    const statusFilters = includeCompleted
      ? ["draft", "scheduled", "active", "boost_ended", "completed", "cancelled"]
      : ["draft", "scheduled", "active", "boost_ended", "cancelled"];

    const qs = new URLSearchParams({
      "filters[date][$gte]": from,
      "filters[date][$lte]": to,
      "fields[0]": "date",
      "fields[1]": "pageViews",
      "fields[2]": "uniqueSessions",
      "fields[3]": "outboundClicks",
      "fields[4]": "ctr",
      "fields[5]": "conversionCount",
      "fields[6]": "avgDwellSeconds",
      "fields[7]": "readCompleteCount",
      "populate[campaign][fields][0]": "status",
      "populate[campaign][fields][1]": "sponsorshipModel",
      "populate[campaign][fields][2]": "documentId",
      "populate[campaign][populate][article][fields][0]": "title",
      "populate[campaign][populate][advertiser][fields][0]": "name",
      "pagination[limit]": String(SPONSORED_EXPORT_MAX_ROWS),
      "sort": "date:asc",
    });

    // Filtrer par statut campagne
    statusFilters.forEach((s, i) =>
      qs.set(`filters[campaign][status][$in][${i}]`, s)
    );

    const res = await sg(session.strapiToken, `/api/sponsored-analytics-dailies?${qs}`);
    const json = await res.json().catch(() => ({}));
    const dailies: any[] = json?.data ?? [];

    const header = row(
      "Date",
      "ID campagne",
      "Titre article",
      "Annonceur",
      "Modèle",
      "Vues",
      "Sessions uniques",
      "Clics sortants",
      "CTR (%)",
      "Conversions",
      "Dwell moyen (s)",
      "Lectures complètes",
      "Statut campagne"
    );

    const lines: string[] = [BOM + header];
    let count = 0;

    for (const d of dailies) {
      if (count >= SPONSORED_EXPORT_MAX_ROWS) break;
      const camp = d.campaign;
      lines.push(
        row(
          d.date ?? "",
          camp?.documentId ?? "",
          camp?.article?.title ?? "",
          camp?.advertiser?.name ?? "",
          camp?.sponsorshipModel ?? "",
          d.pageViews ?? 0,
          d.uniqueSessions ?? 0,
          d.outboundClicks ?? 0,
          typeof d.ctr === "number" ? d.ctr.toFixed(2) : "0.00",
          d.conversionCount ?? 0,
          d.avgDwellSeconds ?? 0,
          d.readCompleteCount ?? 0,
          camp?.status ?? ""
        )
      );
      count++;
    }

    const dateSlug = todayUTC();
    const filename = `export-sponsoring-global-${dateSlug}.csv`;

    return csvResponse(lines, filename);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const lines = [BOM + row("ERREUR", msg)];
    const filename = `export-global-erreur-${todayUTC()}.csv`;
    return csvResponse(lines, filename);
  }
}
