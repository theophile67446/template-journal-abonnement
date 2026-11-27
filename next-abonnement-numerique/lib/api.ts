/**
 * Strapi-backed API client.
 *
 * Every collection uses the catch-all proxy  /api/strapi/api/{resource}
 * which forwards to  Strapi  http://localhost:1337/api/{resource}
 * with the server-side Bearer token.
 *
 * Field name mapping (Strapi → frontend) happens here so that the rest
 * of the frontend keeps using the original TypeScript interfaces.
 */

import type {
    ActivityLog,
    AdminAccount,
    AppDataState,
    Campaign,
    CampaignRecipient,
    Device,
    Edition,
    EditionType,
    Invoice,
    Notification,
    NotificationBatch,
    PlatformSettings,
    SubscriberEmailTemplate,
    Subscriber,
    Subscription,
    SubscriptionOffer,
    SupportTicket,
} from "@/lib/data";
import {
    ASSETS,
    cloneSubscriberEmailTemplates,
    createEmptyAppData,
    DEFAULT_SUBSCRIBER_EMAIL_TEMPLATES,
} from "@/lib/data";
import {
    resolveEditionPdfUrl,
    resolveEditionProcessingStatus,
} from "@/lib/edition-pdf";
import {
    createBrowserFallback,
    mergeBrowserFallback,
    shouldUseBrowserFallback,
    updateBrowserFallback,
} from "@/lib/browser-fallback";
import { fetchPlatformState } from "@/lib/platform-state";

// ────────────────────────────────────────────────
// Generic helpers
// ────────────────────────────────────────────────

const PROXY = "/api/strapi/api";
const SITE_ASSET_ENDPOINTS = [
    "/site-asset?populate=*",
] as const;
const EDITION_TYPE_FALLBACK_STORAGE_KEY = "ct.edition-types.fallback";
const SUBSCRIBER_FALLBACK_STORAGE_KEY = "ct.subscribers.fallback";
const NOTIFICATION_FALLBACK_STORAGE_KEY = "ct.notifications.fallback";
const SUPPORT_TICKET_FALLBACK_STORAGE_KEY = "ct.support-tickets.fallback";
const ACTIVITY_LOG_FALLBACK_STORAGE_KEY = "ct.activity-logs.fallback";

let resolvedSiteAssetEndpoint: (typeof SITE_ASSET_ENDPOINTS)[number] | null | undefined;
const SITE_ASSET_STORAGE_KEY = "ct.siteAssets.endpoint";

function isLocalFallbackId(id?: string | null) {
    if (!id) {
        return false;
    }

    return /^\d+$/.test(id) || id.startsWith("fallback-") || id.startsWith("local-");
}

function readStoredSiteAssetEndpoint() {
    if (typeof window === "undefined") return undefined;
    const value = window.localStorage.getItem(SITE_ASSET_STORAGE_KEY);
    if (value === "none") return null;
    if (value && SITE_ASSET_ENDPOINTS.includes(value as (typeof SITE_ASSET_ENDPOINTS)[number])) {
        return value as (typeof SITE_ASSET_ENDPOINTS)[number];
    }
    return undefined;
}

function storeSiteAssetEndpoint(value: (typeof SITE_ASSET_ENDPOINTS)[number] | null) {
    if (typeof window === "undefined") return;
    if (value === null) {
        window.localStorage.setItem(SITE_ASSET_STORAGE_KEY, "none");
        return;
    }
    window.localStorage.setItem(SITE_ASSET_STORAGE_KEY, value);
}

const LOCAL_DEV_ADMIN_ACCOUNT: AdminAccount = {
    id: "local-admin-1",
    name: "Admin Local",
    email: "admin.local@cameroontribune.cm",
    role: "Super Admin",
    password: "Admin1234!",
};

const LOCAL_DEV_SUBSCRIBER: Subscriber = {
    id: "local-subscriber-1",
    name: "Abonne Local",
    email: "abonne.local@cameroontribune.cm",
    category: "personnel",
    status: "actif",
    subscription: "Offre test locale",
    expiry: "31/12/2026",
    phone: "+237 690 00 00 00",
    createdAt: "08/04/2026 10:00",
    lastAccess: "",
    company: "",
    password: "Abonne1234!",
    isActive: true,
};

const LOCAL_DEV_OFFER: SubscriptionOffer = {
    id: "local-offer-1",
    name: "Offre test locale",
    duration: "12 mois",
    durationMonths: 12,
    price: "0 FCFA",
    priceNum: 0,
    active: true,
    description: "Offre de demonstration locale",
};

const LOCAL_DEV_SUBSCRIPTION: Subscription = {
    id: "local-subscription-1",
    subscriberId: LOCAL_DEV_SUBSCRIBER.id,
    subscriberName: LOCAL_DEV_SUBSCRIBER.name,
    offerId: LOCAL_DEV_OFFER.id,
    offer: LOCAL_DEV_OFFER.name,
    startDate: "08/04/2026",
    endDate: "31/12/2026",
    status: "actif",
    amount: "0 FCFA",
    paymentMethod: "local-demo",
};

function ensureLocalDevAccounts(data: AppDataState): AppDataState {
    if (process.env.NODE_ENV !== "development") {
        return data;
    }

    let nextData = data;

    if (nextData.adminAccounts.length === 0) {
        nextData = {
            ...nextData,
            adminAccounts: [LOCAL_DEV_ADMIN_ACCOUNT],
        };
    }

    if (nextData.subscribers.length === 0) {
        nextData = {
            ...nextData,
            subscribers: [LOCAL_DEV_SUBSCRIBER],
        };
    }

    const hasLocalOffer = nextData.offers.some((offer) => offer.id === LOCAL_DEV_OFFER.id);
    if (!hasLocalOffer) {
        nextData = {
            ...nextData,
            offers: [...nextData.offers, LOCAL_DEV_OFFER],
        };
    }

    const hasLocalSubscription = nextData.subscriptions.some(
        (subscription) => subscription.id === LOCAL_DEV_SUBSCRIPTION.id
    );
    if (!hasLocalSubscription && nextData.subscribers.some((subscriber) => subscriber.id === LOCAL_DEV_SUBSCRIBER.id)) {
        nextData = {
            ...nextData,
            subscriptions: [...nextData.subscriptions, LOCAL_DEV_SUBSCRIPTION],
        };
    }

    return nextData;
}

function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

const API_TIMEOUT_MS = 15_000;

function fetchWithTimeout(url: string, options?: RequestInit, timeoutMs = API_TIMEOUT_MS): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    if (options?.signal) {
        if (options.signal.aborted) {
            controller.abort();
        } else {
            options.signal.addEventListener("abort", () => controller.abort(), { once: true });
        }
    }
    return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timer));
}

function isAbortError(error: unknown) {
    return (
        error instanceof Error &&
        (error.name === "AbortError" || /aborted/i.test(error.message))
    );
}

function normalizeAssetUrl(value: unknown): string {
    if (typeof value !== "string") {
        return "";
    }

    const url = value.trim();
    if (!url) {
        return "";
    }

    if (/^data:/i.test(url)) {
        const isValidDataImage = /^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=\s]+$/i.test(url);
        return isValidDataImage ? url : "";
    }

    if (/^(https?:\/\/|blob:)/i.test(url)) {
        return url;
    }

    if (url.startsWith("/uploads")) {
        return url;
    }

    if (url.startsWith("/")) {
        return `/uploads${url}`;
    }

    return `/uploads/${url.replace(/^\/+/, "")}`;
}

async function strapiGet<T>(path: string, retries = 2, options?: { signal?: AbortSignal }): Promise<T> {
    let attempt = 0;

    while (true) {
        const res = await fetchWithTimeout(`${PROXY}${path}`, { cache: "no-store", signal: options?.signal });
        if (res.ok) {
            return res.json() as Promise<T>;
        }

        if (res.status >= 500 && retries > attempt) {
            attempt += 1;
            await sleep(400 * attempt);
            continue;
        }

        throw new Error(`GET ${path} failed (${res.status})`);
    }
}

