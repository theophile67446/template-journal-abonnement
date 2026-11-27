/**
 * Validation create/update campagne — branchée sur lifecycles Strapi (§M2.4).
 */
import { errors } from '@strapi/utils';
import { validateCampaignPayload, type SponsoredCampaign } from './lifecycle-rules';

function resolveRelationId(rel: unknown): string | null {
  if (!rel) return null;
  if (typeof rel === 'string') return rel;
  if (typeof rel === 'object') {
    const r = rel as Record<string, unknown>;
    if (typeof r.documentId === 'string') return r.documentId;
    const connect = r.connect as Array<{ documentId?: string }> | undefined;
    if (connect?.[0]?.documentId) return connect[0].documentId;
    const set = r.set as Array<{ documentId?: string }> | undefined;
    if (set?.[0]?.documentId) return set[0].documentId;
  }
  return null;
}

export async function validateCampaignLifecycleData(
  data: Record<string, unknown>,
  existing?: Record<string, unknown> | null
): Promise<Record<string, unknown>> {
  const merged: Partial<SponsoredCampaign> = {
    sponsorshipModel: (data.sponsorshipModel ?? existing?.sponsorshipModel) as SponsoredCampaign['sponsorshipModel'],
    status: (data.status ?? existing?.status ?? 'draft') as SponsoredCampaign['status'],
    startAt: (data.startAt ?? existing?.startAt) as string,
    endAt: data.endAt !== undefined ? (data.endAt as string | null) : (existing?.endAt as string | null),
    boostDays: Number(data.boostDays ?? existing?.boostDays ?? 0),
    isPermanentBadge: Boolean(data.isPermanentBadge ?? existing?.isPermanentBadge ?? false),
    article: data.article
      ? ({ documentId: resolveRelationId(data.article) ?? undefined } as SponsoredCampaign['article'])
      : existing?.article
        ? ({ documentId: resolveRelationId(existing.article) ?? undefined } as SponsoredCampaign['article'])
        : undefined,
    advertiser: data.advertiser
      ? ({ documentId: resolveRelationId(data.advertiser) ?? undefined } as SponsoredCampaign['advertiser'])
      : existing?.advertiser
        ? ({ documentId: resolveRelationId(existing.advertiser) ?? undefined } as SponsoredCampaign['advertiser'])
        : undefined,
  };

  const result = validateCampaignPayload(merged);
  if (!result.valid) {
    throw new errors.ValidationError(result.errors.join(' '));
  }

  return { ...data, ...result.corrections };
}
