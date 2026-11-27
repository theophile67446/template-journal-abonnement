import { factories } from '@strapi/strapi';

/**
 * CT-DOC-SPONSOR-001 §M10 — Contrôleur re-boost evergreen
 *
 * POST /api/sponsored-campaigns/:campaignId/reboost
 * Body : { durationHours: 24 | 48 | 72 | number }
 *
 * Pré-conditions vérifiées :
 *   - campagne existe, sponsorshipModel = evergreen
 *   - status ∈ { active, boost_ended }
 *   - durationHours ∈ [1 .. 168] (≤ 7 jours)
 *
 * Effets :
 *   1. Crée un sponsored-reboost (historique)
 *   2. Article : isFeatured=true, featuredUntil=now+durationHours
 *   3. Campagne : boostEndsAt=now+durationHours (lifecycle runner gère la fin)
 *   4. Lifecycle-log : action=reboost_started
 */
export default factories.createCoreController(
  'api::sponsored-reboost.sponsored-reboost',
  ({ strapi }) => ({
    async reboost(ctx: any) {
      const { campaignId } = ctx.params;
      const { durationHours } = ctx.request.body ?? {};

      // ── Validation body ──────────────────────────────────────────────────────
      const hours = Number(durationHours);
      if (!Number.isInteger(hours) || hours < 1 || hours > 168) {
        ctx.status = 400;
        ctx.body = {
          error: 'durationHours doit être un entier entre 1 et 168 (7 jours max).',
        };
        return;
      }

      // ── Charger la campagne avec article ────────────────────────────────────
      const campaign = await (strapi as any).db
        .query('api::sponsored-campaign.sponsored-campaign')
        .findOne({
          where: { documentId: campaignId },
          populate: ['article'],
        });

      if (!campaign) {
        ctx.status = 404;
        ctx.body = { error: 'Campagne introuvable.' };
        return;
      }

      // ── Vérification modèle (seul evergreen autorisé) ───────────────────────
      if (campaign.sponsorshipModel !== 'evergreen') {
        ctx.status = 400;
        ctx.body = {
          error: `Le re-boost n'est disponible que pour les campagnes evergreen (modèle actuel : ${campaign.sponsorshipModel}).`,
        };
        return;
      }

      // ── Vérification statut ──────────────────────────────────────────────────
      const ALLOWED_STATUSES = ['active', 'boost_ended'];
      if (!ALLOWED_STATUSES.includes(campaign.status)) {
        ctx.status = 400;
        ctx.body = {
          error: `Le re-boost est impossible sur une campagne en statut "${campaign.status}". Statuts autorisés : active, boost_ended.`,
        };
        return;
      }

      if (!campaign.article) {
        ctx.status = 422;
        ctx.body = { error: "La campagne n'a pas d'article lie." };
        return;
      }

      // ── Calcul des dates ─────────────────────────────────────────────────────
      const now = new Date();
      const endsAt = new Date(now.getTime() + hours * 60 * 60 * 1000);

      // ── 1. Créer le sponsored-reboost ────────────────────────────────────────
      const reboost = await (strapi as any).db
        .query('api::sponsored-reboost.sponsored-reboost')
        .create({
          data: {
            campaign:      campaign.id,
            startedAt:     now.toISOString(),
            durationHours: hours,
            endsAt:        endsAt.toISOString(),
            triggeredBy:   ctx.state?.user?.email ?? ctx.state?.user?.username ?? 'admin',
          },
        });

      // ── 2. Mettre à jour l'article (isFeatured + featuredUntil) ─────────────
      // isPermanentBadge (evergreen) n'est PAS touché — badge reste permanent
      await (strapi as any).db
        .query('api::article.article')
        .update({
          where: { id: campaign.article.id },
          data: {
            isFeatured:   true,
            featuredUntil: endsAt.toISOString(),
          },
        });

      // ── 3. Mettre à jour la campagne (boostEndsAt → lifecycle runner prend la main) ──
      await (strapi as any).db
        .query('api::sponsored-campaign.sponsored-campaign')
        .update({
          where: { id: campaign.id },
          data: {
            // Repasse en active si boost_ended (le re-boost réactive la mise en avant)
            status:      campaign.status === 'boost_ended' ? 'active' : campaign.status,
            boostEndsAt: endsAt.toISOString(),
            lastLifecycleRunAt: now.toISOString(),
          },
        });

      // ── 4. Lifecycle-log : reboost_started ──────────────────────────────────
      await (strapi as any).db
        .query('api::sponsored-lifecycle-log.sponsored-lifecycle-log')
        .create({
          data: {
            campaign:       campaign.id,
            action:         'reboost_started',
            previousStatus: campaign.status,
            newStatus:      campaign.status === 'boost_ended' ? 'active' : campaign.status,
            metadata: {
              durationHours,
              endsAt:        endsAt.toISOString(),
              reboostId:     reboost.id,
              triggeredBy:   ctx.state?.user?.email ?? ctx.state?.user?.username ?? 'admin',
            },
            executedAt: now.toISOString(),
          },
        });

      strapi.log.info(
        `[sponsored-reboost] Campagne ${campaignId} re-boostée pour ${hours}h (fin : ${endsAt.toISOString()})`
      );

      ctx.status = 200;
      ctx.body = {
        data: {
          reboostId:     reboost.documentId ?? reboost.id,
          campaignId,
          startedAt:     now.toISOString(),
          durationHours: hours,
          endsAt:        endsAt.toISOString(),
          newCampaignStatus: campaign.status === 'boost_ended' ? 'active' : campaign.status,
        },
      };
    },
  })
);