async function strapiPost<T>(path: string, body: unknown, retries = 2, options?: { signal?: AbortSignal; timeoutMs?: number }): Promise<T> {
    let attempt = 0;

    while (true) {
        const res = await fetchWithTimeout(`${PROXY}${path}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: options?.signal,
        }, options?.timeoutMs);

        if (res.ok) {
            return res.json() as Promise<T>;
        }

        if ((res.status >= 500 || res.status === 429) && retries > attempt) {
            attempt += 1;
            await sleep(450 * attempt);
            continue;
        }

        let errorBody = "";
        try { errorBody = await res.text(); } catch { /* ignore */ }
        console.error(`[strapiPost] ${path} → ${res.status}`, errorBody);

        let message = `POST ${path} failed (${res.status})`;
        try {
            const parsed = JSON.parse(errorBody);
            if (parsed?.error?.message) message = parsed.error.message;
        } catch { /* ignore */ }
        throw new Error(message);
    }
}

async function strapiPut<T>(path: string, body: unknown, retries = 2, options?: { signal?: AbortSignal }): Promise<T> {
    let attempt = 0;

    while (true) {
        const res = await fetchWithTimeout(`${PROXY}${path}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: options?.signal,
        });

        if (res.ok) {
            return res.json() as Promise<T>;
        }

        if ((res.status >= 500 || res.status === 429) && retries > attempt) {
            attempt += 1;
            await sleep(450 * attempt);
            continue;
        }

        let errorBody = "";
        try { errorBody = await res.text(); } catch { /* ignore */ }
        console.error(`[strapiPut] ${path} → ${res.status}`, errorBody);

        let message = `PUT ${path} failed (${res.status})`;
        try {
            const parsed = JSON.parse(errorBody);
            if (parsed?.error?.message) message = parsed.error.message;
        } catch { /* ignore */ }
        throw new Error(message);
    }
}

async function strapiDelete(path: string, retries = 2, options?: { signal?: AbortSignal }): Promise<void> {
    let attempt = 0;

    while (true) {
        const res = await fetchWithTimeout(`${PROXY}${path}`, { method: "DELETE", signal: options?.signal });
        if (res.ok) {
            return;
        }

        if ((res.status >= 500 || res.status === 429) && retries > attempt) {
            attempt += 1;
            await sleep(450 * attempt);
            continue;
        }

        throw new Error(`DELETE ${path} failed (${res.status})`);
    }
}

interface StrapiList<T> {
    data: T[];
    meta: { pagination: { page: number; pageSize: number; pageCount: number; total: number } };
}
interface StrapiSingle<T> {
    data: T;
}

interface SafeLoadResult<T> {
    data: T;
    ok: boolean;
}

interface EditionTypeFallbackState {
    created: EditionType[];
    updated: Array<Partial<EditionType> & Pick<EditionType, "id">>;
    deletedIds: string[];
}

const EMPTY_EDITION_TYPE_FALLBACK_STATE: EditionTypeFallbackState = {
    created: [],
    updated: [],
    deletedIds: [],
};

function canUseBrowserStorage() {
    return typeof window !== "undefined";
}

function readEditionTypeFallbackState(): EditionTypeFallbackState {
    if (!canUseBrowserStorage()) {
        return EMPTY_EDITION_TYPE_FALLBACK_STATE;
    }

    try {
        const raw = window.localStorage.getItem(EDITION_TYPE_FALLBACK_STORAGE_KEY);
        if (!raw) {
            return EMPTY_EDITION_TYPE_FALLBACK_STATE;
        }

        const parsed = JSON.parse(raw) as Partial<EditionTypeFallbackState>;
        return {
            created: Array.isArray(parsed.created) ? parsed.created : [],
            updated: Array.isArray(parsed.updated) ? parsed.updated : [],
            deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : [],
        };
    } catch {
        return EMPTY_EDITION_TYPE_FALLBACK_STATE;
    }
}

function writeEditionTypeFallbackState(state: EditionTypeFallbackState) {
    if (!canUseBrowserStorage()) {
        return;
    }

    const isEmpty =
        state.created.length === 0 &&
        state.updated.length === 0 &&
        state.deletedIds.length === 0;

    if (isEmpty) {
        window.localStorage.removeItem(EDITION_TYPE_FALLBACK_STORAGE_KEY);
        return;
    }

    window.localStorage.setItem(
        EDITION_TYPE_FALLBACK_STORAGE_KEY,
        JSON.stringify(state)
    );
}

