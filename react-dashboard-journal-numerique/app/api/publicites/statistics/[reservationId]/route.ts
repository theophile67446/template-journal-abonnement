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

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ reservationId: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { reservationId } = await params;
  const { searchParams } = new URL(req.url);
  const to = searchParams.get("to") ?? todayUTC();
  const from = searchParams.get("from") ?? daysAgo(30);

  try {
    const [eventsRes, reservationRes] = await Promise.all([
      strapiGet(
        session.strapiToken,
        `/api/ad-analytics-events?filters[reservationDocumentId][$eq]=${encodeURIComponent(reservationId)}&filters[eventAt][$gte]=${from}T00:00:00.000Z&filters[eventAt][$lte]=${to}T23:59:59.999Z&fields[0]=eventType&fields[1]=eventAt&fields[2]=sessionId&fields[3]=placementKey&fields[4]=reservationDocumentId&fields[5]=payload&populate[reservation][fields][0]=documentId&populate[reservation][fields][1]=headline&populate[reservation][fields][2]=booking_status&populate[reservation][fields][3]=start_date&populate[reservation][fields][4]=end_date&populate[reservation][fields][5]=total_price&populate[reservation][populate][ad_space][fields][0]=name&populate[reservation][populate][ad_space][fields][1]=placementKey&populate[reservation][populate][advertiser][fields][0]=company_name&pagination[limit]=10000&sort=eventAt:desc`
      ),
      strapiGet(
        session.strapiToken,
        `/api/ad-reservations?filters[documentId][$eq]=${encodeURIComponent(reservationId)}&populate[0]=ad_space&populate[1]=advertiser&pagination[limit]=1`
      ),
    ]);

    const events: RawAdEvent[] = (await safeJson(eventsRes)).data ?? [];
    const reservationList = (await safeJson(reservationRes)).data ?? [];
    const reservation = reservationList[0] ?? null;

    if (!reservation) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }

    const agg = aggregateAdEvents(events, from, to);
    const self = agg.topReservations.find((r) => r.documentId === reservationId) ?? {
      documentId: reservationId,
      headline: reservation.headline ?? "—",
      advertiserName: reservation.advertiser?.company_name ?? "—",
      placement: reservation.ad_space?.name ?? "—",
      impressions: 0,
      clicks: 0,
      uniqueSessions: 0,
      ctr: 0,
    };

    return NextResponse.json({
      period: { from, to },
      reservation: {
        documentId: reservation.documentId,
        headline: reservation.headline,
        booking_status: reservation.booking_status,
        start_date: reservation.start_date,
        end_date: reservation.end_date,
        total_price: reservation.total_price,
        ad_space: reservation.ad_space,
        advertiser: reservation.advertiser,
      },
      totals: {
        ...agg.totals,
        ...self,
      },
      dailySeries: agg.dailySeries,
      hourlyActivity: agg.hourlyActivity,
      topReferrers: agg.topReferrers,
    });
  } catch (err) {
    console.error("[publicites/statistics/reservation]", err);
    return NextResponse.json({ error: "Erreur chargement statistiques" }, { status: 500 });
  }
}
