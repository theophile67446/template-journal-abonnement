/**
 * Contrôle d'accès lecteur PDF (aligné sur le kiosque abonné).
 */

const defaultStrapiUrl =
    process.env.NODE_ENV === "production"
        ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
        : "http://localhost:1337";

export const readerStrapiBaseUrl = (
    process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");

const strapiApiToken = process.env.STRAPI_API_TOKEN;
const FETCH_TIMEOUT_MS = 20000;

export type { ReaderAccessResult } from "@/lib/reader-access-types";
import type { ReaderAccessResult } from "@/lib/reader-access-types";
import {
    buildReaderAccessCacheKey,
    getCachedReaderAccess,
    invalidateReaderAccessForSubscriber,
    setCachedReaderAccess,
} from "@/lib/reader-access-cache";

export function parseFrDateSafe(value: unknown): Date | null {
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }
    if (typeof value !== "string" || value.trim().length === 0) {
        return null;
    }
    const trimmed = value.trim();
    const [datePart] = trimmed.split(" ");

    if (datePart.includes("/")) {
        const parts = datePart.split("/").map((chunk) => Number(chunk));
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
        typeof raw.subscriptionStatus === "string"
            ? raw.subscriptionStatus
            : typeof raw.status === "string"
              ? raw.status
              : "";
    return explicit.trim().toLowerCase();
}

async function fetchWithTimeout(input: string, init?: RequestInit) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
        return await fetch(input, {
            ...init,
            signal: controller.signal,
        });
    } finally {
        clearTimeout(timeout);
    }
}

function buildStrapiHeaders() {
    return {
        Accept: "application/json",
        ...(strapiApiToken ? { Authorization: `Bearer ${strapiApiToken}` } : {}),
    };
}

function isStrapiReaderAccessEndpointEnabled(): boolean {
    return process.env.READER_ACCESS_STRAPI_ENDPOINT === "true";
}

async function checkReaderAccessViaStrapiEndpoint(
    subscriberId: string,
    edition: Record<string, unknown>
): Promise<ReaderAccessResult | null> {
    const editionId = String(edition.documentId ?? edition.id ?? "");
    if (!editionId) {
        return null;
    }

    try {
        const params = new URLSearchParams({ editionId });
        const response = await fetchWithTimeout(
            `${readerStrapiBaseUrl}/api/subscribers/${encodeURIComponent(subscriberId)}/reader-access?${params.toString()}`,
            {
                headers: buildStrapiHeaders(),
                cache: "no-store",
            }
        );

        if (!response.ok) {
            return null;
        }

        const payload = (await response.json()) as {
            allowed?: boolean;
            reason?: string;
            debug?: Record<string, unknown>;
        };

        return {
            allowed: Boolean(payload.allowed),
            reason: typeof payload.reason === "string" ? payload.reason : "unknown",
            debug:
                payload.debug && typeof payload.debug === "object"
                    ? payload.debug
                    : {
                          subscriberId,
                          editionDocumentId: editionId,
                          source: "strapi_reader_access_endpoint",
                      },
        };
    } catch {
        return null;
    }
}

async function checkSubscriberReaderAccessLegacy(
    subscriberId: string,
    edition: Record<string, unknown>,
    finish: (result: ReaderAccessResult) => ReaderAccessResult
): Promise<ReaderAccessResult> {
    const editionId = String(edition.documentId ?? edition.id ?? "");
    const editionDate = edition.date ?? edition.publishedAt ?? edition.title;
    const debug: Record<string, unknown> = {
        subscriberId,
        editionDate,
        editionDocumentId: edition.documentId ?? edition.id,
    };

    const subscriber = await fetchSingleRecord("subscribers", subscriberId);
    if (!subscriber) {
        return finish({ allowed: false, reason: "subscriber_not_found", debug });
    }

    if (subscriber.isActive === false) {
        return finish({ allowed: false, reason: "account_inactive", debug });
    }

    const accountStatus =
        typeof subscriber.accountStatus === "string"
            ? subscriber.accountStatus.trim().toLowerCase()
            : "";
    debug.accountStatus = accountStatus;

    if (accountStatus === "suspendu") {
        return finish({ allowed: false, reason: "account_suspended", debug });
    }

    const personalSubscriptions = await fetchSubscriptionsForSubscriber(subscriberId);
    const organizationId = extractOrganizationId(subscriber);
    const organizationSubscriptions = organizationId
        ? await fetchOrganizationSubscriptions(organizationId)
        : [];
    const subscriptions = [...personalSubscriptions, ...organizationSubscriptions];

    const invQuery = new URLSearchParams();
    invQuery.set("filters[subscriberId][$eq]", subscriberId);
    invQuery.set("filters[paymentStatus][$eq]", "Payée");
    invQuery.set("pagination[limit]", "200");
    const paidInvoices = await fetchList("invoices", invQuery);
    const paidSubscriptionIds = new Set(
        paidInvoices
            .map((inv) => String(inv.subscriptionId ?? ""))
            .filter((id) => id.length > 0 && !id.startsWith("single-edition:"))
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
        return finish({ allowed: true, reason: "period_match", debug });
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
            const seatsUsed = await countActiveOrganizationMembers(organizationId);
            debug.organizationAccess = { organizationId, seatCount, seatsUsed };
            if (seatsUsed <= seatCount) {
                return finish({ allowed: true, reason: "organization_period_match", debug });
            }
            return finish({ allowed: false, reason: "organization_seats_exceeded", debug });
        }
    }

    if (legacySubscriberExpiryAccess(subscriber, editionDate)) {
        debug.legacyExpiry = subscriber.expiry;
        return finish({ allowed: true, reason: "subscriber_expiry_match", debug });
    }

    if (editionId) {
        const singleQuery = new URLSearchParams();
        singleQuery.set("filters[subscriberId][$eq]", subscriberId);
        singleQuery.set("filters[paymentStatus][$eq]", "Payée");
        singleQuery.set("filters[subscriptionId][$eq]", `single-edition:${editionId}`);
        singleQuery.set("pagination[limit]", "1");
        const singleInvoices = await fetchList("invoices", singleQuery);
        if (singleInvoices.length > 0) {
            return finish({ allowed: true, reason: "single_edition_invoice", debug });
        }
    }

    return finish({ allowed: false, reason: "no_active_period_no_single_edition", debug });
}