function createLocalEditionTypeId() {
    return `local-edition-type-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isLocalEditionTypeId(id: string) {
    return id.startsWith("local-edition-type-");
}

function shouldUseEditionTypeFallback(error: unknown) {
    if (!canUseBrowserStorage() || !(error instanceof Error)) {
        return false;
    }

    return /failed \((5\d\d)\)/i.test(error.message) || /failed to fetch/i.test(error.message);
}

function shouldUseSubscriberFallback(error: unknown) {
    if (!canUseBrowserStorage() || !(error instanceof Error)) {
        return false;
    }

    return /failed \((5\d\d|429)\)/i.test(error.message) || /failed to fetch/i.test(error.message);
}

function mergeEditionTypesWithFallback(editionTypes: EditionType[]): EditionType[] {
    const fallback = readEditionTypeFallbackState();

    if (editionTypes.length > 0) {
        const remoteIds = new Set(editionTypes.map((type) => type.id));
        const createdOnly = fallback.created.filter((type) => !remoteIds.has(type.id));
        const mergedRemote = [...editionTypes, ...createdOnly];

        return mergedRemote.sort((a, b) => {
            if (a.displayOrder !== b.displayOrder) {
                return a.displayOrder - b.displayOrder;
            }
            return a.name.localeCompare(b.name, "fr", { sensitivity: "base" });
        });
    }

    if (
        fallback.created.length === 0 &&
        fallback.updated.length === 0 &&
        fallback.deletedIds.length === 0
    ) {
        return editionTypes;
    }

    const deletedIds = new Set(fallback.deletedIds);
    const updatedById = new Map(
        fallback.updated.map((item) => [item.id, item] as const)
    );
    const mergedRemote = editionTypes
        .filter((type) => !deletedIds.has(type.id))
        .map((type) => ({
            ...type,
            ...updatedById.get(type.id),
        }));

    const remoteIds = new Set(mergedRemote.map((type) => type.id));
    const merged = [
        ...mergedRemote,
        ...fallback.created.filter((type) => !remoteIds.has(type.id)),
    ];

    return merged.sort((a, b) => {
        if (a.displayOrder !== b.displayOrder) {
            return a.displayOrder - b.displayOrder;
        }
        return a.name.localeCompare(b.name, "fr", { sensitivity: "base" });
    });
}

function persistEditionTypeFallbackCreate(
    type: Omit<EditionType, "id">
): EditionType {
    const fallback = readEditionTypeFallbackState();
    const createdType: EditionType = {
        ...type,
        id: createLocalEditionTypeId(),
    };

    writeEditionTypeFallbackState({
        ...fallback,
        created: [...fallback.created, createdType],
    });

    return createdType;
}

function persistEditionTypeFallbackUpdate(
    id: string,
    patch: Partial<EditionType>
): EditionType {
    const fallback = readEditionTypeFallbackState();
    const createdIndex = fallback.created.findIndex((type) => type.id === id);

    if (createdIndex >= 0) {
        const updatedCreated = [...fallback.created];
        updatedCreated[createdIndex] = {
            ...updatedCreated[createdIndex],
            ...patch,
            id,
        };
        writeEditionTypeFallbackState({
            ...fallback,
            created: updatedCreated,
        });
        return updatedCreated[createdIndex];
    }

    const updatedIndex = fallback.updated.findIndex((type) => type.id === id);
    const nextPatch = updatedIndex >= 0
        ? { ...fallback.updated[updatedIndex], ...patch, id }
        : { ...patch, id };
    const updated = [...fallback.updated];

    if (updatedIndex >= 0) {
        updated[updatedIndex] = nextPatch;
    } else {
        updated.push(nextPatch);
    }

    writeEditionTypeFallbackState({
        ...fallback,
        updated,
        deletedIds: fallback.deletedIds.filter((entry) => entry !== id),
    });

    return {
        id,
        name: String(nextPatch.name ?? ""),
        code: String(nextPatch.code ?? ""),
        description: String(nextPatch.description ?? ""),
        active: Boolean(nextPatch.active ?? true),
        displayOrder: Number(nextPatch.displayOrder ?? 0),
        namingPattern: (nextPatch.namingPattern ?? "label-date") as EditionType["namingPattern"],
    };
}

function persistEditionTypeFallbackDelete(id: string) {
    const fallback = readEditionTypeFallbackState();
    const nextState: EditionTypeFallbackState = {
        created: fallback.created.filter((type) => type.id !== id),
        updated: fallback.updated.filter((type) => type.id !== id),
        deletedIds: isLocalEditionTypeId(id)
            ? fallback.deletedIds
            : fallback.deletedIds.includes(id)
                ? fallback.deletedIds
                : [...fallback.deletedIds, id],
    };

    writeEditionTypeFallbackState(nextState);
}

function clearEditionTypeFallbackEntry(id: string) {
    const fallback = readEditionTypeFallbackState();
    writeEditionTypeFallbackState({
        created: fallback.created.filter((type) => type.id !== id),
        updated: fallback.updated.filter((type) => type.id !== id),
        deletedIds: fallback.deletedIds.filter((entry) => entry !== id),
    });
}

async function fetchAll<R, F>(
    path: string,
    mapFn: (raw: R) => F
): Promise<F[]> {
    const pageSize = 100;
    let page = 1;
    const result: F[] = [];
    let total = Infinity;

    while (result.length < total) {
        const res = await strapiGet<StrapiList<R>>(
            `${path}?pagination[page]=${page}&pagination[pageSize]=${pageSize}`
        );
        total = res.meta.pagination.total;
        result.push(...res.data.map(mapFn));
        page++;
    }

    return result;
}

// ────────────────────────────────────────────────
// Field mappers   Strapi → Frontend
// ────────────────────────────────────────────────

type StrapiRaw = Record<string, any>;

function mapEdition(r: StrapiRaw): Edition {
    const pdfUrl = resolveEditionPdfUrl(r);
    let status: Edition["status"] = r.publishedAt ? "published" : "draft";

    // Optional: Keep archival logic if desired, but prioritize draft status
    if (status === "published" && r.publicationStatus === "archived") {
        status = "archived";
    }

    return {
        id: r.documentId,
        title: r.title,
        date: r.date ?? "",
        type: r.type ?? "",
        typeLabel: r.typeLabel ?? "",
        status: status,
        cover: normalizeAssetUrl(r.cover?.url ?? r.coverUrl) || ASSETS.ctCover1,
        views: r.views ?? 0,
        summary: r.summary ?? "",
        pages: r.pageCount ?? r.pages ?? 24,
        pdfUrl: pdfUrl ?? undefined,
        readerPages: Array.isArray(r.readerPages) ? r.readerPages : undefined,
        processingStatus: resolveEditionProcessingStatus(r, Boolean(pdfUrl)),
        processingError: r.processingError ?? "",
        audioStatus: r.audioStatus ?? "missing",
        audioProvider: r.audioProvider ?? undefined,
        audioModel: r.audioModel ?? undefined,
        audioVoice: r.audioVoice ?? undefined,
        audioUrl: r.audioUrl ?? undefined,
        audioSegments: Array.isArray(r.audioSegments) ? r.audioSegments : undefined,
        audioNarration: r.audioNarration ?? undefined,
        audioError: r.audioError ?? undefined,
        audioGeneratedAt: r.audioGeneratedAt ?? undefined,
        fileSize: r.fileSize ?? undefined,
        sha256: r.sha256 ?? undefined,
        deletedAt: r.deletedAt ?? null,
    };
}

function mapEditionType(r: StrapiRaw): EditionType {
    return {
        id: r.documentId,
        name: r.name,
        code: r.code,
        description: r.description ?? "",
        active: r.active ?? true,
        displayOrder: r.displayOrder ?? 0,
        namingPattern: r.namingPattern ?? "label-date",
    };
}

function mapSubscriber(r: StrapiRaw): Subscriber {
    return {
        id: r.documentId,
        name: r.name,
        email: r.email,
        category: r.category ?? "",
        company: r.company ?? "",
        status: r.accountStatus ?? "actif",
        subscription: r.subscription ?? "",
        expiry: r.expiry ?? "",
        phone: r.phone ?? "",
        createdAt: r.registeredAt ?? "",
        lastAccess: r.lastAccess ?? "",
        password: r.password ?? "",
        deletedAt: r.deletedAt ?? null,
        isActive: r.isActive !== false,
    };
}

function mapOffer(r: StrapiRaw): SubscriptionOffer {
    return {
        id: r.documentId,
        name: r.name,
        duration: r.duration ?? "",
        durationMonths: r.durationMonths ?? 0,
        price: r.price ?? "",
        priceNum: r.priceNum ?? 0,
        active: r.active ?? true,
        description: r.description ?? "",
    };
}

function mapSubscription(r: StrapiRaw): Subscription {
    return {
        id: r.documentId,
        subscriberId: r.subscriberId ?? "",
        subscriberName: r.subscriberName ?? "",
        offerId: r.offerId ?? "",
        offer: r.offer ?? "",
        startDate: r.startDate ?? "",
        endDate: r.endDate ?? "",
        status: r.subscriptionStatus ?? "en_attente",
        amount: r.amount ?? "",
        paymentMethod: r.paymentMethod ?? "",
    };
}

function mapDevice(r: StrapiRaw): Device {
    return {
        id: r.documentId,
        subscriberId: r.subscriberId ?? "",
        name: r.name,
        type: r.deviceType ?? "desktop",
        browser: r.browser ?? "",
        lastActive: r.lastActive ?? "",
        ip: r.ip ?? "",
        current: r.current ?? false,
        fingerprint: r.fingerprint ?? "",
    };
}

function mapNotification(r: StrapiRaw): Notification {
    return {
        id: r.documentId,
        subscriberId: r.subscriberId ?? "",
        title: r.title,
        message: r.message ?? "",
        type: r.notificationType ?? "info",
        date: r.date ?? "",
        read: r.read ?? false,
    };
}

function mapNotificationBatch(r: StrapiRaw): NotificationBatch {
    return {
        id: r.documentId,
        title: r.title,
        message: r.message ?? "",
        audience: r.audience ?? "all",
        recipients: r.recipients ?? 0,
        date: r.date ?? "",
    };
}

function mapActivityLog(r: StrapiRaw): ActivityLog {
    return {
        id: r.documentId,
        actor: r.actor ?? "",
        action: r.action ?? "",
        target: r.target ?? "",
        date: r.date ?? "",
        ip: r.ip ?? "",
    };
}

function mapInvoice(r: StrapiRaw): Invoice {
    return {
        id: r.documentId,
        reference: r.reference ?? "",
        subscriberId: r.subscriberId ?? "",
        subscriptionId: r.subscriptionId ?? "",
        date: r.date ?? "",
        period: r.period ?? "",
        amount: r.amount ?? "",
        status: r.paymentStatus ?? "En attente",
    };
}

function mapSupportTicket(r: StrapiRaw): SupportTicket {
    return {
        id: r.documentId,
        reference: r.reference ?? "",
        subscriberId: r.subscriberId ?? "",
        subject: r.subject ?? "",
        message: r.message ?? "",
        response: r.response ?? "",
        status: r.ticketStatus ?? "ouvert",
        priority: (r.priority as any) ?? "normale",
        category: (r.category as any) ?? "technique",
        date: r.date ?? "",
        updatedAt: r.lastUpdatedAt ?? "",
    };
}

function mapCampaign(r: StrapiRaw): Campaign {
    return {
        id: r.documentId,
        name: r.name,
        subject: r.subject ?? "",
        content: r.content ?? "",
        status: r.campaignStatus ?? "brouillon",
        date: r.date ?? "",
        audience: r.audience ?? "all",
        recipients: r.recipients ?? 0,
        opened: r.opened ?? 0,
        clicked: r.clicked ?? 0,
        delivered: r.delivered ?? 0,
        failed: r.failed ?? 0,
        provider: r.provider ?? undefined,
        sentAt: r.sentAt ?? undefined,
        lastMetricsSyncAt: r.lastMetricsSyncAt ?? undefined,
    };
}

function mapCampaignRecipient(r: StrapiRaw): CampaignRecipient {
    return {
        id: r.documentId,
        campaignId: r.campaign?.documentId ?? r.campaign?.id,
        subscriberId: r.subscriberId ?? undefined,
        email: r.email ?? "",
        name: r.name ?? undefined,
        provider: r.provider ?? undefined,
        providerMessageId: r.providerMessageId ?? null,
        status: r.recipientStatus ?? "queued",
        errorMessage: r.errorMessage ?? null,
        sentAt: r.sentAt ?? null,
        deliveredAt: r.deliveredAt ?? null,
        openedAt: r.openedAt ?? null,
        clickedAt: r.clickedAt ?? null,
        lastSyncedAt: r.lastSyncedAt ?? null,
    };
}

function mapAdminAccount(r: StrapiRaw): AdminAccount {
    return {
        id: r.documentId,
        name: r.name,
        email: r.email,
        role: r.role ?? "Editeur",
        password: r.password ?? "",
        twoFactorEnabled: r.twoFactorEnabled === true,
        isActive: r.isActive !== false,
    };
}

function mapSubscriberEmailTemplates(value: unknown): SubscriberEmailTemplate[] {
    if (!Array.isArray(value)) {
        return cloneSubscriberEmailTemplates();
    }

    return DEFAULT_SUBSCRIBER_EMAIL_TEMPLATES.map((fallbackTemplate) => {
        const customTemplate = value.find(
            (entry) =>
                !!entry &&
                typeof entry === "object" &&
                (entry as { key?: string }).key === fallbackTemplate.key
        ) as Partial<SubscriberEmailTemplate> | undefined;

        return {
            ...fallbackTemplate,
            ...customTemplate,
        };
    });
}

function mapPlatformSettings(r: StrapiRaw): PlatformSettings {
    return {
        platformName: r.platformName ?? "Cameroon Tribune",
        emailTemplates: mapSubscriberEmailTemplates(r.subscriberEmailTemplates),
        contactEmail: r.contactEmail ?? "",
        phone: r.phone ?? "",
        address: r.address ?? "",
        archiveBeforeDate: r.archiveBeforeDate ?? "",
        deviceLimit: r.deviceLimit ?? 3,
        autoBlock: r.autoBlock ?? true,
        twoFactorForAdmins: r.twoFactorForAdmins ?? false,
        watermarkPdf: r.watermarkPdf ?? false,
        enableStructuredView: r.enableStructuredView ?? true,
        enableAdvancedSearch: r.enableAdvancedSearch ?? true,
        subscriberRegistrationEnabled: r.subscriberRegistrationEnabled ?? false,
        subscriberSubscriptionEnabled: r.subscriberSubscriptionEnabled ?? true,
        notifications: {
            reminder30: r.notifReminder30 ?? false,
            reminder7: r.notifReminder7 ?? false,
            newEdition: r.notifNewEdition ?? false,
            paymentConfirmation: r.notifPaymentConfirmation ?? false,
            deviceOverflow: r.notifDeviceOverflow ?? false,
        },
        aiProviders: {
            openai: {
                enabled: r.openaiEnabled ?? false,
                keyConfigured: !!(r.openaiApiKey),
                // apiKey intentionally NOT exposed to frontend
            },
            googleVision: {
                enabled: r.googleVisionEnabled ?? false,
                keyConfigured: !!(r.googleVisionApiKey),
            },
            xai: {
                enabled: r.xaiEnabled ?? false,
                keyConfigured: !!(r.xaiApiKey),
            },
        },
        editionOcrProvider: (r.editionOcrProvider ?? "none") as PlatformSettings["editionOcrProvider"],
        editionAnalysisProvider: (r.editionAnalysisProvider ?? "none") as PlatformSettings["editionAnalysisProvider"],
        editionAudioEnabled: r.editionAudioEnabled ?? false,
        editionAudioModel: r.editionAudioModel ?? "",
        editionAudioVoice: r.editionAudioVoice ?? "",
        editionAiSearchEnabled: r.editionAiSearchEnabled ?? false,
        mailProvider: r.mailProvider ?? "gmail",
        gmailUser: r.gmailUser ?? "",
        gmailPassword: r.gmailPassword ?? "",
        mailersendApiKey: r.mailersendApiKey ?? "",
        mailersendSenderEmail: r.mailersendSenderEmail ?? "",
        mailersendSenderName: r.mailersendSenderName ?? "Cameroon Tribune",
        resendApiKey: r.resendApiKey ?? "",
        resendSenderEmail: r.resendSenderEmail ?? "",
        resendSenderName: r.resendSenderName ?? "Cameroon Tribune",
        pushNotificationsEnabled: r.pushNotificationsEnabled ?? false,
        firebaseProjectId: r.firebaseProjectId ?? "",
        firebaseClientEmail: r.firebaseClientEmail ?? "",
        firebasePrivateKey: r.firebasePrivateKey ?? "",
        firebaseWebApiKey: r.firebaseWebApiKey ?? "",
        firebaseAuthDomain: r.firebaseAuthDomain ?? "",
        firebaseAppId: r.firebaseAppId ?? "",
        firebaseMessagingSenderId: r.firebaseMessagingSenderId ?? "",
        firebaseStorageBucket: r.firebaseStorageBucket ?? "",
        firebaseVapidKey: r.firebaseVapidKey ?? "",
        paymentOrangeMoneyEnabled: r.paymentOrangeMoneyEnabled ?? true,
        paymentMtnMomoEnabled: r.paymentMtnMomoEnabled ?? true,
        paymentCreditCardEnabled: r.paymentCreditCardEnabled ?? true,
        paymentProvidersOm: Array.isArray(r.paymentProvidersOm) ? r.paymentProvidersOm : [],
        paymentProvidersMomo: Array.isArray(r.paymentProvidersMomo) ? r.paymentProvidersMomo : [],
        paymentProvidersCard: Array.isArray(r.paymentProvidersCard) ? r.paymentProvidersCard : [],
        paymentProviderConfigs: {
            intouch: {
                apiKey: r.paymentProviderConfigs?.intouch?.apiKey ?? "",
                merchantId: r.paymentProviderConfigs?.intouch?.merchantId ?? "",
            },
            smobilePay: {
                apiKey: r.paymentProviderConfigs?.smobilePay?.apiKey ?? "",
                merchantId: r.paymentProviderConfigs?.smobilePay?.merchantId ?? "",
            },
            orangeMoneyApi: {
                apiKey: r.paymentProviderConfigs?.orangeMoneyApi?.apiKey ?? "",
                merchantId: r.paymentProviderConfigs?.orangeMoneyApi?.merchantId ?? "",
            },
            mtnMomoApi: {
                apiKey: r.paymentProviderConfigs?.mtnMomoApi?.apiKey ?? "",
                subscriptionKey: r.paymentProviderConfigs?.mtnMomoApi?.subscriptionKey ?? "",
                userId: r.paymentProviderConfigs?.mtnMomoApi?.userId ?? "",
            },
            stripe: {
                publishableKey: r.paymentProviderConfigs?.stripe?.publishableKey ?? "",
                secretKey: r.paymentProviderConfigs?.stripe?.secretKey ?? "",
            },
        },
    };
}

// ────────────────────────────────────────────────
// Reverse mappers   Frontend → Strapi  (for create/update)
// ────────────────────────────────────────────────

function toStrapiEdition(d: Partial<Edition>) {
    const out: StrapiRaw = { ...d };
    if ("status" in d) {
        out.publicationStatus = d.status;
        if (d.status === "published" || d.status === "archived") {
            out.publishedAt = new Date().toISOString();
        } else if (d.status === "draft") {
            out.publishedAt = null;
        }
        delete out.status;
    }
    if ("cover" in d) { out.coverUrl = d.cover; delete out.cover; }
    if ("processingStatus" in d) { out.processingStatus = d.processingStatus; delete out.processingStatus; }
    if ("audioStatus" in d) { out.audioStatus = d.audioStatus; delete out.audioStatus; }
    if ("audioProvider" in d) { out.audioProvider = d.audioProvider; delete out.audioProvider; }
    if ("audioModel" in d) { out.audioModel = d.audioModel; delete out.audioModel; }
    if ("audioVoice" in d) { out.audioVoice = d.audioVoice; delete out.audioVoice; }
    if ("audioUrl" in d) { out.audioUrl = d.audioUrl; delete out.audioUrl; }
    if ("audioSegments" in d) { out.audioSegments = d.audioSegments; delete out.audioSegments; }
    if ("audioNarration" in d) { out.audioNarration = d.audioNarration; delete out.audioNarration; }
    if ("audioError" in d) { out.audioError = d.audioError; delete out.audioError; }
    if ("audioGeneratedAt" in d) { out.audioGeneratedAt = d.audioGeneratedAt; delete out.audioGeneratedAt; }
    if ("pages" in d) { out.pageCount = d.pages; delete out.pages; }
    if ("deletedAt" in d) { out.deletedAt = d.deletedAt; }
    delete out.id;
    return out;
}

function toStrapiSubscriber(d: Partial<Subscriber>) {
    const out: StrapiRaw = { ...d };
    if ("status" in d) { out.accountStatus = d.status; delete out.status; }
    if ("createdAt" in d) { out.registeredAt = d.createdAt; delete out.createdAt; }
    if ("isActive" in d) { out.isActive = d.isActive; }
    delete out.id;
    return out;
}

function toStrapiSubscription(d: Partial<Subscription>) {
    const out: StrapiRaw = { ...d };
    if ("status" in d) { out.subscriptionStatus = d.status; delete out.status; }
    delete out.id;
    return out;
}

function toStrapiDevice(d: Partial<Device>) {
    const out: StrapiRaw = { ...d };
    if ("type" in d) { out.deviceType = d.type; delete out.type; }
    delete out.id;
    return out;
}

function toStrapiNotification(d: Partial<Notification>) {
    const out: StrapiRaw = { ...d };
    if ("type" in d) { out.notificationType = d.type; delete out.type; }
    delete out.id;
    return out;
}

function toStrapiInvoice(d: Partial<Invoice>) {
    const out: StrapiRaw = { ...d };
    if ("status" in d) { out.paymentStatus = d.status; delete out.status; }
    delete out.id;
    return out;
}

function toStrapiSupportTicket(d: Partial<SupportTicket>) {
    const out: StrapiRaw = { ...d };
    if ("status" in d) { out.ticketStatus = d.status; delete out.status; }
    if ("updatedAt" in d) { out.lastUpdatedAt = d.updatedAt; delete out.updatedAt; }
    if ("priority" in d) { out.priority = d.priority; }
    if ("category" in d) { out.category = d.category; }
    delete out.id;
    return out;
}

function toStrapiCampaign(d: Partial<Campaign>) {
    const out: StrapiRaw = { ...d };
    if ("status" in d) { out.campaignStatus = d.status; delete out.status; }
    delete out.id;
    return out;
}

function toStrapiSettings(d: Partial<PlatformSettings>) {
    const out: Record<string, unknown> = {
        platformName: d.platformName,
        subscriberEmailTemplates: d.emailTemplates,
        contactEmail: d.contactEmail,
        phone: d.phone,
        address: d.address,
        archiveBeforeDate: d.archiveBeforeDate,
        deviceLimit: d.deviceLimit,
        autoBlock: d.autoBlock,
        twoFactorForAdmins: d.twoFactorForAdmins,
        watermarkPdf: d.watermarkPdf,
        enableStructuredView: d.enableStructuredView,
        enableAdvancedSearch: d.enableAdvancedSearch,
        subscriberRegistrationEnabled: d.subscriberRegistrationEnabled,
        subscriberSubscriptionEnabled: d.subscriberSubscriptionEnabled,
        notifReminder30: d.notifications?.reminder30,
        notifReminder7: d.notifications?.reminder7,
        notifNewEdition: d.notifications?.newEdition,
        notifPaymentConfirmation: d.notifications?.paymentConfirmation,
        notifDeviceOverflow: d.notifications?.deviceOverflow,
        editionOcrProvider: d.editionOcrProvider,
        editionAnalysisProvider: d.editionAnalysisProvider,
        editionAudioEnabled: d.editionAudioEnabled,
        editionAudioModel: d.editionAudioModel,
        editionAudioVoice: d.editionAudioVoice,
        editionAiSearchEnabled: d.editionAiSearchEnabled,
        mailProvider: d.mailProvider,
        gmailUser: d.gmailUser,
        gmailPassword: d.gmailPassword,
        mailersendApiKey: d.mailersendApiKey,
        mailersendSenderEmail: d.mailersendSenderEmail,
        mailersendSenderName: d.mailersendSenderName,
        resendApiKey: d.resendApiKey,
        resendSenderEmail: d.resendSenderEmail,
        resendSenderName: d.resendSenderName,
        pushNotificationsEnabled: d.pushNotificationsEnabled,
        firebaseProjectId: d.firebaseProjectId,
        firebaseClientEmail: d.firebaseClientEmail,
        firebasePrivateKey: d.firebasePrivateKey,
        firebaseWebApiKey: d.firebaseWebApiKey,
        firebaseAuthDomain: d.firebaseAuthDomain,
        firebaseAppId: d.firebaseAppId,
        firebaseMessagingSenderId: d.firebaseMessagingSenderId,
        firebaseStorageBucket: d.firebaseStorageBucket,
        firebaseVapidKey: d.firebaseVapidKey,
        paymentOrangeMoneyEnabled: d.paymentOrangeMoneyEnabled,
        paymentMtnMomoEnabled: d.paymentMtnMomoEnabled,
        paymentCreditCardEnabled: d.paymentCreditCardEnabled,
        paymentProvidersOm: d.paymentProvidersOm,
        paymentProvidersMomo: d.paymentProvidersMomo,
        paymentProvidersCard: d.paymentProvidersCard,
        paymentProviderConfigs: d.paymentProviderConfigs,
    };
    if (d.aiProviders) {
        out.openaiEnabled = d.aiProviders.openai?.enabled;
        const openaiKey = d.aiProviders.openai?.apiKey;
        if (openaiKey && openaiKey.trim() && !openaiKey.includes("\u2022")) {
            out.openaiApiKey = openaiKey.trim();
        }
        out.googleVisionEnabled = d.aiProviders.googleVision?.enabled;
        const gvKey = d.aiProviders.googleVision?.apiKey;
        if (gvKey && gvKey.trim() && !gvKey.includes("\u2022")) {
            out.googleVisionApiKey = gvKey.trim();
        }
        out.xaiEnabled = d.aiProviders.xai?.enabled;
        const xaiKey = d.aiProviders.xai?.apiKey;
        if (xaiKey && xaiKey.trim() && !xaiKey.includes("\u2022")) {
            out.xaiApiKey = xaiKey.trim();
        }
    }
    return out;
}

// ────────────────────────────────────────────────
// Public API – Bootstrap (load everything)
// ────────────────────────────────────────────────

export async function fetchAppData(): Promise<AppDataState> {
    const shouldLogBootstrapFallback = process.env.NODE_ENV === "development";
    let platformStateData = createEmptyAppData();
    let hasBootstrapData = false;
    let isFallbackPlatformState = false;

    try {
        const platformState = await fetchPlatformState();
        platformStateData = platformState.data;
        hasBootstrapData =
            platformStateData.adminAccounts.length > 0 ||
            platformStateData.subscribers.length > 0 ||
            platformStateData.editions.length > 0;
        isFallbackPlatformState = platformState.source === "local-seed-fallback";

        if (hasBootstrapData && !isFallbackPlatformState) {
            return ensureLocalDevAccounts(platformStateData);
        }

        if (shouldLogBootstrapFallback) {
            if (isFallbackPlatformState) {
                console.warn("[fetchAppData] /api/platform-state is using local fallback seed, loading live Strapi collections.");
            }
            console.warn("[fetchAppData] /api/platform-state returned empty data, falling back to collection bootstrap.");
        }
    } catch (error) {
        if (shouldLogBootstrapFallback) {
            console.warn("[fetchAppData] /api/platform-state failed, falling back to collection bootstrap.", error);
        }
    }

    const emptyState = createEmptyAppData();

    const loadCollection = async <R, F>(
        label: string,
        path: string,
        mapFn: (raw: R) => F
    ): Promise<SafeLoadResult<F[]>> => {
        try {
            return {
                data: await fetchAll<R, F>(path, mapFn),
                ok: true,
            };
        } catch (error) {
            if (shouldLogBootstrapFallback) {
                console.warn(`[fetchAppData] ${label} unavailable, using an empty fallback.`, error);
            }
            return {
                data: [],
                ok: false,
            };
        }
    };

    const loadSettings = async (): Promise<SafeLoadResult<PlatformSettings>> => {
        try {
            const res = await strapiGet<StrapiSingle<StrapiRaw>>("/platform-setting");
            return {
                data: res?.data ? mapPlatformSettings(res.data) : emptyState.settings,
                ok: Boolean(res?.data),
            };
        } catch (error) {
            console.warn("[fetchAppData] platform settings unavailable, using defaults.", error);
            return {
                data: emptyState.settings,
                ok: false,
            };
        }
    };

    const [
        editions,
        editionTypes,
        subscribers,
        offers,
        subscriptions,
        devices,
        notifications,
        notificationBatches,
        activityLogs,
        invoices,
        supportTickets,
        campaigns,
        adminAccounts,
        settings,
    ] = await Promise.all([
        loadCollection<StrapiRaw, Edition>("editions", "/editions?publicationState=preview", mapEdition),
        loadCollection<StrapiRaw, EditionType>("edition types", "/edition-types", mapEditionType),
        loadCollection<StrapiRaw, Subscriber>("subscribers", "/subscribers", mapSubscriber),
        loadCollection<StrapiRaw, SubscriptionOffer>("subscription offers", "/subscription-offers", mapOffer),
        loadCollection<StrapiRaw, Subscription>("subscriptions", "/subscriptions", mapSubscription),
        loadCollection<StrapiRaw, Device>("devices", "/devices", mapDevice),
        loadCollection<StrapiRaw, Notification>("notifications", "/notifications", mapNotification),
        loadCollection<StrapiRaw, NotificationBatch>("notification batches", "/notification-batches", mapNotificationBatch),
        loadCollection<StrapiRaw, ActivityLog>("activity logs", "/activity-logs", mapActivityLog),
        loadCollection<StrapiRaw, Invoice>("invoices", "/invoices", mapInvoice),
        loadCollection<StrapiRaw, SupportTicket>("support tickets", "/support-tickets", mapSupportTicket),
        loadCollection<StrapiRaw, Campaign>("campaigns", "/campaigns", mapCampaign),
        loadCollection<StrapiRaw, AdminAccount>("admin accounts", "/admin-accounts", mapAdminAccount),
        loadSettings(),
    ]);

    const successfulLoads = [
        editions,
        editionTypes,
        subscribers,
        offers,
        subscriptions,
        devices,
        notifications,
        notificationBatches,
        activityLogs,
        invoices,
        supportTickets,
        campaigns,
        adminAccounts,
        settings,
    ].filter((entry) => entry.ok).length;

    if (successfulLoads === 0) {
        if (hasBootstrapData) {
            return ensureLocalDevAccounts(platformStateData);
        }
        throw new Error("Unable to load application data from Strapi.");
    }

    const resolvedSubscribers =
        subscribers.data.length > 0
            ? subscribers.data
            : platformStateData.subscribers;
    const resolvedEditions =
        editions.data.length > 0
            ? editions.data
            : platformStateData.editions;
    const resolvedEditionTypes =
        editionTypes.data.length > 0
            ? editionTypes.data
            : platformStateData.editionTypes;
    const resolvedOffers =
        offers.data.length > 0
            ? offers.data
            : platformStateData.offers;
    const resolvedSubscriptions =
        subscriptions.data.length > 0
            ? subscriptions.data
            : platformStateData.subscriptions;
    const resolvedDevices =
        devices.data.length > 0
            ? devices.data
            : platformStateData.devices;
    const resolvedNotifications =
        notifications.data.length > 0
            ? notifications.data
            : platformStateData.notifications;
    const resolvedNotificationBatches =
        notificationBatches.data.length > 0
            ? notificationBatches.data
            : platformStateData.notificationBatches;
    const resolvedActivityLogs =
        activityLogs.data.length > 0
            ? activityLogs.data
            : platformStateData.activityLogs;
    const resolvedInvoices =
        invoices.data.length > 0
            ? invoices.data
            : platformStateData.invoices;
    const resolvedSupportTickets =
        supportTickets.data.length > 0
            ? supportTickets.data
            : platformStateData.supportTickets;
    const resolvedCampaigns =
        campaigns.data.length > 0
            ? campaigns.data
            : platformStateData.campaigns;

    const resolvedAdminAccounts =
        adminAccounts.data.length > 0
            ? adminAccounts.data
            : platformStateData.adminAccounts;
    const resolvedSettings =
        settings.ok
            ? settings.data
            : platformStateData.settings;

    return ensureLocalDevAccounts({
        ...emptyState,
        editions: resolvedEditions,
        editionTypes: mergeEditionTypesWithFallback(resolvedEditionTypes),
        subscribers: mergeBrowserFallback<Subscriber>(
            SUBSCRIBER_FALLBACK_STORAGE_KEY,
            resolvedSubscribers
        ),
        offers: resolvedOffers,
        subscriptions: resolvedSubscriptions,
        devices: resolvedDevices,
        notifications: mergeBrowserFallback<Notification>(
            NOTIFICATION_FALLBACK_STORAGE_KEY,
            resolvedNotifications
        ),
        notificationBatches: resolvedNotificationBatches,
        activityLogs: mergeBrowserFallback<ActivityLog>(
            ACTIVITY_LOG_FALLBACK_STORAGE_KEY,
            resolvedActivityLogs
        ),
        invoices: resolvedInvoices,
        supportTickets: mergeBrowserFallback<SupportTicket>(
            SUPPORT_TICKET_FALLBACK_STORAGE_KEY,
            resolvedSupportTickets
        ),
        campaigns: resolvedCampaigns,
        settings: resolvedSettings,
        adminAccounts: resolvedAdminAccounts,
    });
}

// ────────────────────────────────────────────────
// Public API – Site Assets (platform images)
// ────────────────────────────────────────────────

export interface SiteAssets {
    logo: string;
    loginHero: string;
    defaultCover1: string;
    defaultCover2: string;
    nyangaCover: string;
    dashboardBanner: string;
}

const FALLBACK_ASSETS: SiteAssets = {
    logo: "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/pasted_file_KZ855k_image_c47b9b98.png",
    loginHero: "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/login-hero-HDhULCiEAEHELAnTMbSvJC.webp",
    defaultCover1: "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/ct-cover-1-hBFrS6SwdxoB4iT9rjmrbf.webp",
    defaultCover2: "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/ct-cover-2-3C6Wk3ZxpXA8fJcYgrSENr.webp",
    nyangaCover: "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/nyanga-cover-MUCYP7JwZ2Z4eyubSViyA9.webp",
    dashboardBanner: "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/dashboard-banner-isqBB8uQ9W2oSXW4UErGzy.webp",
};

export async function fetchSiteAssets(): Promise<SiteAssets> {
    const mapSiteAssets = (d: StrapiRaw | null | undefined): SiteAssets => {
        if (!d) return FALLBACK_ASSETS;
        return {
            logo: normalizeAssetUrl(d.logo?.url) || FALLBACK_ASSETS.logo,
            loginHero: normalizeAssetUrl(d.loginHero?.url) || FALLBACK_ASSETS.loginHero,
            defaultCover1: normalizeAssetUrl(d.defaultCover1?.url) || FALLBACK_ASSETS.defaultCover1,
            defaultCover2: normalizeAssetUrl(d.defaultCover2?.url) || FALLBACK_ASSETS.defaultCover2,
            nyangaCover: normalizeAssetUrl(d.nyangaCover?.url) || FALLBACK_ASSETS.nyangaCover,
            dashboardBanner: normalizeAssetUrl(d.dashboardBanner?.url) || FALLBACK_ASSETS.dashboardBanner,
        };
    };

    const getSiteAssetsFrom = async (
        endpoint: (typeof SITE_ASSET_ENDPOINTS)[number]
    ): Promise<StrapiRaw | null> => {
        try {
            const res = await fetch(`${PROXY}${endpoint}`, { cache: "no-store" });
            if (!res.ok) return null;
            const json = (await res.json()) as StrapiSingle<StrapiRaw>;
            return json?.data ?? null;
        } catch {
            return null;
        }
    };

    if (resolvedSiteAssetEndpoint === undefined) {
        resolvedSiteAssetEndpoint = readStoredSiteAssetEndpoint();
    }

    if (resolvedSiteAssetEndpoint === null) {
        return FALLBACK_ASSETS;
    }

    if (resolvedSiteAssetEndpoint) {
        const data = await getSiteAssetsFrom(resolvedSiteAssetEndpoint);
        if (data) return mapSiteAssets(data);
        resolvedSiteAssetEndpoint = null;
        storeSiteAssetEndpoint(null);
        return FALLBACK_ASSETS;
    }

    for (const endpoint of SITE_ASSET_ENDPOINTS) {
        const data = await getSiteAssetsFrom(endpoint);
        if (data) {
            resolvedSiteAssetEndpoint = endpoint;
            storeSiteAssetEndpoint(endpoint);
            return mapSiteAssets(data);
        }
    }

    resolvedSiteAssetEndpoint = null;
    storeSiteAssetEndpoint(null);
    return FALLBACK_ASSETS;
}

// ────────────────────────────────────────────────
// Public API – Upload
// ────────────────────────────────────────────────

export async function uploadFile(
    file: File,
    onProgress?: (ratio: number) => void,
    signal?: AbortSignal
): Promise<{ id: number; url: string }> {
    const form = new FormData();
    form.append("files", file);

    const createAbortError = () => {
        const error = new Error("Upload annulé.");
        error.name = "AbortError";
        return error;
    };

    const createUploadError = (message: string, status?: number) => {
        const error = new Error(message) as Error & { status?: number };
        error.status = status;
        return error;
    };

    const extractErrorMessage = (xhr: XMLHttpRequest): string | null => {
        const payload = xhr.response;

        if (Array.isArray(payload) && payload[0]?.error?.message) {
            return String(payload[0].error.message);
        }

        if (payload && typeof payload === "object" && "error" in payload) {
            const nested = (payload as { error?: unknown }).error;
            if (typeof nested === "string" && nested.trim()) {
                return nested;
            }
            if (nested && typeof nested === "object" && "message" in nested) {
                const message = (nested as { message?: unknown }).message;
                if (typeof message === "string" && message.trim()) {
                    return message;
                }
            }
        }

        const text = xhr.responseText?.trim();
        if (text) {
            return text;
        }

        return null;
    };

    const uploadWithXhr = (
        targetUrl: string,
        token: string | null
    ): Promise<{ id: number; url: string }> =>
        new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            let settled = false;
            xhr.open("POST", targetUrl);
            xhr.responseType = "json";

            const resolveOnce = (value: { id: number; url: string }) => {
                if (settled) {
                    return;
                }
                settled = true;
                resolve(value);
            };

            const rejectOnce = (error: Error) => {
                if (settled) {
                    return;
                }
                settled = true;
                reject(error);
            };

            if (token) {
                xhr.setRequestHeader("Authorization", `Bearer ${token}`);
            }

            if (signal) {
                if (signal.aborted) {
                    rejectOnce(createAbortError());
                    return;
                }

                signal.addEventListener("abort", () => {
                    try {
                        xhr.abort();
                    } catch {
                        /* ignore */
                    }
                    rejectOnce(createAbortError());
                }, { once: true });
            }

            xhr.upload.onprogress = (event) => {
                if (!onProgress || !event.lengthComputable || event.total <= 0) {
                    return;
                }

                onProgress(Math.min(1, Math.max(0, event.loaded / event.total)));
            };

            xhr.onerror = () => {
                rejectOnce(createUploadError("Upload failed (network error)", 0));
            };

            xhr.onabort = () => {
                rejectOnce(createAbortError());
            };

            xhr.onload = () => {
                if (settled) {
                    return;
                }
                if (xhr.status < 200 || xhr.status >= 300) {
                    const message = extractErrorMessage(xhr) ?? `Upload failed (${xhr.status})`;
                    rejectOnce(createUploadError(message, xhr.status));
                    return;
                }

                const uploaded = xhr.response as Array<{ id: number; url: string }>;
                const first = uploaded?.[0];

                if (!first?.id || !first?.url) {
                    rejectOnce(createUploadError("Upload failed (invalid server response)"));
                    return;
                }

                onProgress?.(1);
                resolveOnce({ id: first.id, url: normalizeAssetUrl(first.url) });
            };

            xhr.send(form);
        });

    const defaultStrapiUrl =
        process.env.NODE_ENV === "production"
            ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
            : "http://localhost:1337";
    const directStrapiUrl = (
        process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
    ).replace(/\/$/, "");
    const directUploadToken = process.env.NEXT_PUBLIC_STRAPI_UPLOAD_TOKEN ?? null;

    // When a dedicated upload token is available, go directly to Strapi first
    // to bypass the Next.js 10 MB middleware body size limit.
    // Fall back to the proxy route (no token needed but limited to 10 MB by Next.js).
    const uploadTargets: Array<{ url: string; token: string | null }> = directUploadToken
        ? [
            { url: `${directStrapiUrl}/api/upload`, token: directUploadToken },
            { url: "/api/upload", token: null },
        ]
        : [
            { url: "/api/upload", token: null },
            { url: `${directStrapiUrl}/api/upload`, token: null },
        ];

    let lastError: (Error & { status?: number }) | null = null;

    for (const target of uploadTargets) {
        try {
            return await uploadWithXhr(target.url, target.token);
        } catch (error) {
            if (isAbortError(error) || signal?.aborted) {
                throw error;
            }
            lastError = error as Error & { status?: number };
            continue;
        }
    }

    if (lastError?.status === 413) {
        throw new Error("Upload refuse (413): PDF trop volumineux pour la passerelle actuelle.");
    }

    throw lastError ?? new Error("Upload failed");
}

export async function uploadDataUrl(
    dataUrl: string,
    filename: string,
    onProgress?: (ratio: number) => void,
    signal?: AbortSignal
): Promise<{ id: number; url: string }> {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const file = new File([blob], filename, { type: blob.type });
    return uploadFile(file, onProgress, signal);
}

// ────────────────────────────────────────────────
// Public API – Individual CRUD per entity
// ────────────────────────────────────────────────

// --- Editions ---
export const apiEditions = {
    list: () => fetchAll<StrapiRaw, Edition>("/editions", mapEdition),
    create: async (d: Omit<Edition, "id">, options?: { signal?: AbortSignal }) => {
        const res = await strapiPost<StrapiSingle<StrapiRaw>>("/editions", { data: toStrapiEdition(d) }, 2, options);
        return mapEdition(res.data);
    },
    update: async (id: string, d: Partial<Edition>, options?: { signal?: AbortSignal }) => {
        const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/editions/${id}`, { data: toStrapiEdition(d) }, 2, options);
        return mapEdition(res.data);
    },
    delete: (id: string, options?: { signal?: AbortSignal }) => strapiDelete(`/editions/${id}`, 2, options),
};

