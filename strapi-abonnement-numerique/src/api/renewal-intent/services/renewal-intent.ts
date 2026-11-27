import { factories } from '@strapi/strapi';
import { extractOrganizationDocumentId } from '../../../utils/organization-link';

const uid = 'api::renewal-intent.renewal-intent';
const organizationUid = 'api::organization.organization';
const transactionUid = 'api::payment-transaction.payment-transaction';
const subscriberUid = 'api::subscriber.subscriber';
const offerUid = 'api::subscription-offer.subscription-offer';
const subscriptionUid = 'api::subscription.subscription';
const invoiceUid = 'api::invoice.invoice';

const DAY_MS = 24 * 60 * 60 * 1000;
const SUBSCRIBER_RENEWAL_WINDOW_DAYS = 60;

function pad(value: number) {
    return String(value).padStart(2, '0');
}

function formatFrDate(date: Date) {
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function parseDate(value?: string | null) {
    if (!value) return null;
    const [datePart] = String(value).split(' ');
    const parts = datePart.includes('/')
        ? datePart.split('/').map(Number)
        : datePart.split('-').map(Number).reverse();

    if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) {
        return null;
    }

    return new Date(parts[2], parts[1] - 1, parts[0]);
}

function addMonths(date: Date, months: number) {
    const next = new Date(date);
    next.setMonth(next.getMonth() + Math.max(1, months || 1));
    return next;
}

function addDays(date: Date, days: number) {
    const next = new Date(date);
    next.setDate(next.getDate() + days);
    return next;
}

function generateReference(prefix: string) {
    const now = new Date();
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `${prefix}-${stamp}-${suffix}`;
}

function offerSupportsOrganization(offer: any) {
    const billingType = offer?.billingType ?? 'individual';
    return billingType === 'organization' || billingType === 'both';
}

function resolveSeatCount(offer: any, requested?: unknown) {
    const max = Number(offer?.maxSeats ?? 0) > 0 ? Number(offer.maxSeats) : undefined;
    const base = Math.max(1, Number(requested ?? offer?.defaultSeatCount ?? 1) || 1);
    return max ? Math.min(base, max) : base;
}

function computeOrganizationAmount(offer: any, seatCount: number) {
    const perSeat =
        Number(offer?.pricePerSeat ?? 0) > 0
            ? Number(offer.pricePerSeat)
            : Number(offer?.priceNum ?? 0);
    const amountNum = perSeat * Math.max(1, seatCount);
    return {
        amountNum,
        amount: `${amountNum.toLocaleString('fr-FR')} FCFA`,
    };
}

async function createActivityLog(strapi: any, entry: { actor: string; action: string; target: string; ip?: string }) {
    try {
        await strapi.service('api::activity-log.activity-log' as any).create({
            data: {
                actor: entry.actor,
                action: entry.action,
                target: entry.target,
                date: new Date().toISOString(),
                ip: entry.ip ?? '',
            },
        });
    } catch (error) {
        strapi.log.warn(`[renewal-intent] Audit log non bloquant: ${error instanceof Error ? error.message : String(error)}`);
    }
}

