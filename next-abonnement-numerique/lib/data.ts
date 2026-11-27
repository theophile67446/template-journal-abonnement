// Default fallback assets – replaced at runtime by Strapi site-asset values
export let ASSETS = {
    logo: "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/pasted_file_KZ855k_image_c47b9b98.png",
    loginHero:
        "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/login-hero-HDhULCiEAEHELAnTMbSvJC.webp",
    ctCover1:
        "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/ct-cover-1-hBFrS6SwdxoB4iT9rjmrbf.webp",
    ctCover2:
        "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/ct-cover-2-3C6Wk3ZxpXA8fJcYgrSENr.webp",
    nyangaCover:
        "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/nyanga-cover-MUCYP7JwZ2Z4eyubSViyA9.webp",
    dashboardBanner:
        "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/dashboard-banner-isqBB8uQ9W2oSXW4UErGzy.webp",
};

export function updateAssets(siteAssets: {
    logo: string;
    loginHero: string;
    defaultCover1: string;
    defaultCover2: string;
    nyangaCover: string;
    dashboardBanner: string;
}) {
    ASSETS = {
        logo: siteAssets.logo || ASSETS.logo,
        loginHero: siteAssets.loginHero || ASSETS.loginHero,
        ctCover1: siteAssets.defaultCover1 || ASSETS.ctCover1,
        ctCover2: siteAssets.defaultCover2 || ASSETS.ctCover2,
        nyangaCover: siteAssets.nyangaCover || ASSETS.nyangaCover,
        dashboardBanner: siteAssets.dashboardBanner || ASSETS.dashboardBanner,
    };
}

export type ViewType = "login" | "user" | "admin";
export type SubscriberStatus = "actif" | "expiré" | "suspendu";
export type SubscriptionStatus = "actif" | "expiré" | "suspendu" | "en_attente" | "annulé";
export type EditionStatus = "published" | "draft" | "archived";
export type EditionNamingPattern = "label-date" | "code-iso-date";
export type EditionProcessingStatus =
    | "missing"
    | "queued"
    | "processing"
    | "ready"
    | "failed";
export type EditionAudioStatus =
    | "missing"
    | "queued"
    | "generating"
    | "ready"
    | "failed";
export type NotificationType = "info" | "warning" | "success";
export type SubscriberEmailTemplateKey =
    | "renewal_reminder"
    | "payment_followup"
    | "new_edition_highlight"
    | "account_reactivation"
    | "support_followup";
export type DeviceType = "desktop" | "mobile" | "tablet";
export type TicketStatus = "ouvert" | "en_cours" | "résolu";
export type TicketPriority = "basse" | "normale" | "haute" | "critique";
export type TicketCategory = "technique" | "facturation" | "compte" | "contenu" | "autre";
export type CampaignStatus = "envoyée" | "brouillon" | "programmée";
export type AudienceFilter =
    | "all"
    | "active"
    | "expired"
    | "manual"
    | "personal"
    | "institutional";
export type AdminRole =
    | "Super Admin"
    | "Editeur"
    | "Support"
    | "Marketing"
    | "Manager"
    | "Comptabilité"
    | "Opérateur abonnement"
    | "Support client"
    | "Commercial SOPECAM";

export interface Edition {
    id: string;
    title: string;
    date: string;
    type: string;
    typeLabel: string;
    status: EditionStatus;
    cover: string;
    views: number;
    summary?: string;
    pages: number;
    pdfUrl?: string;
    readerPages?: EditionReaderPage[];
    processingStatus?: EditionProcessingStatus;
    processingError?: string;
    audioStatus?: EditionAudioStatus;
    audioProvider?: "openai" | "browser";
    audioModel?: string;
    audioVoice?: string;
    audioUrl?: string;
    audioSegments?: EditionAudioSegment[];
    audioNarration?: string;
    audioError?: string;
    audioGeneratedAt?: string;
    fileSize?: number;
    sha256?: string;
    deletedAt?: string | null;
}

export interface EditionAudioSegment {
    id: string;
    kind: "intro" | "article";
    title: string;
    section?: string;
    pageNumbers: number[];
    narration: string;
    audioUrl?: string;
    model?: string;
    voice?: string;
    generatedAt?: string;
}

export type EditionArticleContentType =
    | "cover"
    | "article"
    | "dossier"
    | "breve"
    | "interview"
    | "annonce"
    | "pub"
    | "other";

export type EditionArticleImportance = "high" | "medium" | "low";

export interface EditionArticleHighlight {
    pageNumber: number;
    pageEnd?: number;
    title: string;
    subtitle?: string;
    section: string;
    summary: string;
    keywords?: string[];
    importance?: EditionArticleImportance;
    contentType?: EditionArticleContentType;
    author?: string;
    confidence?: number;
}