// --- Edition Types ---
export const apiEditionTypes = {
    list: async () =>
        mergeEditionTypesWithFallback(
            await fetchAll<StrapiRaw, EditionType>("/edition-types", mapEditionType)
        ),
    create: async (d: Omit<EditionType, "id">) => {
        try {
            const res = await strapiPost<StrapiSingle<StrapiRaw>>("/edition-types", { data: d });
            return mapEditionType(res.data);
        } catch (error) {
            if (!shouldUseEditionTypeFallback(error)) {
                throw error;
            }

            console.warn("[apiEditionTypes.create] Strapi unavailable, using local fallback.", error);
            return persistEditionTypeFallbackCreate(d);
        }
    },
    update: async (id: string, d: Partial<EditionType>) => {
        const { id: _id, ...rest } = d as any;
        try {
            const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/edition-types/${id}`, { data: rest });
            clearEditionTypeFallbackEntry(id);
            return mapEditionType(res.data);
        } catch (error) {
            if (!shouldUseEditionTypeFallback(error)) {
                throw error;
            }

            console.warn("[apiEditionTypes.update] Strapi unavailable, using local fallback.", error);
            return persistEditionTypeFallbackUpdate(id, rest);
        }
    },
    delete: async (id: string) => {
        try {
            await strapiDelete(`/edition-types/${id}`);
            clearEditionTypeFallbackEntry(id);
        } catch (error) {
            if (!shouldUseEditionTypeFallback(error)) {
                throw error;
            }

            console.warn("[apiEditionTypes.delete] Strapi unavailable, using local fallback.", error);
            persistEditionTypeFallbackDelete(id);
        }
    },
};

// --- Subscribers ---
export const apiSubscribers = {
    list: () => fetchAll<StrapiRaw, Subscriber>("/subscribers", mapSubscriber),
    create: async (d: Omit<Subscriber, "id">) => {
        const res = await strapiPost<StrapiSingle<StrapiRaw>>("/subscribers", { data: toStrapiSubscriber(d) });
        return mapSubscriber(res.data);
    },
    update: async (id: string, d: Partial<Subscriber>) => {
        if (isLocalFallbackId(id)) {
            return updateBrowserFallback<Subscriber>(
                SUBSCRIBER_FALLBACK_STORAGE_KEY,
                id,
                d
            );
        }

        try {
            const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/subscribers/${id}`, { data: toStrapiSubscriber(d) });
            return mapSubscriber(res.data);
        } catch (error) {
            if (!shouldUseSubscriberFallback(error)) {
                throw error;
            }

            console.warn("[apiSubscribers.update] Strapi unavailable, using local fallback.", error);
            return updateBrowserFallback<Subscriber>(
                SUBSCRIBER_FALLBACK_STORAGE_KEY,
                id,
                d
            );
        }
    },
    delete: (id: string) => strapiDelete(`/subscribers/${id}`),
};

