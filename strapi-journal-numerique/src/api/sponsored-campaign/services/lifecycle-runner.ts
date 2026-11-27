/**
 * CT-DOC-SPONSOR-001 — Lifecycle runner (M3)
 *
 * Moteur d'exécution des transitions automatiques de campagnes sponsorisées.
 * Appelé par le cron toutes les 15 min (PROMPT 3.2) et par la route manuelle
 * POST /api/sponsored-campaigns/run-lifecycle (PROMPT 3.2).
 *
 * IDEMPOTENCE (§M3.2) : chaque transition vérifie l'état courant en DB avant
 * toute mutation — une relance ne produit pas de double transition.
 *
 * ISOLATION (§M3.1) : chaque campagne est traitée dans son propre try/catch —
 * une erreur sur une campagne n'interrompt pas les autres.
 */

import type { Core } from '@strapi/strapi';
import {
  applyCampaignStart,
  applyBoostEnd,
  applyCampaignEnd,
  applyCampaignCancel,
  type SponsoredCampaign,
  type ArticleRef,
  type CampaignMutation,
} from './lifecycle-rules';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LifecycleResult {
  processed: number;
  transitions: TransitionRecord[];
  errors: ErrorRecord[];
}

interface TransitionRecord {
  campaignDocumentId: string;
  action: string;
  previousStatus: string;
  newStatus: string;
}

interface ErrorRecord {
  campaignDocumentId: string;
  action: string;
  message: string;
}

type TransitionAction = 'campaign_start' | 'boost_end' | 'campaign_end' | 'campaign_cancelled';

// ---------------------------------------------------------------------------
// Point d'entrée principal
// ---------------------------------------------------------------------------