export interface EditionReaderPage {
    pageNumber: number;
    text: string;
    paragraphs: string[];
    sourceType?: "pdf_text" | "ocr_image" | "hybrid";
    title?: string;
    section?: string;
    header?: string;
    footer?: string;
    keywords?: string[];
    entities?: string[];
    articleId?: string;
    articleTitle?: string;
    articleSummary?: string;
    searchText?: string;
    confidence?: number;
    blocks?: Array<{
        kind:
            | "title"
            | "heading"
            | "paragraph"
            | "caption"
            | "header"
            | "footer"
            | "list_item"
            | "cover_title"
            | "rubric_banner"
            | "byline"
            | "other";
        text: string;
        confidence?: number;
    }>;
}

export interface EditionType {
    id: string;
    name: string;
    code: string;
    description: string;
    active: boolean;
    displayOrder: number;
    namingPattern: EditionNamingPattern;
}

export type OrganizationCategory =
    | "entreprise"
    | "institution"
    | "organisation_internationale";

export interface Organization {
    id: string;
    name: string;
    legalName?: string;
    category: OrganizationCategory;
    email?: string;
    phone?: string;
    address?: string;
    taxId?: string;
    notes?: string;
    /** Domaines e-mail pour rattachement auto (@exemple.cm) */
    emailDomains?: string[];
    /** Quota partagé d'appareils pour tous les membres (vide = limite plateforme par personne) */
    deviceLimit?: number | null;
    samlEnabled?: boolean;
    samlMetadataUrl?: string;
    isActive: boolean;
    deletedAt?: string | null;
}

export interface Subscriber {
    id: string;
    name: string;
    email: string;
    category: string;
    company: string;
    organizationId?: string | null;
    organizationRole?: OrganizationRole | null;
    status: SubscriberStatus;
    subscription: string;
    expiry: string;
    phone: string;
    createdAt: string;
    lastAccess: string;
    password: string;
    defaultPassword?: string;
    mustChangePassword?: boolean;
        preferredResetChannel?: "email" | "sms" | "whatsapp";
    newEditionNotificationChannel?: "email" | "whatsapp";
    deletedAt?: string | null;
    isActive: boolean;
}

export interface SubscriberCategoryOption {
    value: string;
    label: string;
}

export const DEFAULT_SUBSCRIBER_CATEGORIES: SubscriberCategoryOption[] = [
    { value: "personnel", label: "Personnel" },
    { value: "institution", label: "Institution" },
    { value: "entreprise", label: "Entreprise" },
    { value: "organisation_internationale", label: "Organisation internationale" },
    { value: "diaspora", label: "Diaspora" },
    { value: "VIP", label: "VIP" },
];

export interface PasswordReset {
    id: string;
    subscriberId: string;
    subscriberEmail: string;
    method: "email" | "code" | "sms" | "whatsapp";
    createdByAdmin: string;
    createdByAdminEmail: string;
    createdByAdminName: string;
    createdAt: string;
    expiresAt: string;
    usedAt?: string | null;
    status: "pending" | "used" | "expired";
}

export type BillingScope = "individual" | "organization";
export type OfferBillingType = "individual" | "organization" | "both";
export type OrganizationRole = "member" | "org_admin" | "billing";
export type OrganizationInviteStatus = "pending" | "accepted" | "expired" | "cancelled";

export interface OrganizationInvite {
    id: string;
    email: string;
    organizationId: string;
    organizationName?: string;
    role: OrganizationRole;
    token: string;
    status: OrganizationInviteStatus;
    invitedBySubscriberId?: string;
    invitedByName?: string;
    expiresAt: string;
    acceptedAt?: string;
    acceptedBySubscriberId?: string;
}

export interface SubscriptionOffer {
    id: string;
    name: string;
    duration: string;
    durationMonths: number;
    price: string;
    priceNum: number;
    active: boolean;
    description: string;
    billingType?: OfferBillingType;
    defaultSeatCount?: number;
    pricePerSeat?: number;
    maxSeats?: number;
}

export interface Subscription {
    id: string;
    subscriberId: string;
    subscriberName: string;
    offerId: string;
    offer: string;
    startDate: string;
    endDate: string;
    status: SubscriptionStatus;
    amount: string;
    paymentMethod: string;
    renewalIntentId?: string;
    organizationId?: string | null;
    billingScope?: BillingScope;
    seatCount?: number;
    source?: "subscriber" | "admin" | "system" | "migration";
    activationReason?: string;
    activatedAt?: string;
    /** Date de création (ISO Strapi ou jj/mm/aaaa hh:mm). */
    createdAt?: string;
}

export interface Device {
    id: string;
    subscriberId: string;
    name: string;
    type: DeviceType;
    browser: string;
    lastActive: string;
    ip: string;
    current: boolean;
    fingerprint?: string;
    blocked?: boolean;
    userAgent?: string;
    pushToken?: string;
    pushPlatform?: string;
    pushTokenUpdatedAt?: string;
}

export interface Notification {
    id: string;
    subscriberId: string;
    title: string;
    message: string;
    type: NotificationType;
    date: string;
    read: boolean;
}

export interface NotificationBatch {
    id: string;
    title: string;
    message: string;
    audience: AudienceFilter;
    recipients: number;
    date: string;
}