// --- Subscription Offers ---
export const apiOffers = {
    list: () => fetchAll<StrapiRaw, SubscriptionOffer>("/subscription-offers", mapOffer),
    create: async (d: Omit<SubscriptionOffer, "id">) => {
        const { id: _id, ...rest } = d as any;
        const res = await strapiPost<StrapiSingle<StrapiRaw>>("/subscription-offers", { data: rest });
        return mapOffer(res.data);
    },
    update: async (id: string, d: Partial<SubscriptionOffer>) => {
        const { id: _id, ...rest } = d as any;
        const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/subscription-offers/${id}`, { data: rest });
        return mapOffer(res.data);
    },
};

// --- Subscriptions ---
export const apiSubscriptions = {
    list: () => fetchAll<StrapiRaw, Subscription>("/subscriptions", mapSubscription),
    create: async (d: Omit<Subscription, "id">) => {
        const res = await strapiPost<StrapiSingle<StrapiRaw>>("/subscriptions", { data: toStrapiSubscription(d) });
        return mapSubscription(res.data);
    },
    update: async (id: string, d: Partial<Subscription>) => {
        const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/subscriptions/${id}`, { data: toStrapiSubscription(d) });
        return mapSubscription(res.data);
    },
};

// --- Devices ---
export const apiDevices = {
    list: () => fetchAll<StrapiRaw, Device>("/devices", mapDevice),
    create: async (d: Omit<Device, "id">) => {
        const res = await strapiPost<StrapiSingle<StrapiRaw>>("/devices", { data: toStrapiDevice(d) });
        return mapDevice(res.data);
    },
    update: async (id: string, d: Partial<Device>) => {
        const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/devices/${id}`, { data: toStrapiDevice(d) });
        return mapDevice(res.data);
    },
    delete: (id: string) => strapiDelete(`/devices/${id}`),
};

// --- Notifications ---
export const apiNotifications = {
    list: () => fetchAll<StrapiRaw, Notification>("/notifications", mapNotification),
    create: async (d: Omit<Notification, "id">) => {
        if (isLocalFallbackId(d.subscriberId)) {
            return createBrowserFallback<Notification>(
                NOTIFICATION_FALLBACK_STORAGE_KEY,
                "local-notification",
                d
            );
        }

        try {
            const res = await strapiPost<StrapiSingle<StrapiRaw>>("/notifications", { data: toStrapiNotification(d) });
            return mapNotification(res.data);
        } catch (error) {
            if (!shouldUseBrowserFallback(error)) {
                throw error;
            }

            console.warn("[apiNotifications.create] Strapi unavailable, using local fallback.", error);
            return createBrowserFallback<Notification>(
                NOTIFICATION_FALLBACK_STORAGE_KEY,
                "local-notification",
                d
            );
        }
    },
    update: async (id: string, d: Partial<Notification>) => {
        if (isLocalFallbackId(id)) {
            return updateBrowserFallback<Notification>(
                NOTIFICATION_FALLBACK_STORAGE_KEY,
                id,
                d
            );
        }

        try {
            const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/notifications/${id}`, { data: toStrapiNotification(d) });
            return mapNotification(res.data);
        } catch (error) {
            if (!shouldUseBrowserFallback(error)) {
                throw error;
            }

            console.warn("[apiNotifications.update] Strapi unavailable, using local fallback.", error);
            return updateBrowserFallback<Notification>(
                NOTIFICATION_FALLBACK_STORAGE_KEY,
                id,
                d
            );
        }
    },
};

