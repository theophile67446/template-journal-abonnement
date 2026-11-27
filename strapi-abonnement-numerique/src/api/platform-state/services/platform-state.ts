import { factories } from '@strapi/strapi';
import { normalizeSubscriberEmailTemplates } from '../../../utils/subscriber-email-templates';

const uid = 'api::platform-state.platform-state' as any;
const platformSettingUid = 'api::platform-setting.platform-setting';

/* ── Collection UIDs ── */
const COLLECTIONS = {
    subscribers: 'api::subscriber.subscriber',
    subscriptions: 'api::subscription.subscription',
    editions: 'api::edition.edition',
    editionTypes: 'api::edition-type.edition-type',
    offers: 'api::subscription-offer.subscription-offer',
    devices: 'api::device.device',
    notifications: 'api::notification.notification',
    notificationBatches: 'api::notification-batch.notification-batch',
    renewalIntents: 'api::renewal-intent.renewal-intent',
    paymentTransactions: 'api::payment-transaction.payment-transaction',
    activityLogs: 'api::activity-log.activity-log',
    invoices: 'api::invoice.invoice',
    supportTickets: 'api::support-ticket.support-ticket',
    campaigns: 'api::campaign.campaign',
    adminAccounts: 'api::admin-account.admin-account',
} as const;

async function findPlatformStateDocument(strapi: any) {
    return (strapi.documents(uid) as any).findFirst({});
}

async function findPlatformSettingDocument(strapi: any) {
    return strapi.documents(platformSettingUid).findFirst({});
}

/**
 * Fetch all entries from a Strapi collection.
 * Returns null on failure so the caller can fall back to seed data.
 */
async function fetchCollection(strapi: any, collectionUid: string): Promise<any[] | null> {
    try {
        const entries = await strapi.documents(collectionUid).findMany({ limit: -1 });
        return entries ?? [];
    } catch (err) {
        console.warn(`[platform-state] Failed to fetch ${collectionUid}:`, err);
        return null;
    }
}

/* ── Mappers: Strapi collection → frontend-expected shape ── */

function mapSubscriber(s: any) {
    return {
        id: s.documentId,
        name: s.name ?? '',
        email: s.email ?? '',
        category: s.category ?? '',
        company: s.company ?? '',
        status: s.accountStatus ?? 'actif',
        subscription: s.subscription ?? '',
        expiry: s.expiry ?? '',
        phone: s.phone ?? '',
        createdAt: s.registeredAt ?? '',
        lastAccess: s.lastAccess ?? '',
        password: s.password ?? '',
        newEditionNotificationChannel: s.newEditionNotificationChannel ?? 'email',
    };
}

function mapSubscription(s: any) {
    return {
        id: s.documentId,
        subscriberId: s.subscriberId ?? '',
        subscriberName: s.subscriberName ?? '',
        offerId: s.offerId ?? '',
        offer: s.offer ?? '',
        startDate: s.startDate ?? '',
        endDate: s.endDate ?? '',
        status: s.subscriptionStatus ?? 'en_attente',
        amount: s.amount ?? '',
        paymentMethod: s.paymentMethod ?? '',
        renewalIntentId: s.renewalIntentId ?? undefined,
        source: s.source ?? undefined,
        activationReason: s.activationReason ?? undefined,
        activatedAt: s.activatedAt ?? undefined,
    };
}

function mapEdition(s: any) {
    const coverFromMedia =
        s?.cover && typeof s.cover === 'object' && typeof s.cover.url === 'string'
            ? s.cover.url
            : '';
    const coverString = typeof s.cover === 'string' ? s.cover : '';
    return {
        id: s.documentId,
        title: s.title ?? '',
        date: s.date ?? '',
        type: s.type ?? '',
        typeLabel: s.typeLabel ?? '',
        status: s.publicationStatus ?? 'brouillon',
        summary: s.summary ?? '',
        pages: s.pages ?? 0,
        pageCount: s.pageCount ?? 0,
        views: s.views ?? 0,
        cover: coverFromMedia || s.coverUrl || coverString || '',
        pdfUrl: s.pdfUrl ?? '',
    };
}

