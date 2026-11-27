import type { Core } from '@strapi/strapi';

export type ReaderAccessResult = {
  allowed: boolean;
  reason: string;
  debug: Record<string, unknown>;
};

/**
 * Parité avec abonnement/lib/reader-access.ts — scénarios de référence :
 * 1. Abonnement perso couvrant la date → allowed, reason: period_match
 * 2. Abonnement org + sièges OK → allowed, reason: organization_period_match
 * 3. Abonnement org + sièges dépassés → denied, reason: organization_seats_exceeded
 * 4. Legacy expiry abonné → allowed, reason: subscriber_expiry_match
 * 5. Facture édition unique payée → allowed, reason: single_edition_invoice
 */
export function parseFrDateSafe(value: unknown): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value !== 'string' || value.trim().length === 0) {
    return null;
  }
  const trimmed = value.trim();
  const [datePart] = trimmed.split(' ');

  if (datePart.includes('/')) {
    const parts = datePart.split('/').map((chunk) => Number(chunk));
    if (parts.length === 3 && parts.every((p) => Number.isFinite(p))) {
      const [day, month, year] = parts;
      const date = new Date(year, month - 1, day, 0, 0, 0, 0);
      return Number.isNaN(date.getTime()) ? null : date;
    }
  }

  const iso = new Date(trimmed);
  return Number.isNaN(iso.getTime()) ? null : iso;
}

export function isEditionDateWithinPeriod(
  editionDateValue: unknown,
  startDateValue: unknown,
  endDateValue: unknown
): boolean {
  const editionDate = parseFrDateSafe(editionDateValue);
  const startDate = parseFrDateSafe(startDateValue);
  const endDate = parseFrDateSafe(endDateValue);
  if (!editionDate || !startDate || !endDate) {
    return false;
  }
  endDate.setHours(23, 59, 59, 999);
  return editionDate >= startDate && editionDate <= endDate;
}

function normalizeSubscriptionStatus(raw: Record<string, unknown>): string {
  const explicit =
    typeof raw.subscriptionStatus === 'string'
      ? raw.subscriptionStatus
      : typeof raw.status === 'string'
        ? raw.status
        : '';
  return explicit.trim().toLowerCase();
}

async function fetchSubscriptionsForSubscriber(
  strapi: Core.Strapi,
  subscriberId: string
): Promise<Array<Record<string, unknown>>> {
  const filtered = await (strapi.documents('api::subscription.subscription' as any) as any).findMany({
    filters: { subscriberId },
    limit: 200,
  });
  if (Array.isArray(filtered) && filtered.length > 0) {
    return filtered;
  }

  const all = await (strapi.documents('api::subscription.subscription' as any) as any).findMany({
    limit: 500,
  });
  return (all ?? []).filter(
    (row: Record<string, unknown>) => String(row.subscriberId ?? '') === subscriberId
  );
}

async function fetchOrganizationSubscriptions(
  strapi: Core.Strapi,
  organizationId: string
): Promise<Array<Record<string, unknown>>> {
  const rows = await (strapi.documents('api::subscription.subscription' as any) as any).findMany({
    filters: {
      organizationId,
      billingScope: 'organization',
    },
    limit: 50,
  });
  return rows ?? [];
}

async function countActiveOrganizationMembers(
  strapi: Core.Strapi,
  organizationId: string
): Promise<number> {
  const members = await (strapi.documents('api::subscriber.subscriber' as any) as any).findMany({
    filters: {
      organization: { documentId: organizationId },
      isActive: { $ne: false },
    },
    limit: 500,
  });
  return (members ?? []).filter((row: Record<string, unknown>) => {
    const status =
      typeof row.accountStatus === 'string' ? row.accountStatus.trim().toLowerCase() : '';
    return status !== 'suspendu';
  }).length;
}

function extractOrganizationId(subscriber: Record<string, unknown>): string | null {
  const org = subscriber.organization;
  if (typeof org === 'string' && org.trim()) return org.trim();
  if (org && typeof org === 'object' && !Array.isArray(org)) {
    const record = org as Record<string, unknown>;
    const docId = record.documentId ?? record.id;
    if (docId != null && String(docId).trim()) {
      return String(docId).trim();
    }
  }
  return null;
}

function subscriptionAllowsEdition(
  subscription: Record<string, unknown>,
  editionDateValue: unknown,
  paidSubscriptionIds: Set<string>
): boolean {
  const status = normalizeSubscriptionStatus(subscription);
  const subId = String(subscription.documentId ?? subscription.id ?? '');

  if (status === 'annulé' || status === 'suspendu') {
    return false;
  }

  if (status === 'en_attente') {
    if (!paidSubscriptionIds.has(subId)) {
      return false;
    }
  }

  return isEditionDateWithinPeriod(
    editionDateValue,
    subscription.startDate,
    subscription.endDate
  );
}

function legacySubscriberExpiryAccess(
  subscriber: Record<string, unknown>,
  editionDateValue: unknown
): boolean {
  const expiry = subscriber.expiry;
  if (typeof expiry !== 'string' || !expiry.trim()) {
    return false;
  }
  const editionDate = parseFrDateSafe(editionDateValue);
  const expiryDate = parseFrDateSafe(expiry);
  if (!editionDate || !expiryDate) {
    return false;
  }
  expiryDate.setHours(23, 59, 59, 999);
  return editionDate <= expiryDate;
}

