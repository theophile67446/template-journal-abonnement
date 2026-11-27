/**
 * CT-DOC-SPONSOR-001 §M8.2b — Export CSV annonceur
 * GET /api/sponsored/exports/advertiser/[id]?from=YYYY-MM-DD&to=YYYY-MM-DD&includeCompleted=true
 *
 * Colonnes : campaignId, articleTitle, sponsorshipModel, startAt, endAt,
 *            priceAmountXAF, totalPageViews, totalOutboundClicks, avgCTR,
 *            totalConversions, campaignStatus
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

function row(...cells: unknown[]): string {
  return cells.map(csvEscape).join(";");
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

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getValidSession();
    if (!session) return sessionExpiredResponse();

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const from             = searchParams.get("from") ?? daysAgo(90);
    const to               = searchParams.get("to")   ?? todayUTC();
    const includeCompleted = searchParams.get("includeCompleted") !== "false";

    // Récupérer le nom de l'annonceur pour le contexte
    let advertiserName = "";
    try {
      const advNameRes = await sg(
        session.strapiToken,
        `/api/advertisers?filters[documentId][$eq]=${encodeURIComponent(id)}&fields[0]=company_name&pagination[limit]=1`
      );
      const advNameJson = await advNameRes.json().catch(() => ({}));
      advertiserName = String(advNameJson?.data?.[0]?.company_name ?? "");
    } catch { /* silencieux */ }

    const header = row(
      "ID campagne",
      "Titre article",
      "Modèle",
      "Début",
      "Fin",
      "Montant HT (XAF)",
      "Total vues",
      "Total clics",
      "CTR moyen (%)",
      "Total conversions",
      "Statut"
    );

    const statusFilters = includeCompleted
      ? ["draft", "scheduled", "active", "boost_ended", "completed", "cancelled"]
      : ["draft", "scheduled", "active", "boost_ended", "cancelled"];

    const qs = new URLSearchParams({
      "filters[advertiser][documentId][$eq]": id,
      "pagination[limit]": String(SPONSORED_EXPORT_MAX_ROWS),
      "sort": "createdAt:desc",
      "populate[article][fields][0]": "title",
      "populate[article][fields][1]": "documentId",
      "fields[0]": "status",
      "fields[1]": "sponsorshipModel",
      "fields[2]": "startAt",
      "fields[3]": "endAt",
      "fields[4]": "priceAmount",
      "fields[5]": "priceCurrency",
    });
    statusFilters.forEach((s, i) => qs.set(`filters[status][$in][${i}]`, s));

    const campRes = await sg(session.strapiToken, `/api/sponsored-campaigns?${qs}`);
    const campJson = await campRes.json().catch(() => ({}));
    const campaigns: any[] = campJson?.data ?? [];

    if (campaigns.length === 0) {
      // Vérifier que l'annonceur existe
      const advRes = await sg(
        session.strapiToken,
        `/api/advertisers?filters[documentId][$eq]=${encodeURIComponent(id)}&fields[0]=name&pagination[limit]=1`
      );
      const advJson = await advRes.json().catch(() => ({}));
      if (!advJson?.data?.[0]) {
        const lines = [BOM + header, row("", "ANNONCEUR INTROUVABLE", "", "", "", "", "", "", "", "", "")];
        const filename = `annonceur-introuvable-${todayUTC()}.csv`;
        return csvResponse(lines, filename);
      }
      // Annonceur existe mais 0 campagne dans la période
      const lines = [BOM + header, row("", `Aucune campagne pour "${advertiserName || id}" sur la période ${from} → ${to}`, "", "", "", "", "", "", "", "", "")];
      const filename = `annonceur-${id.slice(0, 8)}-${todayUTC()}.csv`;
      return csvResponse(lines, filename);
    }

    // Pour chaque campagne, agréger les stats daily dans la période
    const statsPromises = campaigns.map(async (camp: any) => {
      const dailyQs = new URLSearchParams({
        "filters[campaign][documentId][$eq]": camp.documentId,
        "filters[date][$gte]": from,
        "filters[date][$lte]": to,
        "fields[0]": "pageViews",
        "fields[1]": "outboundClicks",
        "fields[2]": "ctr",
        "fields[3]": "conversionCount",
        "pagination[limit]": "500",
      });
      const res = await sg(session.strapiToken, `/api/sponsored-analytics-dailies?${dailyQs}`);
      const json = await res.json().catch(() => ({}));
      const dailies: any[] = json?.data ?? [];

      const totalPV   = dailies.reduce((s: number, d: any) => s + (d.pageViews ?? 0), 0);
      const totalCl   = dailies.reduce((s: number, d: any) => s + (d.outboundClicks ?? 0), 0);
      const totalConv = dailies.reduce((s: number, d: any) => s + (d.conversionCount ?? 0), 0);
      const avgCTR    = totalPV > 0 ? Math.round((totalCl / totalPV) * 10000) / 100 : 0;

      return { camp, totalPV, totalCl, avgCTR, totalConv };
    });

    const rows = await Promise.all(statsPromises);

    const lines: string[] = [BOM + header];

    for (const { camp, totalPV, totalCl, avgCTR, totalConv } of rows) {
      lines.push(
        row(
          camp.documentId,
          camp.article?.title ?? "",
          camp.sponsorshipModel ?? "",
          camp.startAt ? camp.startAt.slice(0, 10) : "",
          camp.endAt   ? camp.endAt.slice(0, 10)   : "",
          camp.priceAmount ?? "",
          totalPV,
          totalCl,
          avgCTR.toFixed(2),
          totalConv,
          camp.status ?? ""
        )
      );
    }

    const safeName = advertiserName
      ? advertiserName.replace(/[^a-zA-Z0-9\u00C0-\u024F\s-]/g, "").trim().slice(0, 40)
      : id.slice(0, 8);
    const filename = `annonceur-${safeName}-${todayUTC()}.csv`;

    return csvResponse(lines, filename);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const lines = [BOM + row("ERREUR", msg)];
    const filename = `annonceur-erreur-${todayUTC()}.csv`;
    return csvResponse(lines, filename);
  }
}