function mapEditionType(s: any) {
    return {
        id: s.documentId,
        name: s.name ?? '',
        code: s.code ?? '',
        description: s.description ?? '',
        active: s.active ?? true,
        displayOrder: s.displayOrder ?? 0,
        namingPattern: s.namingPattern ?? 'label-date',
    };
}

function mapOffer(s: any) {
    const priceNum = Number(s.priceNum ?? String(s.price ?? '').replace(/[^\d]/g, '') ?? 0) || 0;
    return {
        id: s.documentId,
        name: s.name ?? '',
        duration: s.duration ?? '',
        durationMonths: s.durationMonths ?? 0,
        price: s.price ?? `${priceNum.toLocaleString('fr-FR')} FCFA`,
        priceNum,
        active: s.active ?? true,
        description: s.description ?? '',
    };
}

function mapDevice(s: any) {
    return {
        id: s.documentId,
        subscriberId: s.subscriberId ?? '',
        name: s.name ?? '',
        type: s.deviceType ?? 'desktop',
        browser: s.browser ?? '',
        lastActive: s.lastActive ?? '',
        ip: s.ip ?? '',
        current: s.current ?? false,
        fingerprint: s.fingerprint ?? '',
    };
}

function mapNotification(s: any) {
    return {
        id: s.documentId,
        subscriberId: s.subscriberId ?? '',
        title: s.title ?? '',
        message: s.message ?? '',
        type: s.notificationType ?? 'info',
        date: s.date ?? '',
        read: s.read ?? false,
    };
}

function mapNotificationBatch(s: any) {
    return {
        id: s.documentId,
        title: s.title ?? '',
        message: s.message ?? '',
        audience: s.audience ?? 'all',
        recipients: s.recipients ?? 0,
        date: s.date ?? '',
    };
}

function mapActivityLog(s: any) {
    return {
        id: s.documentId,
        actor: s.actor ?? '',
        action: s.action ?? '',
        target: s.target ?? '',
        date: s.date ?? '',
        ip: s.ip ?? '',
    };
}

function mapInvoice(s: any) {
    return {
        id: s.documentId,
        reference: s.reference ?? '',
        subscriberId: s.subscriberId ?? '',
        subscriptionId: s.subscriptionId ?? '',
        date: s.date ?? '',
        period: s.period ?? '',
        amount: s.amount ?? '',
        status: s.paymentStatus ?? 'En attente',
        paymentTransactionId: s.paymentTransactionId ?? undefined,
        paymentProvider: s.paymentProvider ?? undefined,
        paymentReference: s.paymentReference ?? undefined,
        paymentPhone: s.paymentPhone ?? undefined,
        paymentProofUrl: s.paymentProofUrl ?? undefined,
        paymentProofName: s.paymentProofName ?? undefined,
        paymentProofUploadedAt: s.paymentProofUploadedAt ?? undefined,
        paidAt: s.paidAt ?? undefined,
        failureReason: s.failureReason ?? undefined,
    };
}

function mapRenewalIntent(s: any) {
    return {
        id: s.documentId,
        subscriberId: s.subscriberId ?? '',
        subscriberEmail: s.subscriberEmail ?? '',
        offerId: s.offerId ?? '',
        offerName: s.offerName ?? '',
        amount: s.amount ?? '',
        amountNum: s.amountNum ?? 0,
        currency: s.currency ?? 'XAF',
        startDate: s.startDate ?? '',
        endDate: s.endDate ?? '',
        renewalMode: s.renewalMode ?? 'new',
        status: s.intentStatus ?? 'draft',
        createdBy: s.createdBy ?? 'subscriber',
        createdByAdmin: s.createdByAdmin ?? '',
        sourceChannel: s.sourceChannel ?? 'web',
        expiresAt: s.expiresAt ?? undefined,
        activatedAt: s.activatedAt ?? undefined,
        cancelledAt: s.cancelledAt ?? undefined,
        createdAt: s.createdAt ?? undefined,
        updatedAt: s.updatedAt ?? undefined,
    };
}

