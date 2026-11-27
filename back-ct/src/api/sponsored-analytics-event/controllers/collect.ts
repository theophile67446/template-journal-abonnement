/**
 * CT-DOC-SPONSOR-001 — API de collecte d'événements analytics (M4)
 *
 * POST /api/sponsored-analytics/collect
 * Public (pas d'auth) — protégé par validation campagne + rate limit sessionId.
 *
 * Règles :
 *   T-01  Événements APPEND-ONLY — jamais de UPDATE/DELETE.
 *   R-02  articleDocumentId + advertiserDocumentId dénormalisés à l'insertion.
 *   §M11.2 Campagne completed → 200 silencieux (ne pas révéler le statut).
 *   §M11.2 Jamais de données annonceur ou stats dans la réponse.
 *   §M11.2 CORS restreint à NEXT_PUBLIC_FRONT_URL via vérification Origin.
 */

import { SPONSORED_ANALYTICS_RATE_LIMIT } from '../../../config/sponsored-flags';

// ---------------------------------------------------------------------------
// Rate limiter en mémoire — bucket par sessionId (reset toutes les 60s)
// Suffisant en mono-instance ; remplacer par Redis en multi-instances.
// ---------------------------------------------------------------------------

interface RateBucket {
  count: number;
  resetAt: number; // timestamp ms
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
  if (bucket.count > SPONSORED_ANALYTICS_RATE_LIMIT) return true;

  return false;
}

// Nettoyage périodique pour éviter une fuite mémoire (toutes les 5 min)
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets.entries()) {
    if (now >= bucket.resetAt) rateBuckets.delete(key);
  }
}, 5 * 60 * 1000);

// ---------------------------------------------------------------------------
// Types payload
// ---------------------------------------------------------------------------

const VALID_EVENT_TYPES = [
  'page_view',
  'outbound_click',
  'read_progress',
  'read_complete',
] as const;

type EventType = (typeof VALID_EVENT_TYPES)[number];

interface CollectPayload {
  campaignId: string;
  eventType: EventType;
  sessionId: string;
  payload?: {
    url?: string;
    progressPct?: number;
    dwellSeconds?: number;
    referrer?: string;
    trackId?: string;
  };
}

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

export default ({ strapi }: { strapi: any }) => ({
  async collect(ctx: any) {
    // -- Vérification Origin (§M11.2) — même hostname accepté (VPS :443 / :444) --
    const allowedOrigins = (
      process.env.SPONSORED_ANALYTICS_ORIGINS ??
      process.env.NEXT_PUBLIC_FRONT_URL ??
      ""
    )
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const requestOrigin = ctx.get("origin") ?? ctx.get("referer") ?? "";
    if (allowedOrigins.length > 0 && requestOrigin) {
      let allowed = false;
      try {
        const reqUrl = new URL(requestOrigin);
        for (const entry of allowedOrigins) {
          const base = new URL(entry.startsWith("http") ? entry : `https://${entry}`);
          if (reqUrl.origin === base.origin || reqUrl.hostname === base.hostname) {
            allowed = true;
            break;
          }
        }
      } catch {
        allowed = allowedOrigins.some((entry) => requestOrigin.startsWith(entry));
      }
      if (!allowed) {
        ctx.status = 403;
        ctx.body = { ok: false };
        return;
      }
    }

    // -- Validation payload --
    const body = ctx.request.body as Partial<CollectPayload>;

    if (!body.campaignId || !body.eventType || !body.sessionId) {
      ctx.status = 400;
      ctx.body = { ok: false, error: 'campaignId, eventType et sessionId sont requis.' };
      return;
    }

    if (!(VALID_EVENT_TYPES as readonly string[]).includes(body.eventType)) {
      ctx.status = 400;
      ctx.body = {
        ok: false,
        error: `eventType invalide. Valeurs acceptées : ${VALID_EVENT_TYPES.join(', ')}.`,
      };
      return;
    }

    // -- Rate limiting par sessionId --
    if (isRateLimited(body.sessionId)) {
      ctx.status = 429;
      ctx.body = { ok: false };
      return;
    }

    // -- Charger la campagne PUBLIÉE avec article + annonceur (populate minimal) --
    // Utiliser le document service pour obtenir la version published ; le query
    // engine bas niveau peut retourner le brouillon de la campagne/Article et
    // alors publishedAt serait null, ce qui bloquerait silencieusement la collecte.
    const campaign = await strapi
      .documents('api::sponsored-campaign.sponsored-campaign')
      .findOne({
        documentId: body.campaignId,
        status: 'published',
        populate: ['article', 'advertiser'],
      });

    strapi.log.debug(
      `[sponsored-collect] campaignId=${body.campaignId} found=${!!campaign} status=${campaign?.status ?? 'n/a'} articlePublished=${!!campaign?.article?.publishedAt}`
    );

    // Campagne inexistante → 200 silencieux (§M11.2 — ne pas révéler)
    if (!campaign) {
      ctx.status = 200;
      ctx.body = { ok: true };
      return;
    }

    // Campagne completed/cancelled/draft → 200 silencieux
    if (!['active', 'boost_ended'].includes(campaign.status)) {
      ctx.status = 200;
      ctx.body = { ok: true };
      return;
    }

    // Article dépublié → ne pas collecter
    if (!campaign.article?.publishedAt) {
      strapi.log.debug(
        `[sponsored-collect] campaignId=${body.campaignId} rejected: article not published`
      );
      ctx.status = 200;
      ctx.body = { ok: true };
      return;
    }

    // -- Dénormalisation R-02 --
    const articleDocumentId: string = campaign.article?.documentId ?? '';
    const advertiserDocumentId: string = campaign.advertiser?.documentId ?? '';

    // -- Insertion événement (T-01 : append-only) --
    try {
      await strapi.db
        .query('api::sponsored-analytics-event.sponsored-analytics-event')
        .create({
          data: {
            campaign: campaign.id,
            articleDocumentId,
            advertiserDocumentId,
            eventType: body.eventType,
            eventAt: new Date().toISOString(),
            sessionId: body.sessionId,
            payload: body.payload ?? null,
          },
        });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      strapi.log.error(`[sponsored-collect] Erreur insertion event : ${msg}`);
      // Ne pas exposer l'erreur interne au client
      ctx.status = 200;
      ctx.body = { ok: true };
      return;
    }

    // -- Réponse minimale — jamais de données annonceur/stats --
    ctx.status = 200;
    ctx.body = { ok: true };
  },
});