async function fetchPaidInvoicesForSubscriber(
  strapi: Core.Strapi,
  subscriberId: string
): Promise<Array<Record<string, unknown>>> {
  const rows = await (strapi.documents('api::invoice.invoice' as any) as any).findMany({
    filters: {
      subscriberId,
      paymentStatus: 'Payée',
    },
    limit: 200,
  });
  return rows ?? [];
}

async function fetchSingleEditionInvoice(
  strapi: Core.Strapi,
  subscriberId: string,
  editionId: string
): Promise<Array<Record<string, unknown>>> {
  const rows = await (strapi.documents('api::invoice.invoice' as any) as any).findMany({
    filters: {
      subscriberId,
      paymentStatus: 'Payée',
      subscriptionId: `single-edition:${editionId}`,
    },
    limit: 1,
  });
  return rows ?? [];
}

export async function checkSubscriberReaderAccess(
  strapi: Core.Strapi,
  subscriberId: string,
  edition: Record<string, unknown>
): Promise<ReaderAccessResult> {
  const editionId = String(edition.documentId ?? edition.id ?? '');
  const editionDate = edition.date ?? edition.publishedAt ?? edition.title;
  const debug: Record<string, unknown> = {
    subscriberId,
    editionDate,
    editionDocumentId: edition.documentId ?? edition.id,
  };

  const subscriber = await (strapi.documents('api::subscriber.subscriber' as any) as any).findOne({
    documentId: subscriberId,
    populate: { organization: { fields: ['documentId'] } },
  });

  if (!subscriber) {
    return { allowed: false, reason: 'subscriber_not_found', debug };
  }

  if (subscriber.isActive === false) {
    return { allowed: false, reason: 'account_inactive', debug };
  }

  const accountStatus =
    typeof subscriber.accountStatus === 'string'
      ? subscriber.accountStatus.trim().toLowerCase()
      : '';
  debug.accountStatus = accountStatus;

  if (accountStatus === 'suspendu') {
    return { allowed: false, reason: 'account_suspended', debug };
  }

  const personalSubscriptions = await fetchSubscriptionsForSubscriber(strapi, subscriberId);
  const organizationId = extractOrganizationId(subscriber as Record<string, unknown>);
  const organizationSubscriptions = organizationId
    ? await fetchOrganizationSubscriptions(strapi, organizationId)
    : [];
  const subscriptions = [...personalSubscriptions, ...organizationSubscriptions];

  const paidInvoices = await fetchPaidInvoicesForSubscriber(strapi, subscriberId);
  const paidSubscriptionIds = new Set(
    paidInvoices
      .map((inv) => String(inv.subscriptionId ?? ''))
      .filter((id) => id.length > 0 && !id.startsWith('single-edition:'))
  );

  debug.subscriptions = subscriptions.map((s) => ({
    id: s.documentId ?? s.id,
    status: normalizeSubscriptionStatus(s),
    startDate: s.startDate,
    endDate: s.endDate,
    within: isEditionDateWithinPeriod(editionDate, s.startDate, s.endDate),
  }));

  const personalAccess = personalSubscriptions.some((subscription) =>
    subscriptionAllowsEdition(subscription, editionDate, paidSubscriptionIds)
  );

  if (personalAccess) {
    return { allowed: true, reason: 'period_match', debug };
  }

  if (organizationId && organizationSubscriptions.length > 0) {
    const orgAccess = organizationSubscriptions.some((subscription) =>
      subscriptionAllowsEdition(subscription, editionDate, paidSubscriptionIds)
    );
    if (orgAccess) {
      const activeOrgSub = organizationSubscriptions
        .filter((sub) => subscriptionAllowsEdition(sub, editionDate, paidSubscriptionIds))
        .sort((a, b) => {
          const endA = parseFrDateSafe(a.endDate)?.getTime() ?? 0;
          const endB = parseFrDateSafe(b.endDate)?.getTime() ?? 0;
          return endB - endA;
        })[0];
      const seatCount = Math.max(1, Number(activeOrgSub?.seatCount ?? 1));
      const seatsUsed = await countActiveOrganizationMembers(strapi, organizationId);
      debug.organizationAccess = { organizationId, seatCount, seatsUsed };
      if (seatsUsed <= seatCount) {
        return { allowed: true, reason: 'organization_period_match', debug };
      }
      return { allowed: false, reason: 'organization_seats_exceeded', debug };
    }
  }

  if (legacySubscriberExpiryAccess(subscriber as Record<string, unknown>, editionDate)) {
    debug.legacyExpiry = subscriber.expiry;
    return { allowed: true, reason: 'subscriber_expiry_match', debug };
  }

  if (editionId) {
    const singleInvoices = await fetchSingleEditionInvoice(strapi, subscriberId, editionId);
    if (singleInvoices.length > 0) {
      return { allowed: true, reason: 'single_edition_invoice', debug };
    }
  }

  return { allowed: false, reason: 'no_active_period_no_single_edition', debug };
}

export function assertReaderAccessApiAuth(ctx: { request: { header: Record<string, unknown> } }): boolean {
  const authHeader = String(ctx.request.header.authorization ?? '');
  return authHeader.startsWith('Bearer ') && authHeader.length > 7;
}