// --- Notification Batches ---
export const apiNotificationBatches = {
    list: () => fetchAll<StrapiRaw, NotificationBatch>("/notification-batches", mapNotificationBatch),
    create: async (d: Omit<NotificationBatch, "id">) => {
        const { id: _id, ...rest } = d as any;
        const res = await strapiPost<StrapiSingle<StrapiRaw>>("/notification-batches", { data: rest });
        return mapNotificationBatch(res.data);
    },
};

// --- Activity Logs ---
export const apiActivityLogs = {
    list: () => fetchAll<StrapiRaw, ActivityLog>("/activity-logs", mapActivityLog),
    create: async (d: Omit<ActivityLog, "id">, options?: { signal?: AbortSignal }) => {
        const { id: _id, ...rest } = d as any;
        try {
            const res = await strapiPost<StrapiSingle<StrapiRaw>>("/activity-logs", { data: rest }, 2, options);
            return mapActivityLog(res.data);
        } catch (error) {
            if (!shouldUseBrowserFallback(error)) {
                throw error;
            }

            console.warn("[apiActivityLogs.create] Strapi unavailable, using local fallback.", error);
            return createBrowserFallback<ActivityLog>(
                ACTIVITY_LOG_FALLBACK_STORAGE_KEY,
                "local-activity-log",
                rest
            );
        }
    },
};