function mapPaymentTransaction(s: any) {
    return {
        id: s.documentId,
        renewalIntentId: s.renewalIntentId ?? '',
        subscriberId: s.subscriberId ?? '',
        subscriptionId: s.subscriptionId ?? undefined,
        invoiceId: s.invoiceId ?? undefined,
        provider: s.provider ?? 'unknown',
        method: s.method ?? 'manual',
        amount: s.amount ?? '',
        amountNum: s.amountNum ?? 0,
        currency: s.currency ?? 'XAF',
        phoneNumber: s.phoneNumber ?? undefined,
        status: s.transactionStatus ?? 'initiated',
        providerReference: s.providerReference ?? undefined,
        internalReference: s.internalReference ?? '',
        idempotencyKey: s.idempotencyKey ?? undefined,
        failureCode: s.failureCode ?? undefined,
        failureMessage: s.failureMessage ?? undefined,
        rawProviderPayload: s.rawProviderPayload ?? undefined,
        attempts: s.attempts ?? 0,
        lastCheckedAt: s.lastCheckedAt ?? undefined,
        paidAt: s.paidAt ?? undefined,
        expiresAt: s.expiresAt ?? undefined,
        createdAt: s.createdAt ?? undefined,
        updatedAt: s.updatedAt ?? undefined,
    };
}

function mapSupportTicket(s: any) {
    return {
        id: s.documentId,
        reference: s.reference ?? '',
        subscriberId: s.subscriberId ?? '',
        subject: s.subject ?? '',
        message: s.message ?? '',
        response: s.response ?? '',
        status: s.ticketStatus ?? 'ouvert',
        priority: s.priority ?? 'normale',
        category: s.category ?? 'technique',
        date: s.date ?? '',
        updatedAt: s.lastUpdatedAt ?? '',
    };
}

function mapCampaign(s: any) {
    return {
        id: s.documentId,
        name: s.name ?? '',
        subject: s.subject ?? '',
        content: s.content ?? '',
        status: s.campaignStatus ?? 'brouillon',
        date: s.date ?? '',
        audience: s.audience ?? 'all',
        recipients: s.recipients ?? 0,
        opened: s.opened ?? 0,
        clicked: s.clicked ?? 0,
    };
}

function mapAdminAccount(s: any) {
    return {
        id: s.documentId,
        name: s.name ?? '',
        email: s.email ?? '',
        role: s.role ?? 'Editeur',
        password: s.password ?? '',
        twoFactorEnabled: s.twoFactorEnabled === true,
    };
}

/**
 * For each entity key, fetch from Strapi collection and map. If the collection
 * fetch fails, fall back to the existing payload (seed JSON).
 */
async function overlayLiveCollections(strapi: any, payload: Record<string, any>) {
    const collectors: Array<{
        key: string;
        collectionUid: string;
        mapper: (entry: any) => any;
    }> = [
            { key: 'subscribers', collectionUid: COLLECTIONS.subscribers, mapper: mapSubscriber },
            { key: 'subscriptions', collectionUid: COLLECTIONS.subscriptions, mapper: mapSubscription },
            { key: 'editions', collectionUid: COLLECTIONS.editions, mapper: mapEdition },
            { key: 'editionTypes', collectionUid: COLLECTIONS.editionTypes, mapper: mapEditionType },
            { key: 'offers', collectionUid: COLLECTIONS.offers, mapper: mapOffer },
            { key: 'devices', collectionUid: COLLECTIONS.devices, mapper: mapDevice },
            { key: 'notifications', collectionUid: COLLECTIONS.notifications, mapper: mapNotification },
            { key: 'notificationBatches', collectionUid: COLLECTIONS.notificationBatches, mapper: mapNotificationBatch },
            { key: 'renewalIntents', collectionUid: COLLECTIONS.renewalIntents, mapper: mapRenewalIntent },
            { key: 'paymentTransactions', collectionUid: COLLECTIONS.paymentTransactions, mapper: mapPaymentTransaction },
            { key: 'activityLogs', collectionUid: COLLECTIONS.activityLogs, mapper: mapActivityLog },
            { key: 'invoices', collectionUid: COLLECTIONS.invoices, mapper: mapInvoice },
            { key: 'supportTickets', collectionUid: COLLECTIONS.supportTickets, mapper: mapSupportTicket },
            { key: 'campaigns', collectionUid: COLLECTIONS.campaigns, mapper: mapCampaign },
            { key: 'adminAccounts', collectionUid: COLLECTIONS.adminAccounts, mapper: mapAdminAccount },
        ];

    const results = await Promise.allSettled(
        collectors.map(async ({ key, collectionUid, mapper }) => {
            const entries = await fetchCollection(strapi, collectionUid);
            return { key, entries, mapper };
        })
    );

    const overlay: Record<string, any> = {};
    for (const result of results) {
        if (result.status === 'fulfilled' && result.value.entries !== null) {
            const { key, entries, mapper } = result.value;
            overlay[key] = entries.map(mapper);
        }
    }
    return overlay;
}

