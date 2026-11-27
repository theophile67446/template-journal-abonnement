import type { Core } from '@strapi/strapi';

type RawSubscription = Record<string, unknown>;

export type EntitlementsStatus =
  | 'actif'
  | 'expire'
  | 'aucun'
  | 'en_attente'
  | 'suspendu'
  | 'annule';

export type SubscriberEntitlements = {
  digitalArticles: boolean;
  pdfEditions: boolean;
  status: EntitlementsStatus;
  expiresAt: string | null;
  planCode: string | null;
};

function parseFrDateSafe(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const trimmed = value.trim();
  const slash = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slash) {
    const day = Number(slash[1]);
    const month = Number(slash[2]);
    const year = Number(slash[3]);
    const date = new Date(year, month - 1, day);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const iso = new Date(trimmed);
  return Number.isNaN(iso.getTime()) ? null : iso;
}

function normalizeDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function normalizeSubscriptionStatus(raw: RawSubscription): string {
  const explicit =
    typeof raw.subscriptionStatus === 'string'
      ? raw.subscriptionStatus
      : typeof raw.status === 'string'
        ? raw.status
        : '';
  return explicit.trim().toLowerCase();
}

/** Aligné expo-abonnement-numerique/lib/helpers.ts — deriveEffectiveSubscriptionStatus */
export function deriveEffectiveSubscriptionStatus(
  subscription: RawSubscription,
  today = new Date()
): EntitlementsStatus {
  const status = normalizeSubscriptionStatus(subscription);
  if (status === 'suspendu') return 'suspendu';
  if (status === 'en_attente') return 'en_attente';
  if (status === 'annulé' || status === 'annule') return 'annule';

  const t = normalizeDay(today);
  const startDate = parseFrDateSafe(subscription.startDate);
  const endDate = parseFrDateSafe(subscription.endDate);
  if (!startDate || !endDate) return 'en_attente';

  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(0, 0, 0, 0);
  if (startDate > t) return 'en_attente';
  if (endDate < t) return 'expire';
  return 'actif';
}