// --- Invoices ---
export const apiInvoices = {
    list: () => fetchAll<StrapiRaw, Invoice>("/invoices", mapInvoice),
    create: async (d: Omit<Invoice, "id">) => {
        const res = await strapiPost<StrapiSingle<StrapiRaw>>("/invoices", { data: toStrapiInvoice(d) });
        return mapInvoice(res.data);
    },
    update: async (id: string, d: Partial<Invoice>) => {
        const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/invoices/${id}`, { data: toStrapiInvoice(d) });
        return mapInvoice(res.data);
    },
};

// --- Support Tickets ---
export const apiSupportTickets = {
    list: () => fetchAll<StrapiRaw, SupportTicket>("/support-tickets", mapSupportTicket),
    create: async (d: Omit<SupportTicket, "id">) => {
        if (isLocalFallbackId(d.subscriberId)) {
            return createBrowserFallback<SupportTicket>(
                SUPPORT_TICKET_FALLBACK_STORAGE_KEY,
                "local-support-ticket",
                d
            );
        }

        try {
            const res = await strapiPost<StrapiSingle<StrapiRaw>>("/support-tickets", { data: toStrapiSupportTicket(d) });
            return mapSupportTicket(res.data);
        } catch (error) {
            if (!shouldUseBrowserFallback(error)) {
                throw error;
            }

            console.warn("[apiSupportTickets.create] Strapi unavailable, using local fallback.", error);
            return createBrowserFallback<SupportTicket>(
                SUPPORT_TICKET_FALLBACK_STORAGE_KEY,
                "local-support-ticket",
                d
            );
        }
    },
    update: async (id: string, d: Partial<SupportTicket>) => {
        if (isLocalFallbackId(id)) {
            return updateBrowserFallback<SupportTicket>(
                SUPPORT_TICKET_FALLBACK_STORAGE_KEY,
                id,
                d
            );
        }

        try {
            const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/support-tickets/${id}`, { data: toStrapiSupportTicket(d) });
            return mapSupportTicket(res.data);
        } catch (error) {
            if (!shouldUseBrowserFallback(error)) {
                throw error;
            }

            console.warn("[apiSupportTickets.update] Strapi unavailable, using local fallback.", error);
            return updateBrowserFallback<SupportTicket>(
                SUPPORT_TICKET_FALLBACK_STORAGE_KEY,
                id,
                d
            );
        }
    },
};

