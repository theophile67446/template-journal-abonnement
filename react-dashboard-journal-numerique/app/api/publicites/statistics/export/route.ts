import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import {
  aggregateAdEvents,
  daysAgo,
  todayUTC,
  type RawAdEvent,
} from "@/lib/publicites/analytics-aggregate";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";

function strapiGet(token: string, path: string) {
  return fetch(`${STRAPI}${path}`, {
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
}

async function safeJson(res: Response) {
  if (!res.ok) return {};
  return res.json().catch(() => ({}));
}

function escCsv(v: string | number | null | undefined): string {
  const s = String(v ?? "");
  if (s.includes(";") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function buildCsv(rows: string[][]): string {
  return "﻿" + rows.map((r) => r.map(escCsv).join(";")).join("\n");
}

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { searchParams } = new URL(req.url);
  const to = searchParams.get("to") ?? todayUTC();
  const from = searchParams.get("from") ?? daysAgo(30);
  const filterEspace = searchParams.get("espace") ?? "";
  const filterAnnonceur = searchParams.get("annonceur") ?? "";
  const section = searchParams.get("section") ?? "all";

  try {
    let eventsPath =
      `/api/ad-analytics-events?filters[eventAt][$gte]=${from}T00:00:00.000Z&filters[eventAt][$lte]=${to}T23:59:59.999Z` +
      `&fields[0]=eventType&fields[1]=eventAt&fields[2]=sessionId&fields[3]=placementKey&fields[4]=reservationDocumentId&fields[5]=payload` +
      `&populate[reservation][fields][0]=documentId&populate[reservation][fields][1]=headline&populate[reservation][fields][2]=booking_status` +
      `&populate[reservation][populate][ad_space][fields][0]=name&populate[reservation][populate][ad_space][fields][1]=placementKey` +
      `&populate[reservation][populate][advertiser][fields][0]=company_name` +
      `&pagination[limit]=10000&sort=eventAt:desc`;

    if (filterEspace) eventsPath += `&filters[reservation][ad_space][placementKey][$eq]=${encodeURIComponent(filterEspace)}`;
    if (filterAnnonceur) eventsPath += `&filters[reservation][advertiser][company_name][$eq]=${encodeURIComponent(filterAnnonceur)}`;

    let reservationsPath = `/api/ad-reservations?fields[0]=booking_status&fields[1]=total_price&pagination[limit]=500`;
    if (filterEspace) reservationsPath += `&filters[ad_space][placementKey][$eq]=${encodeURIComponent(filterEspace)}`;
    if (filterAnnonceur) reservationsPath += `&filters[advertiser][company_name][$eq]=${encodeURIComponent(filterAnnonceur)}`;

    const [eventsRes, reservationsRes] = await Promise.all([
      strapiGet(session.strapiToken, eventsPath),
      strapiGet(session.strapiToken, reservationsPath),
    ]);

    const events: RawAdEvent[] = (await safeJson(eventsRes)).data ?? [];
    const reservations: Record<string, unknown>[] = (await safeJson(reservationsRes)).data ?? [];

    const agg = aggregateAdEvents(events, from, to);

    const meta = [
      ["Rapport statistiques publicitaires", "", ""],
      ["Periode", `${from} au ${to}`, ""],
      ...(filterEspace ? [["Espace filtre", filterEspace, ""]] : []),
      ...(filterAnnonceur ? [["Annonceur filtre", filterAnnonceur, ""]] : []),
      ["Genere le", new Date().toLocaleString("fr-FR"), ""],
      [],
    ] as string[][];

    let rows: string[][] = [];

    if (section === "reservations" || section === "all") {
      rows.push(
        [],
        ["=== TOP RESERVATIONS ==="],
        ["Publicite", "Annonceur", "Espace", "Impressions", "Clics", "CTR (%)"],
      );
      for (const r of agg.topReservations) {
        rows.push([r.headline, r.advertiserName, r.placement, String(r.impressions), String(r.clicks), String(r.ctr)]);
      }
    }

    if (section === "espaces" || section === "all") {
      rows.push(
        [],
        ["=== PERFORMANCE PAR ESPACE ==="],
        ["Espace (placementKey)", "Impressions", "Clics", "CTR (%)"],
      );
      for (const p of agg.topPlacements) {
        rows.push([p.placementKey, String(p.impressions), String(p.clicks), String(p.ctr)]);
      }
    }

    if (section === "annonceurs" || section === "all") {
      rows.push(
        [],
        ["=== TOP ANNONCEURS ==="],
        ["Annonceur", "Impressions", "Clics", "CTR (%)"],
      );
      for (const a of agg.topAdvertisers) {
        rows.push([a.name, String(a.impressions), String(a.clicks), String(a.ctr)]);
      }
    }

    if (section === "serie" || section === "all") {
      rows.push(
        [],
        ["=== SERIE JOURNALIERE ==="],
        ["Date", "Impressions", "Clics", "Sessions uniques", "CTR (%)"],
      );
      for (const d of agg.dailySeries) {
        rows.push([d.date, String(d.impressions), String(d.clicks), String(d.uniqueSessions), String(d.ctr)]);
      }
    }

    if (section === "totaux" || section === "all") {
      const t = agg.totals;
      const statRes: Record<string, number> = {};
      let totalRevenue = 0;
      let activeRes = 0;
      for (const r of reservations) {
        const s = String(r.booking_status ?? "unknown");
        statRes[s] = (statRes[s] ?? 0) + 1;
        if (s === "active" || s === "confirmed") activeRes += 1;
        if (["active", "confirmed", "completed"].includes(s)) totalRevenue += Number(r.total_price) || 0;
      }

      rows.push(
        [],
        ["=== TOTAUX ==="],
        ["Indicateur", "Valeur"],
        ["Impressions totales", String(t.totalImpressions)],
        ["Clics totaux", String(t.totalClicks)],
        ["CTR moyen (%)", String(t.avgCTR)],
        ["Sessions uniques", String(t.uniqueSessions)],
        ["Reservations actives", String(activeRes)],
        ["Total reservations", String(reservations.length)],
        ["Revenus (FCFA)", String(Math.round(totalRevenue))],
      );
    }

    const csv = buildCsv([...meta, ...rows]);
    const filename = `stats-pub_${from}_${to}${filterEspace ? `_${filterEspace}` : ""}${filterAnnonceur ? `_${filterAnnonceur}` : ""}.csv`;

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error("[publicites/statistics/export]", err);
    return NextResponse.json({ error: "Erreur export" }, { status: 500 });
  }
}