export async function runLifecycleTick(
  strapiInstance: Core.Strapi
): Promise<LifecycleResult> {
  const now = new Date();
  const result: LifecycleResult = { processed: 0, transitions: [], errors: [] };

  strapiInstance.log.info('[sponsored-lifecycle] Tick démarré');

  // 1. Charger toutes les campagnes candidates avec article populé
  const campaigns = await (strapiInstance as any).db
    .query('api::sponsored-campaign.sponsored-campaign')
    .findMany({
      where: { status: { $in: ['scheduled', 'active', 'boost_ended'] } },
      populate: ['article'],
    });

  strapiInstance.log.info(
    `[sponsored-lifecycle] ${campaigns.length} campagne(s) candidate(s)`
  );

  // 2. Traiter chaque campagne de façon isolée
  for (const raw of campaigns) {
    result.processed++;

    const campaign = raw as SponsoredCampaign & {
      id: number;
      documentId: string;
    };
    const article = (raw.article ?? null) as (ArticleRef & { id: number }) | null;

    try {
      await processCampaign(strapiInstance, campaign, article, now, result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      strapiInstance.log.error(
        `[sponsored-lifecycle] Erreur inattendue campagne ${campaign.documentId}: ${msg}`
      );
      result.errors.push({
        campaignDocumentId: campaign.documentId,
        action: 'unknown',
        message: msg,
      });
    }
  }

  strapiInstance.log.info(
    `[sponsored-lifecycle] Tick terminé — ${result.transitions.length} transition(s), ${result.errors.length} erreur(s)`
  );

  return result;
}

export interface ActivateCampaignResult {
  documentId: string;
  status: string;
  activated: boolean;
  message: string;
}

const TRACKING_STATUSES = new Set(['active', 'boost_ended']);

/**
 * Activation manuelle d'une campagne (draft/scheduled → active via lifecycle).
 * Utilise db.query + processCampaign — pas l'API REST document (JWT admin).
 */
export async function activateCampaignByDocumentId(
  strapiInstance: Core.Strapi,
  documentId: string,
  options: { immediate?: boolean } = {}
): Promise<ActivateCampaignResult> {
  const immediate = options.immediate !== false;
  const now = new Date();

  const load = async () =>
    (strapiInstance as any).db.query('api::sponsored-campaign.sponsored-campaign').findOne({
      where: { documentId },
      populate: ['article'],
    });

  let raw = await load();
  if (!raw) {
    throw new Error('Campagne introuvable');
  }

  if (['cancelled', 'completed'].includes(raw.status)) {
    throw new Error(
      `Impossible d'activer une campagne ${raw.status === 'completed' ? 'terminée' : 'annulée'}.`
    );
  }

  if (TRACKING_STATUSES.has(raw.status)) {
    return {
      documentId,
      status: raw.status,
      activated: true,
      message: 'La campagne est déjà active.',
    };
  }

  const patch: Record<string, unknown> = {};
  if (raw.status === 'draft') {
    patch.status = 'scheduled';
  }

  if (immediate) {
    const startAt = raw.startAt ? new Date(raw.startAt) : null;
    if (!startAt || startAt > now) {
      patch.startAt = now.toISOString();
    }
    if (raw.status === 'draft' || !patch.status) {
      patch.status = 'scheduled';
    }
  }

  if (Object.keys(patch).length > 0) {
    await (strapiInstance as any).db
      .query('api::sponsored-campaign.sponsored-campaign')
      .update({
        where: { id: raw.id },
        data: patch,
      });
    raw = await load();
    if (!raw) {
      throw new Error('Campagne introuvable après mise à jour');
    }
  }

  const result: LifecycleResult = { processed: 1, transitions: [], errors: [] };
  const campaign = raw as SponsoredCampaign & { id: number; documentId: string };
  const article = (raw.article ?? null) as (ArticleRef & { id: number }) | null;

  await processCampaign(strapiInstance, campaign, article, now, result);

  if (result.errors.length > 0) {
    throw new Error(result.errors[0]?.message ?? 'Échec activation lifecycle');
  }

  const final = await load();
  const status = final?.status ?? 'scheduled';

  return {
    documentId,
    status,
    activated: TRACKING_STATUSES.has(status),
    message: TRACKING_STATUSES.has(status)
      ? 'Campagne activée — le tracking analytics est actif.'
      : 'Campagne planifiée — le tracking démarrera à la date de début.',
  };
}

export interface CancelCampaignResult {
  documentId: string;
  status: string;
  message: string;
}

/** Annulation manuelle — revert article + log lifecycle. */
export async function cancelCampaignByDocumentId(
  strapiInstance: Core.Strapi,
  documentId: string
): Promise<CancelCampaignResult> {
  const raw = await (strapiInstance as any).db
    .query('api::sponsored-campaign.sponsored-campaign')
    .findOne({
      where: { documentId },
      populate: ['article'],
    });

  if (!raw) {
    throw new Error('Campagne introuvable');
  }

  if (raw.status === 'cancelled') {
    return {
      documentId,
      status: 'cancelled',
      message: 'La campagne est déjà annulée.',
    };
  }

  if (raw.status === 'completed') {
    throw new Error('Impossible d\'annuler une campagne terminée.');
  }

  const result: LifecycleResult = { processed: 1, transitions: [], errors: [] };
  const campaign = raw as SponsoredCampaign & { id: number; documentId: string };
  const article = (raw.article ?? null) as (ArticleRef & { id: number }) | null;

  await applyTransition(
    strapiInstance,
    campaign,
    article,
    'campaign_cancelled',
    applyCampaignCancel(campaign, article ?? {}),
    result
  );

  if (result.errors.length > 0) {
    throw new Error(result.errors[0]?.message ?? 'Échec annulation campagne');
  }

  return {
    documentId,
    status: 'cancelled',
    message: 'Campagne annulée — article remis en état normal.',
  };
}

// ---------------------------------------------------------------------------
// Traitement d'une campagne individuelle
// ---------------------------------------------------------------------------

async function processCampaign(
  strapiInstance: Core.Strapi,
  campaign: SponsoredCampaign & { id: number; documentId: string },
  article: (ArticleRef & { id: number }) | null,
  now: Date,
  result: LifecycleResult
): Promise<void> {
  const startAt = campaign.startAt ? new Date(campaign.startAt) : null;
  const boostEndsAt = campaign.boostEndsAt ? new Date(campaign.boostEndsAt) : null;
  const endAt = campaign.endAt ? new Date(campaign.endAt) : null;

  // --- Transition 1 : scheduled → active (démarrage campagne) ---
  if (campaign.status === 'scheduled' && startAt && now >= startAt) {
    await applyTransition(
      strapiInstance,
      campaign,
      article,
      'campaign_start',
      applyCampaignStart(campaign, article ?? {}),
      result
    );
    return; // Une seule transition par tick par campagne
  }

  // --- Transition 2 : boost expiré ---
  // Idempotence : vérifier isFeatured sur l'article avant d'appliquer
  if (
    boostEndsAt &&
    now >= boostEndsAt &&
    article?.isFeatured === true &&
    (campaign.status === 'active' || campaign.status === 'boost_ended')
  ) {
    await applyTransition(
      strapiInstance,
      campaign,
      article,
      'boost_end',
      applyBoostEnd(campaign, article ?? {}),
      result
    );
    return;
  }

  // --- Transition 3 : fin de campagne (endAt atteint) ---
  if (
    endAt &&
    now >= endAt &&
    campaign.status !== 'completed' &&
    campaign.status !== 'cancelled'
  ) {
    await applyTransition(
      strapiInstance,
      campaign,
      article,
      'campaign_end',
      applyCampaignEnd(campaign, article ?? {}),
      result
    );
  }

  // --- Resynchronisation des champs dénormalisés sur l'article (R-02) ---
  // Même sans transition, les champs sponsoredCampaignDocumentId / Status doivent
  // refléter la campagne courante, sinon le tracker front ne s'active pas.
  if (article && TRACKING_STATUSES.has(campaign.status)) {
    await (strapiInstance as any).db
      .query('api::article.article')
      .update({
        where: { id: article.id },
        data: {
          sponsoredCampaignDocumentId: campaign.documentId,
          sponsoredCampaignStatus: campaign.status,
          sponsoredBadgeActive: true,
          isSponsored: true,
        },
      });
  }
}

// ---------------------------------------------------------------------------
// Application d'une mutation + log
// ---------------------------------------------------------------------------

async function applyTransition(
  strapiInstance: Core.Strapi,
  campaign: SponsoredCampaign & { id: number; documentId: string },
  article: (ArticleRef & { id: number }) | null,
  action: TransitionAction,
  mutation: CampaignMutation,
  result: LifecycleResult
): Promise<void> {
  const previousStatus = campaign.status;

  try {
    // Mettre à jour la campagne
    if (Object.keys(mutation.campaign).length > 0) {
      await (strapiInstance as any).db
        .query('api::sponsored-campaign.sponsored-campaign')
        .update({
          where: { id: campaign.id },
          data: {
            ...mutation.campaign,
            lastLifecycleRunAt: new Date().toISOString(),
          },
        });
    }

    // Mettre à jour l'article
    if (article && Object.keys(mutation.article).length > 0) {
      const newCampaignStatus = (mutation.campaign.status as string) ?? previousStatus;
      await (strapiInstance as any).db
        .query('api::article.article')
        .update({
          where: { id: article.id },
          data: {
            ...mutation.article,
            sponsoredCampaignDocumentId: campaign.documentId,
            sponsoredCampaignStatus: newCampaignStatus,
          },
        });
    }

    // Gérer le publish state de l'article (modèle 4 : unpublish)
    if (mutation.articlePublishState && article) {
      if (mutation.articlePublishState === 'unpublish') {
        await (strapiInstance as any).db
          .query('api::article.article')
          .update({
            where: { id: article.id },
            data: { publishedAt: null },
          });
      } else if (mutation.articlePublishState === 'publish') {
        const current = await (strapiInstance as any).db
          .query('api::article.article')
          .findOne({ where: { id: article.id } });
        if (current && !current.publishedAt) {
          await (strapiInstance as any).db
            .query('api::article.article')
            .update({
              where: { id: article.id },
              data: { publishedAt: new Date().toISOString() },
            });
        }
      }
    }

    const newStatus = (mutation.campaign.status as string) ?? previousStatus;

    // Créer l'entrée de log (R-05)
    await (strapiInstance as any).db
      .query('api::sponsored-lifecycle-log.sponsored-lifecycle-log')
      .create({
        data: {
          campaign: campaign.id,
          action,
          previousStatus,
          newStatus,
          metadata: {
            articleId: article?.id ?? null,
            articleDocumentId: (article as any)?.documentId ?? null,
            publishState: mutation.articlePublishState ?? null,
          },
          executedAt: new Date().toISOString(),
        },
      });

    strapiInstance.log.info(
      `[sponsored-lifecycle] ${campaign.documentId} : ${action} (${previousStatus} → ${newStatus})`
    );

    result.transitions.push({
      campaignDocumentId: campaign.documentId,
      action,
      previousStatus,
      newStatus,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    strapiInstance.log.error(
      `[sponsored-lifecycle] Échec ${action} sur ${campaign.documentId}: ${msg}`
    );
    result.errors.push({
      campaignDocumentId: campaign.documentId,
      action,
      message: msg,
    });
  }
}
