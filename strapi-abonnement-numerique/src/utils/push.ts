/**
 * Firebase Cloud Messaging helper. Loads service-account credentials from the
 * platform settings (singleType `platform-setting`) at runtime, so admins can
 * rotate credentials from the dashboard without redeploying Strapi.
 */

import type { Core } from '@strapi/strapi';
import * as admin from 'firebase-admin';

type ServiceAccountFields = {
    projectId?: string;
    clientEmail?: string;
    privateKey?: string;
};

let cachedFingerprint: string | null = null;
let cachedApp: admin.app.App | null = null;

function fingerprint(s: ServiceAccountFields): string {
    return [s.projectId ?? '', s.clientEmail ?? '', (s.privateKey ?? '').slice(0, 64)].join('|');
}

async function loadCredentials(strapi: Core.Strapi): Promise<ServiceAccountFields | null> {
    try {
        const setting = await (strapi.documents('api::platform-setting.platform-setting' as any) as any)
            .findFirst({});
        if (!setting) return null;
        return {
            projectId: setting.firebaseProjectId ?? undefined,
            clientEmail: setting.firebaseClientEmail ?? undefined,
            privateKey: setting.firebasePrivateKey ?? undefined,
        };
    } catch {
        return null;
    }
}

async function getApp(strapi: Core.Strapi): Promise<admin.app.App | null> {
    const creds = await loadCredentials(strapi);
    if (!creds || !creds.projectId || !creds.clientEmail || !creds.privateKey) {
        return null;
    }

    const fp = fingerprint(creds);
    if (cachedApp && cachedFingerprint === fp) return cachedApp;

    // If credentials changed, drop the existing app.
    if (cachedApp) {
        try {
            await cachedApp.delete();
        } catch {
            /* ignore */
        }
        cachedApp = null;
    }

    // Restore literal newlines if the value was stored escaped.
    const privateKey = creds.privateKey.replace(/\\n/g, '\n');

    cachedApp = admin.initializeApp(
        {
            credential: admin.credential.cert({
                projectId: creds.projectId,
                clientEmail: creds.clientEmail,
                privateKey,
            }),
        },
        `ct-fcm-${fp.slice(0, 8)}-${Date.now()}`
    );
    cachedFingerprint = fp;
    return cachedApp;
}

export type PushPayload = {
    title: string;
    body: string;
    data?: Record<string, string>;
    clickAction?: string;
};

export type PushTarget =
    | { tokens: string[] }
    | { topic: string };

export type PushSendResult = {
    ok: boolean;
    sent: number;
    failed: number;
    invalidTokens: string[];
    error?: string;
};

/**
 * Sends a push notification to one or many device tokens.
 * Silently no-ops (returns ok:false) if Firebase is not configured.
 */
export async function sendPush(
    strapi: Core.Strapi,
    target: PushTarget,
    payload: PushPayload
): Promise<PushSendResult> {
    const result: PushSendResult = { ok: false, sent: 0, failed: 0, invalidTokens: [] };

    const app = await getApp(strapi).catch(() => null);
    if (!app) {
        result.error = 'firebase-not-configured';
        return result;
    }

    const messaging = app.messaging();
    const baseMessage: admin.messaging.MessagingPayload['notification'] = {
        title: payload.title,
        body: payload.body,
    };
    const data: Record<string, string> = { ...(payload.data ?? {}) };
    if (payload.clickAction) data.click_action = payload.clickAction;

    try {
        if ('topic' in target) {
            const id = await messaging.send({
                topic: target.topic,
                notification: baseMessage,
                data,
                webpush: { fcmOptions: payload.clickAction ? { link: payload.clickAction } : undefined },
            });
            result.ok = Boolean(id);
            result.sent = id ? 1 : 0;
            return result;
        }

        const tokens = (target.tokens ?? []).filter(Boolean);
        if (tokens.length === 0) {
            result.error = 'no-tokens';
            return result;
        }

        const response = await messaging.sendEachForMulticast({
            tokens,
            notification: baseMessage,
            data,
            webpush: { fcmOptions: payload.clickAction ? { link: payload.clickAction } : undefined },
        });

        result.sent = response.successCount;
        result.failed = response.failureCount;
        result.ok = response.successCount > 0;

        response.responses.forEach((r, i) => {
            if (!r.success) {
                const code = r.error?.code ?? '';
                if (
                    code === 'messaging/invalid-registration-token' ||
                    code === 'messaging/registration-token-not-registered'
                ) {
                    result.invalidTokens.push(tokens[i]);
                }
            }
        });

        return result;
    } catch (err: any) {
        result.error = err?.message ?? 'send-error';
        return result;
    }
}