async function fetchSingleRecord(resource: string, documentId: string) {
    const response = await fetchWithTimeout(`${readerStrapiBaseUrl}/api/${resource}/${documentId}`, {
        headers: buildStrapiHeaders(),
        cache: "no-store",
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { data?: Record<string, unknown> };
    return payload.data ?? null;
}

async function fetchList(resource: string, query: URLSearchParams) {
    const response = await fetchWithTimeout(
        `${readerStrapiBaseUrl}/api/${resource}?${query.toString()}`,
        {
            headers: buildStrapiHeaders(),
            cache: "no-store",
        }
    );
    if (!response.ok) return [] as Array<Record<string, unknown>>;
    const payload = (await response.json()) as { data?: Array<Record<string, unknown>> };
    return payload.data ?? [];
}

async function fetchSubscriptionsForSubscriber(subscriberId: string) {
    const filteredQuery = new URLSearchParams();
    filteredQuery.set("filters[subscriberId][$eq]", subscriberId);
    filteredQuery.set("pagination[limit]", "200");

    let rows = await fetchList("subscriptions", filteredQuery);
    if (rows.length > 0) {
        return rows;
    }

    const broadQuery = new URLSearchParams();
    broadQuery.set("pagination[limit]", "500");
    const all = await fetchList("subscriptions", broadQuery);
    return all.filter((row) => String(row.subscriberId ?? "") === subscriberId);
}

async function fetchOrganizationSubscriptions(organizationId: string) {
    const query = new URLSearchParams();
    query.set("filters[organizationId][$eq]", organizationId);
    query.set("filters[billingScope][$eq]", "organization");
    query.set("pagination[limit]", "50");
    return fetchList("subscriptions", query);
}

async function countActiveOrganizationMembers(organizationId: string) {
    const query = new URLSearchParams();
    query.set("filters[organization][documentId][$eq]", organizationId);
    query.set("filters[isActive][$ne]", "false");
    query.set("pagination[limit]", "500");
    const members = await fetchList("subscribers", query);
    return members.filter((row) => {
        const status =
            typeof row.accountStatus === "string"
                ? row.accountStatus.trim().toLowerCase()
                : "";
        return status !== "suspendu";
    }).length;
}

function extractOrganizationId(subscriber: Record<string, unknown>): string | null {
    const org = subscriber.organization;
    if (typeof org === "string" && org.trim()) return org.trim();
    if (org && typeof org === "object" && !Array.isArray(org)) {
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
    const subId = String(subscription.documentId ?? subscription.id ?? "");

    if (status === "annulé" || status === "suspendu") {
        return false;
    }

    if (status === "en_attente") {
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
    if (typeof expiry !== "string" || !expiry.trim()) {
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

export function invalidateReaderAccessCacheForSession(subscriberId: string): void {
    invalidateReaderAccessForSubscriber(subscriberId);
}

export async function checkSubscriberReaderAccess(
    subscriberId: string,
    edition: Record<string, unknown>
): Promise<ReaderAccessResult> {
    const editionId = String(edition.documentId ?? edition.id ?? "");
    const editionDateKey = String(edition.date ?? edition.publishedAt ?? "");
    const cacheKey = buildReaderAccessCacheKey(subscriberId, editionId, editionDateKey);
    const cached = getCachedReaderAccess(cacheKey);
    if (cached) {
        return cached;
    }

    const finish = (result: ReaderAccessResult): ReaderAccessResult => {
        setCachedReaderAccess(cacheKey, result);
        return result;
    };

    if (isStrapiReaderAccessEndpointEnabled()) {
        const remote = await checkReaderAccessViaStrapiEndpoint(subscriberId, edition);
        if (remote) {
            return finish(remote);
        }
    }

    return checkSubscriberReaderAccessLegacy(subscriberId, edition, finish);
}
