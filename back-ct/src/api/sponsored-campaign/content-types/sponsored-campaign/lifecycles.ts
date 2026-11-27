import { errors } from '@strapi/utils';
import { validateCampaignLifecycleData } from '../../services/campaign-validation';

/**
 * CDC §M1.1 — Contrainte DB : un seul sponsored-campaign avec status IN
 * [scheduled, active, boost_ended] par article à la fois.
 *
 * Vérifiée en beforeCreate et beforeUpdate.
 * validateCampaignPayload appliquée en beforeCreate/beforeUpdate (§M2.4).
 */

const BLOCKING_STATUSES = ['draft', 'scheduled', 'active', 'boost_ended'];

export default {
  async beforeCreate(event: any) {
    event.params.data = await validateCampaignLifecycleData(event.params.data);

    const { article } = event.params.data;
    const articleId = resolveArticleId(article);
    if (!articleId) return;

    await assertNoBlockingCampaign(articleId, null);
  },

  async beforeUpdate(event: any) {
    const whereClause = event.params.where;
    const numericId: number | null = whereClause?.id ?? null;
    const documentId: string | null = whereClause?.documentId ?? null;

    const existing = await (strapi as any).db
      .query('api::sponsored-campaign.sponsored-campaign')
      .findOne({
        where: numericId ? { id: numericId } : { documentId },
        populate: ['article', 'advertiser'],
      });

    event.params.data = await validateCampaignLifecycleData(
      event.params.data,
      existing
    );

    const { article, status } = event.params.data;

    const articleChanging = article !== undefined;
    const statusBecomingBlocking =
      status !== undefined && BLOCKING_STATUSES.includes(status);

    if (!articleChanging && !statusBecomingBlocking) return;

    let resolvedArticleId = article ? resolveArticleId(article) : null;
    let excludeDocumentId = documentId ?? existing?.documentId ?? null;

    if (!resolvedArticleId && existing?.article) {
      resolvedArticleId = existing.article?.documentId ?? null;
    }

    if (!resolvedArticleId) return;

    await assertNoBlockingCampaign(resolvedArticleId, excludeDocumentId);
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extrait le documentId de l'article depuis les différentes formes
 * que Strapi peut envoyer : string brut, objet populé, connect/set syntax.
 */
function resolveArticleId(article: unknown): string | null {
  if (!article) return null;
  if (typeof article === 'string') return article;

  if (typeof article === 'object') {
    const a = article as Record<string, any>;

    // Objet populé direct { documentId: '...' }
    if (a.documentId) return a.documentId;

    // Syntax connect : { connect: [{ documentId: '...' }] }
    if (Array.isArray(a.connect) && a.connect.length > 0) {
      return a.connect[0]?.documentId ?? null;
    }

    // Syntax set : { set: [{ documentId: '...' }] }
    if (Array.isArray(a.set) && a.set.length > 0) {
      return a.set[0]?.documentId ?? null;
    }
  }

  return null;
}

/**
 * Lève une ApplicationError (→ 400 via Strapi) si une campagne avec
 * status IN [scheduled, active, boost_ended] existe déjà pour cet article.
 *
 * @param articleDocumentId  documentId de l'article cible
 * @param excludeDocumentId  documentId de la campagne en cours de mise à jour (à exclure)
 */
async function assertNoBlockingCampaign(
  articleDocumentId: string,
  excludeDocumentId: string | null
): Promise<void> {
  const articleRecord = await (strapi as any).db
    .query('api::article.article')
    .findOne({ where: { documentId: articleDocumentId } });

  if (!articleRecord) return;

  const where: Record<string, unknown> = {
    article: { id: { $eq: articleRecord.id } },
    status: { $in: BLOCKING_STATUSES },
  };

  if (excludeDocumentId) {
    where.documentId = { $ne: excludeDocumentId };
  }

  const conflicts: any[] = await (strapi as any).db
    .query('api::sponsored-campaign.sponsored-campaign')
    .findMany({ where, limit: 1 });

  if (conflicts.length > 0) {
    const existing = conflicts[0];
    const STATUS_LABELS: Record<string, string> = {
      draft: 'Brouillon', scheduled: 'Planifiée', active: 'Active',
      boost_ended: 'Boost expiré', completed: 'Terminée', cancelled: 'Annulée',
    };
    const statusLabel = STATUS_LABELS[existing.status] ?? existing.status;
    throw new errors.ApplicationError(
      `Cet article a déjà une campagne en cours (${statusLabel}). Terminez ou annulez cette campagne avant d'en créer une nouvelle.`,
      {
        details: {
          conflictingCampaignDocumentId: existing.documentId,
          conflictingCampaignStatus: existing.status,
        },
      }
    );
  }
}

/** @deprecated alias interne — conservé pour compatibilité tests */
async function assertNoActiveCampaign(
  articleDocumentId: string,
  excludeDocumentId: string | null
): Promise<void> {
  return assertNoBlockingCampaign(articleDocumentId, excludeDocumentId);
}