export default factories.createCoreService(uid as any, ({ strapi }) => ({
    async createIntent(payload: any, actor: { actorId?: string; actorType?: string; ip?: string } = {}) {
        const subscriberId = String(payload?.subscriberId ?? actor.actorId ?? '');
        const offerId = String(payload?.offerId ?? '');

        if (!subscriberId || !offerId) {
            return { ok: false, error: 'missing_payload', message: 'Abonné et offre requis.' };
        }

        if (actor.actorType === 'subscriber' && actor.actorId && actor.actorId !== subscriberId) {
            return { ok: false, error: 'forbidden', message: 'Vous ne pouvez renouveler que votre propre compte.' };
        }

        const billingScope = payload?.billingScope === 'organization' ? 'organization' : 'individual';

        const [subscriber, offer] = await Promise.all([
            (strapi.documents(subscriberUid as any) as any).findOne({
                documentId: subscriberId,
                populate: ['organization'],
            }),
            (strapi.documents(offerUid as any) as any).findOne({ documentId: offerId }),
        ]);

        if (!subscriber || subscriber.deletedAt || subscriber.isActive === false) {
            return { ok: false, error: 'subscriber_not_found', message: 'Abonné introuvable ou inactif.' };
        }

        if (!offer || offer.active === false) {
            return { ok: false, error: 'offer_unavailable', message: 'Offre indisponible.' };
        }

        if (billingScope === 'organization' && !offerSupportsOrganization(offer)) {
            return {
                ok: false,
                error: 'offer_not_organization',
                message: 'Cette offre ne peut pas être facturée à une organisation.',
            };
        }

        const organizationId =
            extractOrganizationDocumentId(payload?.organizationId) ??
            extractOrganizationDocumentId(subscriber.organization);

        if (billingScope === 'organization' && !organizationId) {
            return {
                ok: false,
                error: 'organization_required',
                message: 'Aucune organisation associée à ce compte.',
            };
        }

        if (billingScope === 'organization') {
            const payerRole = subscriber.organizationRole ?? 'member';
            if (payerRole !== 'org_admin' && payerRole !== 'billing') {
                return {
                    ok: false,
                    error: 'forbidden',
                    message: 'Seuls les administrateurs ou responsables facturation peuvent payer pour l\'organisation.',
                };
            }
        }

        const seatCount =
            billingScope === 'organization' ? resolveSeatCount(offer, payload?.seatCount) : 1;

        const pendingFilters =
            billingScope === 'organization' && organizationId
                ? {
                      organizationId,
                      billingScope: 'organization',
                      intentStatus: { $in: ['draft', 'pending_payment', 'paid'] },
                  }
                : {
                      subscriberId,
                      billingScope: { $ne: 'organization' },
                      intentStatus: { $in: ['draft', 'pending_payment', 'paid'] },
                  };

        const pendingIntents = await (strapi.documents(uid as any) as any).findMany({
            filters: pendingFilters,
            limit: 1,
        });

        if (pendingIntents?.[0]) {
            return {
                ok: false,
                error: 'renewal_already_pending',
                message: 'Un réabonnement est déjà en cours de vérification.',
            };
        }

        const subscriptionFilters =
            billingScope === 'organization' && organizationId
                ? { organizationId, billingScope: 'organization' }
                : { subscriberId, billingScope: { $ne: 'organization' } };

        const existingSubscriptions = await (strapi.documents(subscriptionUid as any) as any).findMany({
            filters: subscriptionFilters,
            limit: -1,
        });

        if (
            billingScope === 'individual' &&
            actor.actorType === 'subscriber' &&
            (existingSubscriptions ?? []).some((subscription: any) => subscription.subscriptionStatus === 'en_attente')
        ) {
            return {
                ok: false,
                error: 'renewal_already_pending',
                message: 'Un réabonnement est déjà en cours de vérification.',
            };
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const latestEnd = (existingSubscriptions ?? [])
            .map((subscription: any) => parseDate(subscription.endDate))
            .filter((date: Date | null): date is Date => !!date)
            .sort((a: Date, b: Date) => b.getTime() - a.getTime())[0];
        const stackRenewal = !!latestEnd && latestEnd.getTime() >= today.getTime();
        if (actor.actorType === 'subscriber' && stackRenewal && latestEnd) {
            const daysUntilExpiry = Math.ceil((latestEnd.getTime() - today.getTime()) / DAY_MS);
            if (daysUntilExpiry > SUBSCRIBER_RENEWAL_WINDOW_DAYS) {
                return {
                    ok: false,
                    error: 'renewal_too_early',
                    message: `Renouvellement possible à partir du ${formatFrDate(addDays(latestEnd, -SUBSCRIBER_RENEWAL_WINDOW_DAYS))}.`,
                };
            }
        }
        const startDate = stackRenewal ? new Date(latestEnd.getTime() + DAY_MS) : today;
        const endDate = addMonths(startDate, Number(offer.durationMonths ?? 1));
        const now = new Date();
        const sourceChannel = payload?.sourceChannel ?? (actor.actorType === 'admin' ? 'admin' : 'web');
        const expiresAt = new Date(
            now.getTime() + (sourceChannel === 'web' ? 60 * 60 * 1000 : 7 * DAY_MS)
        ).toISOString();

        const pricing =
            billingScope === 'organization'
                ? computeOrganizationAmount(offer, seatCount)
                : { amount: offer.price ?? '', amountNum: Number(offer.priceNum ?? 0) };

        const intent = await (strapi.documents(uid as any) as any).create({
            data: {
                subscriberId,
                subscriberEmail: subscriber.email ?? '',
                offerId,
                offerName: offer.name ?? '',
                amount: pricing.amount,
                amountNum: pricing.amountNum,
                currency: 'XAF',
                startDate: formatFrDate(startDate),
                endDate: formatFrDate(endDate),
                renewalMode: stackRenewal ? 'stack' : 'new',
                intentStatus: 'pending_payment',
                createdBy: actor.actorType === 'admin' ? 'admin' : 'subscriber',
                createdByAdmin: actor.actorType === 'admin' ? actor.actorId : '',
                sourceChannel,
                expiresAt,
                billingScope,
                organizationId: billingScope === 'organization' ? organizationId : null,
                seatCount,
            } as any,
        });

        await createActivityLog(strapi, {
            actor: actor.actorType === 'admin' ? 'Admin' : 'Abonné',
            action: 'Création intention renouvellement',
            target: `${subscriber.email ?? subscriberId} - ${offer.name ?? offerId}`,
            ip: actor.ip,
        });

        return { ok: true, data: intent };
    },

    async initiatePayment(intentId: string, payload: any, actor: { actorId?: string; actorType?: string; ip?: string } = {}) {
        const intent = await (strapi.documents(uid as any) as any).findOne({ documentId: intentId });
        if (!intent) {
            return { ok: false, error: 'not_found', message: 'Intention de renouvellement introuvable.' };
        }

        if (actor.actorType === 'subscriber' && actor.actorId && actor.actorId !== intent.subscriberId) {
            return { ok: false, error: 'forbidden', message: 'Cette intention appartient à un autre compte.' };
        }

        const idempotencyKey = String(payload?.idempotencyKey ?? `${intentId}:${payload?.method ?? 'manual'}:${payload?.phoneNumber ?? ''}`);
        const existing = await (strapi.documents(transactionUid as any) as any).findMany({
            filters: { idempotencyKey },
            limit: 1,
        });

        if (existing?.[0]) {
            return { ok: true, data: existing[0], idempotent: true };
        }

        const method = payload?.method ?? 'manual';
        const provider =
            payload?.provider ??
            (method === 'momo' ? 'mtn_momo' : method === 'om' ? 'orange_money' : method === 'card' ? 'stripe' : 'manual');
        const internalReference = generateReference('CTPAY');
        const transaction = await (strapi.documents(transactionUid as any) as any).create({
            data: {
                renewalIntentId: intentId,
                subscriberId: intent.subscriberId,
                provider,
                method,
                amount: intent.amount ?? '',
                amountNum: Number(intent.amountNum ?? 0),
                currency: intent.currency ?? 'XAF',
                phoneNumber: payload?.phoneNumber ?? '',
                transactionStatus: provider === 'manual' ? 'pending_provider' : 'pending_user_action',
                internalReference,
                idempotencyKey,
                attempts: 1,
                lastCheckedAt: new Date().toISOString(),
                expiresAt: intent.expiresAt,
                rawProviderPayload: {
                    mode: 'simulated_provider_pending',
                    message: 'En attente de confirmation opérateur ou validation admin.',
                    ...(payload?.rawProviderPayload && typeof payload.rawProviderPayload === 'object'
                        ? payload.rawProviderPayload
                        : {}),
                },
            } as any,
        });

        await createActivityLog(strapi, {
            actor: actor.actorType === 'admin' ? 'Admin' : 'Abonné',
            action: 'Initialisation paiement renouvellement',
            target: internalReference,
            ip: actor.ip,
        });

        return { ok: true, data: transaction };
    },

    async activatePaidTransaction(transactionId: string, actor: { actorId?: string; actorType?: string; ip?: string } = {}) {
        const transaction = await (strapi.documents(transactionUid as any) as any).findOne({ documentId: transactionId });
        if (!transaction) {
            return { ok: false, error: 'not_found', message: 'Transaction introuvable.' };
        }

        const intent = await (strapi.documents(uid as any) as any).findOne({ documentId: transaction.renewalIntentId });
        if (!intent) {
            return { ok: false, error: 'intent_not_found', message: 'Intention de renouvellement introuvable.' };
        }

        if (transaction.subscriptionId && transaction.invoiceId) {
            return { ok: true, data: { transaction, alreadyActivated: true } };
        }

        const now = new Date().toISOString();
        const isOrganizationContract = intent.billingScope === 'organization' && intent.organizationId;
        let subscriberName = intent.subscriberEmail ?? '';

        if (isOrganizationContract) {
            const organization = await (strapi.documents(organizationUid as any) as any).findOne({
                documentId: intent.organizationId,
            });
            if (organization?.name) {
                subscriberName = String(organization.name);
            }
        }

        const subscription = await (strapi.documents(subscriptionUid as any) as any).create({
            data: {
                subscriberId: intent.subscriberId,
                subscriberName,
                offerId: intent.offerId,
                offer: intent.offerName,
                startDate: intent.startDate,
                endDate: intent.endDate,
                subscriptionStatus: 'actif',
                amount: intent.amount,
                paymentMethod: transaction.method,
                renewalIntentId: intent.documentId,
                source: actor.actorType === 'admin' ? 'admin' : 'subscriber',
                activationReason: actor.actorType === 'admin' ? 'Validation admin du paiement' : 'Paiement confirmé',
                activatedAt: now,
                billingScope: isOrganizationContract ? 'organization' : 'individual',
                organizationId: isOrganizationContract ? intent.organizationId : null,
                seatCount: isOrganizationContract ? Number(intent.seatCount ?? 1) : 1,
            } as any,
        });
        const invoice = await (strapi.documents(invoiceUid as any) as any).create({
            data: {
                reference: generateReference('CTFACT'),
                subscriberId: intent.subscriberId,
                subscriptionId: subscription.documentId,
                organizationId: isOrganizationContract ? intent.organizationId : null,
                date: formatFrDate(new Date()),
                period: `${intent.startDate} - ${intent.endDate}`,
                amount: intent.amount,
                paymentStatus: 'Payée',
                paymentTransactionId: transaction.documentId,
                paymentProvider: transaction.provider,
                paymentReference: transaction.providerReference || transaction.internalReference,
                paymentPhone: transaction.phoneNumber,
                paidAt: now,
            } as any,
        });

        const updatedTransaction = await (strapi.documents(transactionUid as any) as any).update({
            documentId: transaction.documentId,
            data: {
                transactionStatus: 'paid',
                subscriptionId: subscription.documentId,
                invoiceId: invoice.documentId,
                paidAt: now,
                lastCheckedAt: now,
            } as any,
        });
        const updatedIntent = await (strapi.documents(uid as any) as any).update({
            documentId: intent.documentId,
            data: {
                intentStatus: 'activated',
                activatedAt: now,
            } as any,
        });

        const subscriberUpdate: Record<string, unknown> = {
            accountStatus: 'actif',
            isActive: true,
        };
        if (!isOrganizationContract) {
            subscriberUpdate.subscription = intent.offerName;
            subscriberUpdate.expiry = intent.endDate;
        }
        await (strapi.documents(subscriberUid as any) as any).update({
            documentId: intent.subscriberId,
            data: subscriberUpdate as any,
        });

        await createActivityLog(strapi, {
            actor: actor.actorType === 'admin' ? 'Admin' : 'Système',
            action: 'Activation renouvellement',
            target: transaction.internalReference,
            ip: actor.ip,
        });

        return {
            ok: true,
            data: {
                intent: updatedIntent,
                transaction: updatedTransaction,
                subscription,
                invoice,
            },
        };
    },

    async expirePendingIntents() {
        const now = new Date().toISOString();
        const pending = await (strapi.documents(uid as any) as any).findMany({
            filters: {
                intentStatus: 'pending_payment',
                expiresAt: { $lt: now },
            },
            limit: -1,
        });

        for (const intent of pending ?? []) {
            await (strapi.documents(uid as any) as any).update({
                documentId: intent.documentId,
                data: { intentStatus: 'expired' } as any,
            });
        }

        return pending?.length ?? 0;
    },
}));
