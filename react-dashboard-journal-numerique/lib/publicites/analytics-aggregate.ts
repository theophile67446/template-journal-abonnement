/**
 * Agrégation analytics publicités depuis Strapi ad-analytics-events
 */

export function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

export function daysAgo(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export type DailyAgg = {
  date: string;
  impressions: number;
  clicks: number;
  uniqueSessions: number;
};

export function emptyDaily(date: string): DailyAgg {
  return { date, impressions: 0, clicks: 0, uniqueSessions: 0 };
}

export function fillDateRange(from: string, to: string, map: Map<string, DailyAgg>): DailyAgg[] {
  const out: DailyAgg[] = [];
  const cur = new Date(`${from}T12:00:00.000Z`);
  const end = new Date(`${to}T12:00:00.000Z`);
  while (cur <= end) {
    const key = cur.toISOString().slice(0, 10);
    out.push(map.get(key) ?? emptyDaily(key));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

export interface RawAdEvent {
  eventType?: string;
  eventAt?: string;
  sessionId?: string;
  placementKey?: string;
  reservationDocumentId?: string;
  payload?: { referrer?: string; placementKey?: string };
  reservation?: {
    documentId?: string;
    headline?: string;
    booking_status?: string;
    ad_space?: { name?: string; placementKey?: string };
    advertiser?: { company_name?: string; documentId?: string };
  };
}

export function aggregateAdEvents(events: RawAdEvent[], from: string, to: string) {
  const dailyMap = new Map<string, DailyAgg & { sessions: Set<string> }>();
  const reservationStats: Record<
    string,
    {
      documentId: string;
      headline: string;
      advertiserName: string;
      placement: string;
      impressions: number;
      clicks: number;
      sessions: Set<string>;
    }
  > = {};
  const placementStats: Record<string, { placementKey: string; impressions: number; clicks: number }> = {};
  const advertiserStats: Record<string, { name: string; impressions: number; clicks: number }> = {};
  const referrerCount: Record<string, number> = {};
  const hourlyActivity = Array.from({ length: 24 }, (_, hour) => ({ hour, events: 0 }));

  let totalImpressions = 0;
  let totalClicks = 0;
  const globalSessions = new Set<string>();

  for (const e of events) {
    const at = String(e.eventAt ?? "");
    const date = at.slice(0, 10);
    if (date < from || date > to) continue;

    const type = String(e.eventType ?? "");
    const sessionId = String(e.sessionId ?? "");
    const resDocId =
      e.reservationDocumentId ??
      e.reservation?.documentId ??
      "";

    if (!dailyMap.has(date)) {
      dailyMap.set(date, { ...emptyDaily(date), sessions: new Set() });
    }
    const day = dailyMap.get(date)!;

    if (type === "impression") {
      day.impressions += 1;
      totalImpressions += 1;
    } else if (type === "click") {
      day.clicks += 1;
      totalClicks += 1;
    }

    if (sessionId) {
      day.sessions.add(sessionId);
      globalSessions.add(sessionId);
    }

    const hour = new Date(at).getHours();
    if (hour >= 0 && hour < 24) hourlyActivity[hour].events += 1;

    const placement =
      e.placementKey ??
      e.payload?.placementKey ??
      e.reservation?.ad_space?.placementKey ??
      "—";

    if (!placementStats[placement]) {
      placementStats[placement] = { placementKey: placement, impressions: 0, clicks: 0 };
    }
    if (type === "impression") placementStats[placement].impressions += 1;
    if (type === "click") placementStats[placement].clicks += 1;

    const advName = e.reservation?.advertiser?.company_name ?? "—";
    if (advName !== "—") {
      if (!advertiserStats[advName]) {
        advertiserStats[advName] = { name: advName, impressions: 0, clicks: 0 };
      }
      if (type === "impression") advertiserStats[advName].impressions += 1;
      if (type === "click") advertiserStats[advName].clicks += 1;
    }

    if (resDocId) {
      if (!reservationStats[resDocId]) {
        reservationStats[resDocId] = {
          documentId: resDocId,
          headline: e.reservation?.headline ?? resDocId,
          advertiserName: advName,
          placement: e.reservation?.ad_space?.name ?? placement,
          impressions: 0,
          clicks: 0,
          sessions: new Set(),
        };
      }
      const rs = reservationStats[resDocId];
      if (type === "impression") rs.impressions += 1;
      if (type === "click") rs.clicks += 1;
      if (sessionId) rs.sessions.add(sessionId);
    }

    const referrer = e.payload?.referrer;
    if (referrer) referrerCount[referrer] = (referrerCount[referrer] ?? 0) + 1;
  }

  const dailySeries = fillDateRange(from, to, dailyMap).map((d) => {
    const raw = dailyMap.get(d.date);
    const sessions = raw?.sessions.size ?? 0;
    const impressions = raw?.impressions ?? 0;
    const clicks = raw?.clicks ?? 0;
    return {
      date: d.date,
      impressions,
      clicks,
      uniqueSessions: sessions,
      ctr: impressions > 0 ? round2((clicks / impressions) * 100) : 0,
    };
  });

  const topReservations = Object.values(reservationStats)
    .map((r) => ({
      documentId: r.documentId,
      headline: r.headline,
      advertiserName: r.advertiserName,
      placement: r.placement,
      impressions: r.impressions,
      clicks: r.clicks,
      uniqueSessions: r.sessions.size,
      ctr: r.impressions > 0 ? round2((r.clicks / r.impressions) * 100) : 0,
    }))
    .sort((a, b) => b.impressions - a.impressions);

  const topPlacements = Object.values(placementStats)
    .map((p) => ({
      ...p,
      ctr: p.impressions > 0 ? round2((p.clicks / p.impressions) * 100) : 0,
    }))
    .sort((a, b) => b.impressions - a.impressions);

  const topAdvertisers = Object.values(advertiserStats)
    .map((a) => ({
      ...a,
      ctr: a.impressions > 0 ? round2((a.clicks / a.impressions) * 100) : 0,
    }))
    .sort((a, b) => b.impressions - a.impressions);

  const topReferrers = Object.entries(referrerCount)
    .map(([referrer, count]) => ({ referrer, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    totals: {
      totalImpressions,
      totalClicks,
      uniqueSessions: globalSessions.size,
      avgCTR: totalImpressions > 0 ? round2((totalClicks / totalImpressions) * 100) : 0,
      eventsCollected: events.length,
    },
    dailySeries,
    hourlyActivity,
    topReservations,
    topPlacements,
    topAdvertisers,
    topReferrers,
  };
}
