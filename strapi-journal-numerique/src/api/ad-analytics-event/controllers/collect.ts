/**
 * POST /api/ad-analytics/collect — collecte publique impressions / clics
 */
import { AD_ANALYTICS_RATE_LIMIT } from '../../../config/ad-flags';

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

function isRateLimited(sessionId: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(sessionId);

  if (!bucket || now >= bucket.resetAt) {
    rateBuckets.set(sessionId, { count: 1, resetAt: now + 60_000 });
    return false;
  }

  bucket.count++;
  return bucket.count > AD_ANALYTICS_RATE_LIMIT;
}

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets.entries()) {
    if (now >= bucket.resetAt) rateBuckets.delete(key);
  }
}, 5 * 60 * 1000);

const VALID_EVENT_TYPES = ['impression', 'click'] as const;
type EventType = (typeof VALID_EVENT_TYPES)[number];

interface CollectPayload {
  reservationId: string;
  eventType: EventType;
  sessionId: string;
  payload?: {
    placementKey?: string;
    referrer?: string;
    url?: string;
  };
}

function isReservationActive(reservation: {
  booking_status?: string;
  start_date?: string;
  end_date?: string;
}): boolean {
  const status = reservation.booking_status ?? '';
  if (!['confirmed', 'active'].includes(status)) return false;

  const today = new Date().toISOString().slice(0, 10);
  const start = reservation.start_date?.slice(0, 10);
  const end = reservation.end_date?.slice(0, 10);
  if (start && start > today) return false;
  if (end && end < today) return false;
  return true;
}

export default ({ strapi }: { strapi: any }) => ({
  async collect(ctx: any) {
    const allowedOrigin = process.env.NEXT_PUBLIC_FRONT_URL ?? '';
    const requestOrigin = ctx.get('origin') ?? ctx.get('referer') ?? '';
    if (allowedOrigin && requestOrigin && !requestOrigin.startsWith(allowedOrigin)) {
      ctx.status = 403;
      ctx.body = { ok: false };
      return;
    }

    const body = ctx.request.body as Partial<CollectPayload>;
    if (!body.reservationId || !body.eventType || !body.sessionId) {
      ctx.status = 400;
      ctx.body = { ok: false, error: 'reservationId, eventType et sessionId sont requis.' };
      return;
    }

    if (!(VALID_EVENT_TYPES as readonly string[]).includes(body.eventType)) {
      ctx.status = 400;
      ctx.body = { ok: false, error: 'eventType invalide.' };
      return;
    }

    if (isRateLimited(body.sessionId)) {
      ctx.status = 429;
      ctx.body = { ok: false };
      return;
    }

    const reservation = await strapi.db
      .query('api::ad-reservation.ad-reservation')
      .findOne({
        where: { documentId: body.reservationId },
        populate: ['ad_space', 'advertiser'],
      });

    if (!reservation || !isReservationActive(reservation)) {
      ctx.status = 200;
      ctx.body = { ok: true };
      return;
    }

    const placementKey =
      body.payload?.placementKey ??
      reservation.ad_space?.placementKey ??
      reservation.ad_space?.placement ??
      '';

    try {
      await strapi.db.query('api::ad-analytics-event.ad-analytics-event').create({
        data: {
          reservation: reservation.id,
          reservationDocumentId: reservation.documentId,
          placementKey,
          advertiserDocumentId: reservation.advertiser?.documentId ?? '',
          eventType: body.eventType,
          eventAt: new Date().toISOString(),
          sessionId: body.sessionId,
          payload: body.payload ?? null,
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      strapi.log.error(`[ad-collect] Erreur insertion event : ${msg}`);
    }

    ctx.status = 200;
    ctx.body = { ok: true };
  },
});