export default factories.createCoreService(uid as any, ({ strapi }) => ({
    async getPlatformState() {
        const existing = await findPlatformStateDocument(strapi);
        const payload = existing?.payload ?? {};

        if (typeof payload !== 'object') {
            // Start with an empty object so live collections are still fetched
        }

        const base = (typeof payload === 'object' && payload !== null) ? payload : {};

        // Replace seed/stale data with live Strapi collection data
        const liveData = await overlayLiveCollections(strapi, base as Record<string, any>);
        Object.assign(base, liveData);

        const platformSetting = await findPlatformSettingDocument(strapi).catch(() => null);
        if (!platformSetting) {
            return base;
        }

        return {
            ...base,
            settings: {
                ...((base as any).settings ?? {}),
                platformName: platformSetting.platformName ?? 'Cameroon Tribune',
                contactEmail: platformSetting.contactEmail ?? '',
                phone: platformSetting.phone ?? '',
                address: platformSetting.address ?? '',
                archiveBeforeDate: platformSetting.archiveBeforeDate ?? '',
                deviceLimit: platformSetting.deviceLimit ?? 3,
                autoBlock: platformSetting.autoBlock ?? true,
                twoFactorForAdmins: platformSetting.twoFactorForAdmins ?? false,
                watermarkPdf: platformSetting.watermarkPdf ?? false,
                enableStructuredView: platformSetting.enableStructuredView ?? true,
                enableAdvancedSearch: platformSetting.enableAdvancedSearch ?? true,
                emailTemplates: normalizeSubscriberEmailTemplates(
                    platformSetting.subscriberEmailTemplates
                ),
                notifications: {
                    reminder30: platformSetting.notifReminder30 ?? false,
                    reminder7: platformSetting.notifReminder7 ?? false,
                    newEdition: platformSetting.notifNewEdition ?? false,
                    paymentConfirmation: platformSetting.notifPaymentConfirmation ?? false,
                    deviceOverflow: platformSetting.notifDeviceOverflow ?? false,
                },
                aiProviders: {
                    openai: {
                        enabled: platformSetting.openaiEnabled ?? false,
                        keyConfigured: !!(platformSetting.openaiApiKey),
                    },
                    googleVision: {
                        enabled: platformSetting.googleVisionEnabled ?? false,
                        keyConfigured: !!(platformSetting.googleVisionApiKey),
                    },
                    xai: {
                        enabled: platformSetting.xaiEnabled ?? false,
                        keyConfigured: !!(platformSetting.xaiApiKey),
                    },
                },
                editionOcrProvider: platformSetting.editionOcrProvider ?? 'none',
                editionAnalysisProvider: platformSetting.editionAnalysisProvider ?? 'none',
                editionAudioEnabled: platformSetting.editionAudioEnabled ?? false,
                editionAudioModel: platformSetting.editionAudioModel ?? '',
                editionAudioVoice: platformSetting.editionAudioVoice ?? '',
                editionAiSearchEnabled: platformSetting.editionAiSearchEnabled ?? false,
                mailProvider: platformSetting.mailProvider ?? 'gmail',
                gmailUser: platformSetting.gmailUser ?? '',
                gmailPassword: platformSetting.gmailPassword ?? '',
                mailersendApiKey: platformSetting.mailersendApiKey ?? '',
                mailersendSenderEmail: platformSetting.mailersendSenderEmail ?? '',
                mailersendSenderName: platformSetting.mailersendSenderName ?? 'Cameroon Tribune',
                resendApiKey: platformSetting.resendApiKey ?? '',
                resendSenderEmail: platformSetting.resendSenderEmail ?? '',
                resendSenderName: platformSetting.resendSenderName ?? 'Cameroon Tribune',
                leadNotifyEmails: Array.isArray(platformSetting.leadNotifyEmails) ? platformSetting.leadNotifyEmails : [],
                pushNotificationsEnabled: platformSetting.pushNotificationsEnabled ?? false,
                firebaseProjectId: platformSetting.firebaseProjectId ?? '',
                firebaseClientEmail: platformSetting.firebaseClientEmail ?? '',
                firebasePrivateKey: platformSetting.firebasePrivateKey ?? '',
                firebaseWebApiKey: platformSetting.firebaseWebApiKey ?? '',
                firebaseAuthDomain: platformSetting.firebaseAuthDomain ?? '',
                firebaseAppId: platformSetting.firebaseAppId ?? '',
                firebaseMessagingSenderId: platformSetting.firebaseMessagingSenderId ?? '',
                firebaseStorageBucket: platformSetting.firebaseStorageBucket ?? '',
                firebaseVapidKey: platformSetting.firebaseVapidKey ?? '',
                paymentOrangeMoneyEnabled: platformSetting.paymentOrangeMoneyEnabled ?? true,
                paymentMtnMomoEnabled: platformSetting.paymentMtnMomoEnabled ?? true,
                paymentCreditCardEnabled: platformSetting.paymentCreditCardEnabled ?? true,
                renewalV2Enabled: platformSetting.renewalV2Enabled ?? false,
                paymentTransactionsEnabled: platformSetting.paymentTransactionsEnabled ?? false,
                paymentWebhooksEnabled: platformSetting.paymentWebhooksEnabled ?? false,
                softExpirationEnabled: platformSetting.softExpirationEnabled ?? false,
                whatsappRemindersEnabled: platformSetting.whatsappRemindersEnabled ?? false,
                whatsappNotificationsEnabled: platformSetting.whatsappNotificationsEnabled ?? false,
                whatsappPhoneNumberId: platformSetting.whatsappPhoneNumberId ?? '',
                whatsappAccessToken: platformSetting.whatsappAccessToken ?? '',
                whatsappApiBaseUrl: platformSetting.whatsappApiBaseUrl ?? '',
                whatsappTemplateNewEdition: platformSetting.whatsappTemplateNewEdition ?? '',
                whatsappTemplateLanguage: platformSetting.whatsappTemplateLanguage ?? '',
                paymentProvidersOm: Array.isArray(platformSetting.paymentProvidersOm) ? platformSetting.paymentProvidersOm : [],
                paymentProvidersMomo: Array.isArray(platformSetting.paymentProvidersMomo) ? platformSetting.paymentProvidersMomo : [],
                paymentProvidersCard: Array.isArray(platformSetting.paymentProvidersCard) ? platformSetting.paymentProvidersCard : [],
                paymentProviderConfigs: platformSetting.paymentProviderConfigs ?? {},
                subscriberRegistrationEnabled: platformSetting.subscriberRegistrationEnabled ?? false,
                subscriberSubscriptionEnabled: platformSetting.subscriberSubscriptionEnabled ?? true,
                subscriberCategories: Array.isArray(platformSetting.subscriberCategories)
                    ? platformSetting.subscriberCategories
                    : [
                        { value: 'personnel', label: 'Personnel' },
                        { value: 'institution', label: 'Institution' },
                        { value: 'entreprise', label: 'Entreprise' },
                        { value: 'organisation_internationale', label: 'Organisation internationale' },
                        { value: 'diaspora', label: 'Diaspora' },
                        { value: 'VIP', label: 'VIP' },
                    ],
            },
        };
    },

    async savePlatformState(payload: Record<string, unknown>) {
        const existing = await findPlatformStateDocument(strapi);
        const seededAt = new Date().toISOString();

        if (!existing) {
            const created = await (strapi.documents(uid) as any).create({
                data: {
                    payload,
                    seedVersion: 'cameroon-tribune-v1',
                    seededAt,
                } as any,
            });

            return created.payload;
        }

        const updated = await (strapi.documents(uid) as any).update({
            documentId: existing.documentId,
            data: {
                payload,
                seedVersion: 'cameroon-tribune-v1',
                seededAt,
            } as any,
        });

        return updated.payload;
    },
}));