export interface ActivityLog {
    id: string;
    actor: string;
    action: string;
    target: string;
    date: string;
    ip: string;
}

export interface Invoice {
    id: string;
    reference: string;
    subscriberId: string;
    subscriptionId: string;
    organizationId?: string | null;
    date: string;
    period: string;
    amount: string;
    status: InvoicePaymentStatus;
    paymentTransactionId?: string;
    paymentProvider?: PaymentProviderKey;
    paymentReference?: string;
    paymentPhone?: string;
    paymentProofUrl?: string;
    paymentProofName?: string;
    paymentProofUploadedAt?: string;
    paidAt?: string;
    failureReason?: string;
}

export type PaymentMethodType = "momo" | "om" | "card" | "agency" | "transfer" | "manual";
export type PaymentProviderKey =
    | "mtn_momo"
    | "orange_money"
    | "smobilepay"
    | "intouch"
    | "stripe"
    | "manual"
    | "unknown";
export type RenewalIntentStatus =
    | "draft"
    | "pending_payment"
    | "paid"
    | "activated"
    | "cancelled"
    | "expired";
export type RenewalModeType = "new" | "stack" | "manual_override";
export type PaymentTransactionStatus =
    | "initiated"
    | "pending_user_action"
    | "pending_provider"
    | "paid"
    | "failed"
    | "expired"
    | "cancelled"
    | "refunded"
    | "disputed";
export type InvoicePaymentStatus =
    | "Payée"
    | "En attente"
    | "Échouée"
    | "Remboursée"
    | "Litige";

