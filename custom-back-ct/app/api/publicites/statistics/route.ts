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

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { searchParams } = new URL(req.url);
  const to = searchParams.get("to") ?? todayUTC();
  const from = searchParams.get("from") ?? daysAgo(30);
  const filterEspace = searchParams.get("espace") ?? "";
  const filterAnnonceur = searchParams.get("annonceur") ?? "";

  try {
    // Build events query with optional filters
    let eventsPath =
      `/api/ad-analytics-events?filters[eventAt][$gte]=${from}T00:00:00.000Z&filters[eventAt][$lte]=${to}T23:59:59.999Z` +
      `&fields[0]=eventType&fields[1]=eventAt&fields[2]=sessionId&fields[3]=placementKey&fields[4]=reservationDocumentId&fields[5]=payload` +
      `&populate[reservation][fields][0]=documentId&populate[reservation][fields][1]=headline&populate[reservation][fields][2]=booking_status` +
      `&populate[reservation][populate][ad_space][fields][0]=name&populate[reservation][populate][ad_space][fields][1]=placementKey` +
      `&populate[reservation][populate][advertiser][fields][0]=company_name&populate[reservation][populate][advertiser][fields][1]=documentId` +
      `&pagination[limit]=10000&sort=eventAt:desc`;

    if (filterEspace) {
      eventsPath += `&filters[reservation][ad_space][placementKey][$eq]=${encodeURIComponent(filterEspace)}`;
    }
    if (filterAnnonceur) {
      eventsPath += `&filters[reservation][advertiser][company_name][$eq]=${encodeURIComponent(filterAnnonceur)}`;
    }

    // Reservations query with optional filters
    let reservationsPath = `/api/ad-reservations?fields[0]=booking_status&fields[1]=total_price&pagination[limit]=500`;
    if (filterEspace) {
      reservationsPath += `&filters[ad_space][placementKey][$eq]=${encodeURIComponent(filterEspace)}`;
    }
    if (filterAnnonceur) {
      reservationsPath += `&filters[advertiser][company_name][$eq]=${encodeURIComponent(filterAnnonceur)}`;
    }

    // Fetch all ad spaces and advertisers for filter options
    const [eventsRes, reservationsRes, spacesRes, advertisersRes] = await Promise.all([
      strapiGet(session.strapiToken, eventsPath),
      strapiGet(session.strapiToken, reservationsPath),
      strapiGet(session.strapiToken, `/api/ad-spaces?fields[0]=name&fields[1]=placementKey&pagination[limit]=100&sort=name:asc`),
      strapiGet(session.strapiToken, `/api/ad-advertisers?fields[0]=company_name&pagination[limit]=200&sort=company_name:asc`),
    ]);

    const events: RawAdEvent[] = (await safeJson(eventsRes)).data ?? [];
    const reservations: Record<string, unknown>[] = (await safeJson(reservationsRes)).data ?? [];
    const spaces: { placementKey?: string; name?: string }[] = (await safeJson(spacesRes)).data ?? [];
    const advertisers: { company_name?: string }[] = (await safeJson(advertisersRes)).data ?? [];

    const statusCount: Record<string, number> = {};
    let totalRevenue = 0;
    let activeReservations = 0;

    for (const r of reservations) {
      const s = String(r.booking_status ?? "unknown");
      statusCount[s] = (statusCount[s] ?? 0) + 1;
      if (s === "active" || s === "confirmed") activeReservations += 1;
      if (["active", "confirmed", "completed"].includes(s)) {
        totalRevenue += Number(r.total_price) || 0;
      }
    }

    const agg = aggregateAdEvents(events, from, to);

    // Build filter options lists
    const espaceOptions = spaces
      .filter((s) => s.placementKey)
      .map((s) => ({ key: s.placementKey!, label: s.name ?? s.placementKey! }));

    const annonceurOptions = advertisers
      .filter((a) => a.company_name)
      .map((a) => ({ label: a.company_name! }));

    return NextResponse.json({
      period: { from, to },
      filters: { espace: filterEspace, annonceur: filterAnnonceur },
      filterOptions: { espaces: espaceOptions, annonceurs: annonceurOptions },
      totals: {
        ...agg.totals,
        totalReservations: reservations.length,
        activeReservations,
        totalRevenue,
      },
      dailySeries: agg.dailySeries,
      hourlyActivity: agg.hourlyActivity,
      topReservations: agg.topReservations.slice(0, 50),
      topPlacements: agg.topPlacements,
      topAdvertisers: agg.topAdvertisers.slice(0, 20),
      topReferrers: agg.topReferrers,
      statusCount,
    });
  } catch (err) {
    console.error("[publicites/statistics]", err);
    return NextResponse.json({ error: "Erreur chargement statistiques" }, { status: 500 });
  }
}