// --- Campaigns ---
export const apiCampaigns = {
    list: () => fetchAll<StrapiRaw, Campaign>("/campaigns", mapCampaign),
    create: async (d: Omit<Campaign, "id">) => {
        const res = await strapiPost<StrapiSingle<StrapiRaw>>("/campaigns", { data: toStrapiCampaign(d) });
        return mapCampaign(res.data);
    },
    update: async (id: string, d: Partial<Campaign>) => {
        const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/campaigns/${id}`, { data: toStrapiCampaign(d) });
        return mapCampaign(res.data);
    },
    delete: (id: string) => strapiDelete(`/campaigns/${id}`),
    send: async (id: string): Promise<{ ok: boolean; sent: number; failed: number; total: number; provider?: string }> => {
        // Campaign sending is synchronous server-side: it loops through all
        // recipients and awaits each provider response. Use a generous timeout
        // (5 minutes) and disable retries to avoid duplicate sends if the
        // request stalls.
        const res = await strapiPost<{ ok: boolean; sent: number; failed: number; total: number; provider?: string }>(
            `/campaigns/send/${id}`,
            {},
            0,
            { timeoutMs: 5 * 60_000 },
        );
        return res;
    },
    recipients: async (id: string): Promise<CampaignRecipient[]> => {
        const res = await strapiGet<{ data: StrapiRaw[] }>(`/campaigns/${id}/recipients`);
        return (res.data || []).map(mapCampaignRecipient);
    },
    refreshMetrics: async (id: string): Promise<{
        ok: boolean;
        delivered: number;
        opened: number;
        clicked: number;
        failed: number;
        total: number;
        provider?: string;
        unsupportedProvider?: boolean;
    }> => {
        const res = await strapiPost<{
            ok: boolean;
            delivered: number;
            opened: number;
            clicked: number;
            failed: number;
            total: number;
            provider?: string;
            unsupportedProvider?: boolean;
        }>(`/campaigns/${id}/refresh-metrics`, {});
        return res;
    },
};

// --- Admin Accounts ---
export const apiAdminAccounts = {
    list: () => fetchAll<StrapiRaw, AdminAccount>("/admin-accounts", mapAdminAccount),
    create: async (d: Omit<AdminAccount, "id">) => {
        const { id: _id, ...rest } = d as any;
        const res = await strapiPost<StrapiSingle<StrapiRaw>>("/admin-accounts", { data: rest });
        return mapAdminAccount(res.data);
    },
    update: async (id: string, d: Partial<AdminAccount>) => {
        const { id: _id, ...rest } = d as any;
        const res = await strapiPut<StrapiSingle<StrapiRaw>>(`/admin-accounts/${id}`, { data: rest });
        return mapAdminAccount(res.data);
    },
};

// --- Platform Settings ---
export const apiSettings = {
    get: async (): Promise<PlatformSettings | null> => {
        try {
            const res = await strapiGet<StrapiSingle<StrapiRaw>>("/platform-setting");
            return res.data ? mapPlatformSettings(res.data) : null;
        } catch { return null; }
    },
    update: async (d: Partial<PlatformSettings>) => {
        const res = await strapiPut<StrapiSingle<StrapiRaw>>(
            `/platform-setting`,
            { data: toStrapiSettings(d) }
        );
        return mapPlatformSettings(res.data);
    },
};