export interface RenewalIntent {
    id: string;
    subscriberId: string;
    subscriberEmail: string;
    offerId: string;
    offerName: string;
    amount: string;
    amountNum: number;
    currency: string;
    startDate: string;
    endDate: string;
    organizationId?: string | null;
    billingScope?: BillingScope;
    seatCount?: number;
    renewalMode: RenewalModeType;
    status: RenewalIntentStatus;
    createdBy: "subscriber" | "admin" | "system";
    createdByAdmin?: string;
    sourceChannel: "web" | "admin" | "whatsapp" | "support" | "system";
    expiresAt?: string;
    activatedAt?: string;
    cancelledAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface PaymentTransaction {
    id: string;
    renewalIntentId: string;
    subscriberId: string;
    subscriptionId?: string;
    invoiceId?: string;
    provider: PaymentProviderKey;
    method: PaymentMethodType;
    amount: string;
    amountNum: number;
    currency: string;
    phoneNumber?: string;
    status: PaymentTransactionStatus;
    providerReference?: string;
    internalReference: string;
    idempotencyKey?: string;
    failureCode?: string;
    failureMessage?: string;
    rawProviderPayload?: unknown;
    attempts: number;
    lastCheckedAt?: string;
    paidAt?: string;
    expiresAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface SupportTicket {
    id: string;
    reference: string;
    subscriberId: string;
    subject: string;
    message: string;
    response?: string;
    status: TicketStatus;
    priority: TicketPriority;
    category: TicketCategory;
    date: string;
    updatedAt: string;
}

export interface Campaign {
    id: string;
    name: string;
    subject: string;
    content: string;
    status: CampaignStatus;
    date: string;
    audience: AudienceFilter;
    recipients: number;
    opened: number;
    clicked: number;
    delivered?: number;
    failed?: number;
    provider?: string;
    sentAt?: string;
    lastMetricsSyncAt?: string;
}

export interface CampaignRecipient {
    id: string;
    campaignId?: string;
    subscriberId?: string;
    email: string;
    name?: string;
    provider?: string;
    providerMessageId?: string | null;
    status: string;
    errorMessage?: string | null;
    sentAt?: string | null;
    deliveredAt?: string | null;
    openedAt?: string | null;
    clickedAt?: string | null;
    lastSyncedAt?: string | null;
}

export interface SubscriberEmailTemplate {
    key: SubscriberEmailTemplateKey;
    label: string;
    description: string;
    notificationTitle: string;
    notificationType: NotificationType;
    subject: string;
    body: string;
}

export const DEFAULT_SUBSCRIBER_EMAIL_TEMPLATES: SubscriberEmailTemplate[] = [
    {
        key: "renewal_reminder",
        label: "Rappel de renouvellement",
        description: "Invite l'abonne a renouveler son acces avant l'expiration.",
        notificationTitle: "Rappel de renouvellement",
        notificationType: "warning",
        subject: "Votre abonnement Cameroon Tribune expire le {{expiryDate}}",
        body: "Bonjour {{subscriberName}},\n\nVotre abonnement {{subscriptionLabel}} arrive a echeance le {{expiryDate}}. Nous vous invitons a renouveler votre acces afin de continuer a lire nos editions numeriques sans interruption.\n\nPour toute assistance, notre equipe reste disponible a l'adresse {{contactEmail}}.\n\nCordialement,\n{{platformName}}",
    },
    {
        key: "payment_followup",
        label: "Relance de paiement",
        description: "Relance un abonne apres un paiement en attente ou incomplet.",
        notificationTitle: "Relance de paiement",
        notificationType: "warning",
        subject: "Action requise sur votre abonnement Cameroon Tribune",
        body: "Bonjour {{subscriberName}},\n\nNous constatons qu'une action de paiement reste attendue sur votre abonnement {{subscriptionLabel}}. Merci de regulariser votre situation afin de maintenir votre acces actif.\n\nSi vous avez deja effectue le paiement, merci d'ignorer ce message ou de nous ecrire a {{contactEmail}}.\n\nBien cordialement,\n{{platformName}}",
    },
    {
        key: "new_edition_highlight",
        label: "Nouvelle edition disponible",
        description: "Annonce la mise en ligne d'une nouvelle edition ou d'un contenu a lire.",
        notificationTitle: "Nouvelle edition disponible",
        notificationType: "info",
        subject: "Une nouvelle edition vous attend sur {{platformName}}",
        body: "Bonjour {{subscriberName}},\n\nUne nouvelle edition est maintenant disponible sur votre espace abonne. Connectez-vous pour decouvrir les dernieres publications incluses dans votre formule {{subscriptionLabel}}.\n\nBonne lecture,\n{{platformName}}",
    },
    {
        key: "account_reactivation",
        label: "Reactivation du compte",
        description: "Informe l'abonne que son compte peut etre reactive ou l'est a nouveau.",
        notificationTitle: "Reactivation du compte",
        notificationType: "success",
        subject: "Votre compte Cameroon Tribune peut etre reactive",
        body: "Bonjour {{subscriberName}},\n\nVotre compte abonne est pret a etre reactive. Des validation de votre situation, vous pourrez reprendre l'acces a votre abonnement {{subscriptionLabel}}.\n\nPour finaliser la reactivation, contactez-nous a {{contactEmail}}.\n\nCordialement,\n{{platformName}}",
    },
    {
        key: "support_followup",
        label: "Suivi support",
        description: "Envoie un message de suivi ou de prise en charge du support.",
        notificationTitle: "Message du support",
        notificationType: "info",
        subject: "Votre demande a bien ete prise en charge",
        body: "Bonjour {{subscriberName}},\n\nNotre equipe a bien pris en charge votre demande et reviendra vers vous dans les meilleurs delais.\n\nSi vous souhaitez ajouter des precisions, repondez directement a cet email ou ecrivez-nous a {{contactEmail}}.\n\nMerci de votre confiance,\n{{platformName}}",
    },
];

export function cloneSubscriberEmailTemplates(): SubscriberEmailTemplate[] {
    return DEFAULT_SUBSCRIBER_EMAIL_TEMPLATES.map((template) => ({ ...template }));
}

export type AiOcrProvider = "none" | "google-vision" | "openai";
export type AiAnalysisProvider = "none" | "openai" | "xai";

export interface AiProviderConfig {
    enabled: boolean;
    keyConfigured: boolean;
    /** Derniers caractères (ex. ••••abcd) — jamais la clé complète. */
    keyHint?: string;
    /** Source effective côté serveur (après sync status). */
    keySource?: "strapi" | "environment" | null;
    apiKey?: string;
}

export interface PaymentProviderConfigs {
    intouch: { apiKey: string; merchantId: string };
    smobilePay: { apiKey: string; merchantId: string };
    orangeMoneyApi: { apiKey: string; merchantId: string };
    mtnMomoApi: { apiKey: string; subscriptionKey: string; userId: string };
    stripe: { publishableKey: string; secretKey: string };
}

export interface PlatformSettings {
    platformName: string;
    emailTemplates: SubscriberEmailTemplate[];
    contactEmail: string;
    phone: string;
    address: string;
    archiveBeforeDate: string;
    deviceLimit: number;
    autoBlock: boolean;
    twoFactorForAdmins: boolean;
    watermarkPdf: boolean;
    enableStructuredView: boolean;
    enableAdvancedSearch: boolean;
    subscriberRegistrationEnabled: boolean;
    subscriberSubscriptionEnabled: boolean;
    subscriberCategories?: SubscriberCategoryOption[];
    renewalV2Enabled?: boolean;
    paymentTransactionsEnabled?: boolean;
    paymentWebhooksEnabled?: boolean;
    softExpirationEnabled?: boolean;
    whatsappRemindersEnabled?: boolean;
    notifications: {
        reminder30: boolean;
        reminder7: boolean;
        newEdition: boolean;
        paymentConfirmation: boolean;
        deviceOverflow: boolean;
    };
    pushNotificationsEnabled?: boolean;
    firebaseProjectId?: string;
    firebaseClientEmail?: string;
    firebasePrivateKey?: string;
    firebaseWebApiKey?: string;
    firebaseAuthDomain?: string;
    firebaseAppId?: string;
    firebaseMessagingSenderId?: string;
    firebaseStorageBucket?: string;
    firebaseVapidKey?: string;
    whatsappNotificationsEnabled?: boolean;
    whatsappPhoneNumberId?: string;
    whatsappAccessToken?: string;
    whatsappApiBaseUrl?: string;
    whatsappTemplateNewEdition?: string;
    whatsappTemplateLanguage?: string;
    paymentOrangeMoneyEnabled: boolean;
    paymentMtnMomoEnabled: boolean;
    paymentCreditCardEnabled: boolean;
    paymentProvidersOm: string[];
    paymentProvidersMomo: string[];
    paymentProvidersCard: string[];
    paymentProviderConfigs: PaymentProviderConfigs;
    aiProviders: {
        openai: AiProviderConfig;
        googleVision: AiProviderConfig;
        xai: AiProviderConfig;
    };
    editionOcrProvider: AiOcrProvider;
    editionAnalysisProvider: AiAnalysisProvider;
    editionAudioEnabled: boolean;
    editionAudioModel: string;
    editionAudioVoice: string;
    editionAiSearchEnabled: boolean;
    mailProvider: "gmail" | "mailersend" | "resend";
    gmailUser?: string;
    gmailPassword?: string;
    mailersendApiKey?: string;
    mailersendSenderEmail?: string;
    mailersendSenderName?: string;
    resendApiKey?: string;
    resendSenderEmail?: string;
    resendSenderName?: string;
    leadNotifyEmails?: string[];
}

export interface AdminAccount {
    id: string;
    name: string;
    email: string;
    role: AdminRole;
    password: string;
    twoFactorEnabled?: boolean;
    isActive?: boolean;
}

export interface AppDataState {
    editions: Edition[];
    editionTypes: EditionType[];
    organizations: Organization[];
    subscribers: Subscriber[];
    offers: SubscriptionOffer[];
    subscriptions: Subscription[];
    devices: Device[];
    notifications: Notification[];
    notificationBatches: NotificationBatch[];
    passwordResets: PasswordReset[];
    renewalIntents: RenewalIntent[];
    paymentTransactions: PaymentTransaction[];
    activityLogs: ActivityLog[];
    invoices: Invoice[];
    supportTickets: SupportTicket[];
    campaigns: Campaign[];
    settings: PlatformSettings;
    adminAccounts: AdminAccount[];
}

export interface AppStats {
    totalSubscribers: number;
    activeSubscriptions: number;
    expiredSubscriptions: number;
    suspended: number;
    totalEditions: number;
    monthlyRevenue: string;
    renewalRate: number;
    avgDailyViews: number;
}

export function createEmptyAppData(): AppDataState {
    return {
        editions: [],
        editionTypes: [],
        organizations: [],
        subscribers: [],
        offers: [],
        subscriptions: [],
        devices: [],
        notifications: [],
        notificationBatches: [],
        passwordResets: [],
        renewalIntents: [],
        paymentTransactions: [],
        activityLogs: [],
        invoices: [],
        supportTickets: [],
        campaigns: [],
        settings: {
            platformName: "Cameroon Tribune",
            emailTemplates: cloneSubscriberEmailTemplates(),
            contactEmail: "",
            phone: "",
            address: "",
            archiveBeforeDate: "",
            deviceLimit: 3,
            autoBlock: true,
            twoFactorForAdmins: false,
            watermarkPdf: false,
            enableStructuredView: true,
            enableAdvancedSearch: true,
            subscriberRegistrationEnabled: false,
            subscriberSubscriptionEnabled: true,
            subscriberCategories: DEFAULT_SUBSCRIBER_CATEGORIES,
            renewalV2Enabled: false,
            paymentTransactionsEnabled: false,
            paymentWebhooksEnabled: false,
            softExpirationEnabled: false,
            whatsappRemindersEnabled: false,
            notifications: {
                reminder30: false,
                reminder7: false,
                newEdition: false,
                paymentConfirmation: false,
                deviceOverflow: false,
            },
            pushNotificationsEnabled: false,
            firebaseProjectId: "",
            firebaseClientEmail: "",
            firebasePrivateKey: "",
            firebaseWebApiKey: "",
            firebaseAuthDomain: "",
            firebaseAppId: "",
            firebaseMessagingSenderId: "",
            firebaseStorageBucket: "",
            firebaseVapidKey: "",
            paymentOrangeMoneyEnabled: true,
            paymentMtnMomoEnabled: true,
            paymentCreditCardEnabled: true,
            paymentProvidersOm: [],
            paymentProvidersMomo: [],
            paymentProvidersCard: [],
            paymentProviderConfigs: {
                intouch: { apiKey: "", merchantId: "" },
                smobilePay: { apiKey: "", merchantId: "" },
                orangeMoneyApi: { apiKey: "", merchantId: "" },
                mtnMomoApi: { apiKey: "", subscriptionKey: "", userId: "" },
                stripe: { publishableKey: "", secretKey: "" },
            },
            aiProviders: {
                openai: { enabled: false, keyConfigured: false },
                googleVision: { enabled: false, keyConfigured: false },
                xai: { enabled: false, keyConfigured: false },
            },
            editionOcrProvider: "none",
            editionAnalysisProvider: "none",
            editionAudioEnabled: false,
            editionAudioModel: "",
            editionAudioVoice: "",
            editionAiSearchEnabled: false,
            mailProvider: "gmail",
            gmailUser: "",
            gmailPassword: "",
            mailersendApiKey: "",
            mailersendSenderEmail: "",
            mailersendSenderName: "Cameroon Tribune",
            resendApiKey: "",
            resendSenderEmail: "",
            resendSenderName: "Cameroon Tribune",
        },
        adminAccounts: [],
    };
}

export function parseFrDate(value: string): Date {
    if (!value) return new Date();
    const [datePart, timePart] = value.split(" ");
    const [day, month, year] = datePart.split("/").map(Number);
    const [hours, minutes] = (timePart ?? "00:00").split(":").map(Number);
    return new Date(year, month - 1, day, hours, minutes ?? 0, 0, 0);
}

export function formatFrDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

export function formatDateTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${formatFrDate(date)} ${hours}:${minutes}`;
}

export function formatDateForEditionCode(dateValue: string): string {
    const parsedDate = parseFrDate(dateValue);
    const year = parsedDate.getFullYear();
    const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
    const day = String(parsedDate.getDate()).padStart(2, "0");
    return `${year}${month}${day}`;
}

export function generateEditionTitle(
    editionType: Pick<EditionType, "name" | "code" | "namingPattern">,
    dateValue: string
): string {
    if (!dateValue.trim()) {
        return "";
    }

    switch (editionType.namingPattern) {
        case "code-iso-date":
            return `${editionType.code}_${formatDateForEditionCode(dateValue)}`;
        case "label-date":
        default:
            return `${editionType.name} - ${dateValue}`;
    }
}

export function getEditionPublicationStatus(
    editionDate: string,
    archiveBeforeDate: string
): EditionStatus {
    if (!archiveBeforeDate.trim()) {
        return "published";
    }

    return parseFrDate(editionDate) < parseFrDate(archiveBeforeDate)
        ? "archived"
        : "published";
}

export function getAutomaticEditionPages(typeCode: string): number {
    switch (typeCode) {
        case "CT":
            return 24;
        case "NYG":
            return 36;
        default:
            return 32;
    }
}

export function getEditionNamingPatternLabel(pattern: EditionNamingPattern): string {
    switch (pattern) {
        case "code-iso-date":
            return "Code court + date ISO (CT_YYYYMMDD)";
        case "label-date":
        default:
            return "Libelle + date francaise (Cameroon Tribune - JJ/MM/AAAA)";
    }
}

export function getEditionTypeShortLabel(label: string): string {
    const normalized = label.trim().toLowerCase().replace(/\s+/g, " ");
    if (normalized === "cameroon tribune" || normalized === "cameroon-tribune") {
        return "CT";
    }

    return label;
}

export function addMonthsToDate(dateValue: string, months: number): string {
    const baseDate = parseFrDate(dateValue);
    const nextDate = new Date(baseDate);
    nextDate.setMonth(nextDate.getMonth() + months);
    return formatFrDate(nextDate);
}

export function formatCurrency(value: number): string {
    return `${value.toLocaleString("fr-FR")} FCFA`;
}

export function parseCurrencyAmount(value: string | number | null | undefined): number {
    if (typeof value === "number" && Number.isFinite(value)) return Math.max(0, Math.round(value));
    const numeric = String(value ?? "").replace(/[^\d]/g, "");
    return numeric ? Math.max(0, Number.parseInt(numeric, 10)) : 0;
}

export function getStatusColor(status: string): string {
    switch (status) {
        case "actif":
        case "published":
            return "bg-emerald-50 text-emerald-700 border-emerald-200";
        case "expiré":
        case "expired":
            return "bg-red-50 text-red-700 border-red-200";
        case "suspendu":
        case "suspended":
            return "bg-amber-50 text-amber-700 border-amber-200";
        case "draft":
            return "bg-gray-50 text-gray-600 border-gray-200";
        case "archived":
            return "bg-blue-50 text-blue-700 border-blue-200";
        case "en_attente":
            return "bg-purple-50 text-purple-700 border-purple-200";
        case "annulé":
            return "bg-slate-100 text-slate-600 border-slate-200";
        case "résolu":
            return "bg-emerald-50 text-emerald-700 border-emerald-200";
        case "ouvert":
            return "bg-amber-50 text-amber-700 border-amber-200";
        case "en_cours":
            return "bg-blue-50 text-blue-700 border-blue-200";
        default:
            return "bg-gray-50 text-gray-600 border-gray-200";
    }
}

export function getPriorityColor(priority: string): string {
    switch (priority) {
        case "critique":
            return "bg-red-100 text-red-800 border-red-200";
        case "haute":
            return "bg-orange-100 text-orange-800 border-orange-200";
        case "normale":
            return "bg-blue-100 text-blue-800 border-blue-200";
        case "basse":
            return "bg-gray-100 text-gray-800 border-gray-200";
        default:
            return "bg-gray-50 text-gray-600 border-gray-200";
    }
}

export function getCategorySupportColor(category: string): string {
    switch (category) {
        case "technique":
            return "bg-indigo-50 text-indigo-700 border-indigo-200";
        case "facturation":
            return "bg-emerald-50 text-emerald-700 border-emerald-200";
        case "compte":
            return "bg-amber-50 text-amber-700 border-amber-200";
        case "contenu":
            return "bg-pink-50 text-pink-700 border-pink-200";
        default:
            return "bg-slate-50 text-slate-700 border-slate-200";
    }
}

export function getCategoryColor(category: string): string {
    switch (category) {
        case "personnel":
            return "bg-sky-50 text-sky-700 border-sky-200";
        case "institution":
            return "bg-violet-50 text-violet-700 border-violet-200";
        case "entreprise":
            return "bg-orange-50 text-orange-700 border-orange-200";
        case "organisation_internationale":
            return "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200";
        case "VIP":
            return "bg-yellow-50 text-yellow-700 border-yellow-200";
        case "diaspora":
            return "bg-teal-50 text-teal-700 border-teal-200";
        default:
            return "bg-gray-50 text-gray-600 border-gray-200";
    }
}

export function getInitials(name: string): string {
    return (name ?? "")
        .split(" ")
        .map((chunk) => chunk[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
}

export function getAudienceLabel(audience: AudienceFilter): string {
    switch (audience) {
        case "active":
            return "Actifs uniquement";
        case "expired":
            return "Expirés uniquement";
        case "manual":
            return "Sélection manuelle";
        case "personal":
            return "Abonnés personnels";
        case "institutional":
            return "Institutions et entreprises";
        default:
            return "Tous les abonnés";
    }
}

export function getCategoryLabel(category: string): string {
    const configured = DEFAULT_SUBSCRIBER_CATEGORIES.find((entry) => entry.value === category);
    if (configured) return configured.label;
    return category.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function getLatestSubscription(
    subscriptions: Subscription[],
    subscriberId: string
): Subscription | null {
    return (
        subscriptions
            .filter((entry) => entry.subscriberId === subscriberId && entry.status !== "annulé")
            .sort((left, right) => parseFrDate(right.endDate).getTime() - parseFrDate(left.endDate).getTime())[0] ??
        null
    );
}

export function getSubscriptionStatusLabel(status: SubscriptionStatus | string): string {
    switch (status) {
        case "actif":
            return "Actif";
        case "expiré":
            return "Expiré";
        case "suspendu":
            return "Suspendu";
        case "en_attente":
            return "En attente";
        case "annulé":
            return "Annulé";
        default:
            return status;
    }
}

function isSubscriptionReadableOnDate(subscription: Subscription, today: Date): boolean {
    if (
        subscription.status === "suspendu" ||
        subscription.status === "expiré" ||
        subscription.status === "en_attente" ||
        subscription.status === "annulé"
    ) {
        return false;
    }
    if (!subscription.startDate?.trim() || !subscription.endDate?.trim()) {
        return false;
    }
    const normalizedToday = normalizeDay(today);
    const startDate = normalizeDay(parseFrDate(subscription.startDate));
    const endDate = normalizeDay(parseFrDate(subscription.endDate));
    return startDate <= normalizedToday && endDate >= normalizedToday;
}

export function getActiveReadableSubscription(
    subscriptions: Subscription[],
    subscriberId: string,
    today: Date = new Date()
): Subscription | null {
    const candidates = subscriptions
        .filter((subscription) => subscription.subscriberId === subscriberId)
        .filter((subscription) => isSubscriptionReadableOnDate(subscription, today))
        .sort((left, right) => parseFrDate(right.endDate).getTime() - parseFrDate(left.endDate).getTime());

    return candidates[0] ?? null;
}

export function getSubscriberStatusSubscription(
    subscriptions: Subscription[],
    subscriberId: string,
    today: Date = new Date()
): Subscription | null {
    return getActiveReadableSubscription(subscriptions, subscriberId, today) ?? getLatestSubscription(subscriptions, subscriberId);
}

function normalizeDay(date: Date): Date {
    const next = new Date(date);
    next.setHours(0, 0, 0, 0);
    return next;
}

export function getLatestInvoiceForSubscription(
    invoices: Invoice[],
    subscriptionId: string
): Invoice | null {
    return (
        invoices
            .filter((invoice) => invoice.subscriptionId === subscriptionId)
            .sort(
                (left, right) =>
                    parseFrDate(right.date).getTime() - parseFrDate(left.date).getTime()
            )[0] ?? null
    );
}

export function resolveSubscriptionStatus(params: {
    startDate: string;
    endDate: string;
    paymentStatus?: InvoicePaymentStatus | null;
    currentStatus?: SubscriptionStatus | null;
    today?: Date;
}): SubscriptionStatus {
    if (params.currentStatus === "suspendu") {
        return "suspendu";
    }

    if (params.currentStatus === "annulé") {
        return "annulé";
    }

    if (!params.startDate.trim() || !params.endDate.trim()) {
        return "en_attente";
    }

    const today = normalizeDay(params.today ?? new Date());
    const startDate = normalizeDay(parseFrDate(params.startDate));
    const endDate = normalizeDay(parseFrDate(params.endDate));

    if (params.paymentStatus === "En attente") {
        return "en_attente";
    }

    if (startDate > today) {
        return "en_attente";
    }

    if (endDate < today) {
        return "expiré";
    }

    return "actif";
}

export function getEffectiveSubscriptionStatus(
    subscription: Subscription,
    invoices: Invoice[] = []
): SubscriptionStatus {
    return resolveSubscriptionStatus({
        startDate: subscription.startDate,
        endDate: subscription.endDate,
        paymentStatus: getLatestInvoiceForSubscription(invoices, subscription.id)?.status,
        currentStatus: subscription.status,
    });
}

export function syncSubscriberWithSubscription(
    subscriber: Subscriber,
    subscription: Subscription | null
): Subscriber {
    if (!subscription) {
        return subscriber;
    }

    return {
        ...subscriber,
        subscription: subscription.offer,
        expiry: subscription.endDate,
        status:
            subscriber.status === "suspendu"
                ? "suspendu"
                : subscription.status === "en_attente"
                    ? subscriber.status
                    : subscription.status === "annulé"
                        ? "expiré"
                        : (subscription.status as SubscriberStatus),
    };
}

export function getAudienceRecipients(
    subscribers: Subscriber[],
    audience: AudienceFilter,
    manualRecipientIds: string[] = []
): Subscriber[] {
    switch (audience) {
        case "active":
            return subscribers.filter((subscriber) => subscriber.status === "actif");
        case "expired":
            return subscribers.filter((subscriber) => subscriber.status === "expiré");
        case "manual":
            return subscribers.filter((subscriber) => manualRecipientIds.includes(subscriber.id));
        case "personal":
            return subscribers.filter((subscriber) => subscriber.category === "personnel");
        case "institutional":
            return subscribers.filter((subscriber) =>
                ["institution", "entreprise", "organisation_internationale"].includes(
                    subscriber.category
                )
            );
        default:
            return subscribers;
    }
}

export function getNextNumericId(items: Array<{ id: string }>): string {
    return crypto.randomUUID?.() ?? Math.random().toString(36).slice(2);
}

export function getNextTicketId(items: SupportTicket[]): string {
    const nextValue =
        items.reduce((maxValue, item) => {
            const numericPart = Number((item.reference ?? "").replace("TK-", ""));
            return Number.isFinite(numericPart) ? Math.max(maxValue, numericPart) : maxValue;
        }, 0) + 1;
    return `TK-${String(nextValue).padStart(3, "0")}`;
}

export function getNextInvoiceId(items: Invoice[]): string {
    const nextValue =
        items.reduce((maxValue, item) => {
            const numericPart = Number((item.reference ?? "").split("-").at(-1));
            return Number.isFinite(numericPart) ? Math.max(maxValue, numericPart) : maxValue;
        }, 0) + 1;
    return `FAC-${new Date().getFullYear()}-${String(nextValue).padStart(4, "0")}`;
}

export function createFileDownload(filename: string, content: string) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
}

export function buildStats(data: AppDataState): AppStats {
    const paidTransactions = data.paymentTransactions.filter((entry) => entry.status === "paid");
    const revenueSource = paidTransactions.length > 0
        ? paidTransactions.map((entry) => entry.amountNum || Number(String(entry.amount).replace(/[^\d]/g, "")))
        : data.subscriptions
            .filter((entry) => entry.status === "actif")
            .map((entry) => Number(entry.amount.replace(/[^\d]/g, "")));
    const activatedIntents = data.renewalIntents.filter((entry) => entry.status === "activated").length;
    const renewalBase = data.renewalIntents.length > 0 ? data.renewalIntents.length : data.subscriptions.length;
    const renewalSuccess = data.renewalIntents.length > 0
        ? activatedIntents
        : data.subscriptions.filter((entry) => entry.status === "actif").length;

    return {
        totalSubscribers: data.subscribers.length,
        activeSubscriptions: data.subscriptions.filter((entry) => entry.status === "actif").length,
        expiredSubscriptions: data.subscriptions.filter((entry) => entry.status === "expiré").length,
        suspended: data.subscribers.filter((entry) => entry.status === "suspendu").length,
        totalEditions: data.editions.length,
        monthlyRevenue: formatCurrency(revenueSource.reduce((total, amount) => total + amount, 0)),
        renewalRate:
            renewalBase === 0
                ? 0
                : Number(
                    (
                        (renewalSuccess / renewalBase) *
                        100
                    ).toFixed(1)
                ),
        avgDailyViews:
            data.editions.length === 0
                ? 0
                : Math.round(
                    data.editions.reduce((total, entry) => total + entry.views, 0) / data.editions.length
                ),
    };
}

export function prependActivityLog(
    logs: ActivityLog[],
    payload: Omit<ActivityLog, "id">
): ActivityLog[] {
    return [
        {
            id: getNextNumericId(logs),
            ...payload,
        },
        ...logs,
    ];
}