export function resolveOfferEntitlements(
  offerName: string,
  offerDescription = ''
): { digitalArticles: boolean; pdfEditions: boolean } {
  const text = `${offerName} ${offerDescription}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/integral|integrale|combine|complet/.test(text)) {
    return { digitalArticles: true, pdfEditions: true };
  }

  const hasDigital = /article|numerique|digital|premium|lecture/.test(text);
  const hasPdf = /kiosque|pdf|journal|edition/.test(text);

  if (hasDigital && hasPdf) return { digitalArticles: true, pdfEditions: true };
  if (hasDigital) return { digitalArticles: true, pdfEditions: false };
  if (hasPdf) return { digitalArticles: false, pdfEditions: true };

  return { digitalArticles: false, pdfEditions: true };
}

function pickActiveSubscription(
  subscriptions: RawSubscription[],
  today = new Date()
): RawSubscription | null {
  const actives = subscriptions
    .filter((sub) => deriveEffectiveSubscriptionStatus(sub, today) === 'actif')
    .sort((a, b) => {
      const endA = parseFrDateSafe(a.endDate)?.getTime() ?? 0;
      const endB = parseFrDateSafe(b.endDate)?.getTime() ?? 0;
      return endB - endA;
    });
  return actives[0] ?? null;
}

async function fetchOfferMeta(
  strapi: Core.Strapi,
  offerId: string | null
): Promise<{ name?: string; description?: string } | null> {
  if (!offerId) return null;

  const byDoc = await (strapi.documents('api::subscription-offer.subscription-offer' as any) as any).findMany({
    filters: { documentId: offerId },
    limit: 1,
    fields: ['name', 'description'],
  });
  let row = byDoc?.[0];
  if (row) {
    return {
      name: typeof row.name === 'string' ? row.name : undefined,
      description: typeof row.description === 'string' ? row.description : undefined,
    };
  }

  try {
    row = await (strapi.documents('api::subscription-offer.subscription-offer' as any) as any).findOne({
      documentId: offerId,
      fields: ['name', 'description'],
    });
  } catch {
    row = null;
  }

  if (!row) return null;
  return {
    name: typeof row.name === 'string' ? row.name : undefined,
    description: typeof row.description === 'string' ? row.description : undefined,
  };
}

async function fetchSubscriptionsForSubscriber(
  strapi: Core.Strapi,
  subscriberId: string
): Promise<RawSubscription[]> {
  const filtered = await (strapi.documents('api::subscription.subscription' as any) as any).findMany({
    filters: { subscriberId },
    limit: 200,
  });
  if (Array.isArray(filtered) && filtered.length > 0) return filtered;

  const all = await (strapi.documents('api::subscription.subscription' as any) as any).findMany({
    limit: 500,
  });
  return (all ?? []).filter((row: RawSubscription) => String(row.subscriberId ?? '') === subscriberId);
}

async function fetchOrganizationSubscriptions(
  strapi: Core.Strapi,
  organizationId: string
): Promise<RawSubscription[]> {
  const res = await (strapi.documents('api::subscription.subscription' as any) as any).findMany({
    filters: {
      organizationId,
      billingScope: 'organization',
    },
    limit: 50,
  });
  return res ?? [];
}

function extractOrganizationId(subscriber: Record<string, unknown>): string | null {
  const org = subscriber.organization;
  if (typeof org === 'string' && org.trim()) return org.trim();
  if (org && typeof org === 'object' && !Array.isArray(org)) {
    const record = org as Record<string, unknown>;
    const docId = record.documentId ?? record.id;
    if (docId != null && String(docId).trim()) return String(docId).trim();
  }
  return null;
}

export function buildSubscriberEntitlements(
  active: RawSubscription | null,
  offerMeta?: { name?: string; description?: string } | null
): SubscriberEntitlements {
  if (!active) {
    return {
      digitalArticles: false,
      pdfEditions: false,
      status: 'aucun',
      expiresAt: null,
      planCode: null,
    };
  }

  const status = deriveEffectiveSubscriptionStatus(active);
  const offerName =
    offerMeta?.name || (typeof active.offer === 'string' ? active.offer : '') || '';
  const offerDescription = offerMeta?.description || '';
  const { digitalArticles, pdfEditions } = resolveOfferEntitlements(offerName, offerDescription);

  const planCode =
    (typeof active.offerId === 'string' && active.offerId) ||
    (active.offerId != null ? String(active.offerId) : null) ||
    (typeof active.offer === 'string' && active.offer ? active.offer : null);

  const expiresAt =
    typeof active.endDate === 'string' && active.endDate.trim() ? active.endDate.trim() : null;

  const isActive = status === 'actif';

  return {
    digitalArticles: isActive ? digitalArticles : false,
    pdfEditions: isActive ? pdfEditions : false,
    status,
    expiresAt,
    planCode,
  };
}

export async function resolveSubscriberEntitlements(
  strapi: Core.Strapi,
  subscriberId: string
): Promise<SubscriberEntitlements> {
  const subscriber = await (strapi.documents('api::subscriber.subscriber' as any) as any).findOne({
    documentId: subscriberId,
    populate: { organization: { fields: ['documentId'] } },
  });

  if (!subscriber) {
    return buildSubscriberEntitlements(null);
  }

  const personal = await fetchSubscriptionsForSubscriber(strapi, subscriberId);
  const organizationId = extractOrganizationId(subscriber as Record<string, unknown>);
  const organization = organizationId
    ? await fetchOrganizationSubscriptions(strapi, organizationId)
    : [];
  const allSubscriptions = [...personal, ...organization];
  const active = pickActiveSubscription(allSubscriptions);

  const offerId =
    active && active.offerId != null ? String(active.offerId) : null;
  const offerMeta = await fetchOfferMeta(strapi, offerId);

  return buildSubscriberEntitlements(active, offerMeta);
}