/**
 * Resolves the FCM tokens registered for a given subscriber (across web + RN).
 * Looks them up on the Device collection (pushToken field).
 */
export async function getTokensForSubscriber(
    strapi: Core.Strapi,
    subscriberId: string
): Promise<string[]> {
    if (!subscriberId) return [];
    const devices = await (strapi.documents('api::device.device' as any) as any)
        .findMany({
            filters: { subscriberId, pushToken: { $notNull: true } },
            limit: 50,
        })
        .catch(() => []);
    const seen = new Set<string>();
    for (const d of devices ?? []) {
        const t = (d as any).pushToken;
        if (typeof t === 'string' && t.length > 10) seen.add(t);
    }
    return Array.from(seen);
}

/**
 * Removes invalid tokens (returned by FCM) from the Device collection.
 */
export async function pruneInvalidTokens(strapi: Core.Strapi, tokens: string[]) {
    for (const token of tokens) {
        try {
            const list = await (strapi.documents('api::device.device' as any) as any).findMany({
                filters: { pushToken: token },
                limit: 5,
            });
            for (const d of list ?? []) {
                await (strapi.documents('api::device.device' as any) as any).update({
                    documentId: (d as any).documentId,
                    data: { pushToken: null, pushPlatform: null },
                });
            }
        } catch (err) {
            strapi.log.warn(`[push] prune token failed: ${(err as any)?.message ?? err}`);
        }
    }
}

/**
 * Convenience: send a push to every device of a given subscriber.
 * Use alongside an email send to deliver the same message via push.
 */
export async function sendPushToSubscriber(
    strapi: Core.Strapi,
    subscriberId: string,
    payload: PushPayload
): Promise<PushSendResult> {
    const tokens = await getTokensForSubscriber(strapi, subscriberId);
    if (tokens.length === 0) {
        return { ok: false, sent: 0, failed: 0, invalidTokens: [], error: 'no-tokens' };
    }
    const result = await sendPush(strapi, { tokens }, payload);
    if (result.invalidTokens.length > 0) {
        await pruneInvalidTokens(strapi, result.invalidTokens);
    }
    return result;
}

/**
 * Same as sendPushToSubscriber but resolves the subscriber by email
 * (used when only the address is known, e.g. inside the email controller).
 */
export async function sendPushToSubscriberByEmail(
    strapi: Core.Strapi,
    email: string,
    payload: PushPayload
): Promise<PushSendResult> {
    if (!email) return { ok: false, sent: 0, failed: 0, invalidTokens: [], error: 'no-email' };
    const subscribers = await (strapi.documents('api::subscriber.subscriber' as any) as any)
        .findMany({
            filters: { email: email.trim().toLowerCase() },
            limit: 1,
        })
        .catch(() => []);
    const subscriber = subscribers?.[0];
    if (!subscriber) {
        return { ok: false, sent: 0, failed: 0, invalidTokens: [], error: 'subscriber-not-found' };
    }
    return sendPushToSubscriber(strapi, (subscriber as any).id ?? (subscriber as any).documentId, payload);
}

/**
 * Returns whether push notifications are globally enabled.
 */
export async function isPushEnabled(strapi: Core.Strapi): Promise<boolean> {
    try {
        const setting = await (strapi.documents('api::platform-setting.platform-setting' as any) as any)
            .findFirst({});
        return Boolean(setting?.pushNotificationsEnabled);
    } catch {
        return false;
    }
}
