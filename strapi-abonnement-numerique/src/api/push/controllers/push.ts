import type { Core } from '@strapi/strapi';
import { sendPush, sendPushToSubscriber, sendPushToSubscriberByEmail } from '../../../utils/push';

const controller: Core.Controller = {
    /**
     * POST /api/push/register-token
     * Body: { token, platform: "web" | "android" | "ios", subscriberId?, userAgent? }
     *
     * Stores or refreshes a device push token. If a Device row matches
     * (by subscriberId + platform or by token) it is updated; otherwise
     * a lightweight registration row is created.
     */
    async registerToken(ctx) {
        const { token, platform, subscriberId, userAgent } = ctx.request.body as {
            token?: string;
            platform?: 'web' | 'android' | 'ios';
            subscriberId?: string;
            userAgent?: string;
        };

        if (!token || !platform) {
            return ctx.badRequest('token and platform are required.');
        }

        const now = new Date().toISOString();
        const deviceUid = 'api::device.device' as any;

        // Try to locate an existing device row for this token.
        const existingByToken = await (strapi.documents(deviceUid) as any)
            .findMany({ filters: { pushToken: token }, limit: 1 })
            .catch(() => []);

        if (existingByToken && existingByToken[0]) {
            const doc = existingByToken[0];
            await (strapi.documents(deviceUid) as any).update({
                documentId: doc.documentId,
                data: {
                    pushToken: token,
                    pushPlatform: platform,
                    pushTokenUpdatedAt: now,
                    ...(subscriberId ? { subscriberId } : {}),
                    ...(userAgent ? { userAgent } : {}),
                    lastActive: now,
                },
            });
            ctx.body = { ok: true, action: 'updated', documentId: doc.documentId };
            return;
        }

        // Otherwise, if we have a subscriberId, look for one of their devices
        // matching the platform / userAgent so we attach the token to it.
        if (subscriberId) {
            const own = await (strapi.documents(deviceUid) as any)
                .findMany({ filters: { subscriberId }, limit: 25 })
                .catch(() => []);
            const match =
                (own ?? []).find((d: any) => d.userAgent && userAgent && d.userAgent === userAgent) ??
                (own ?? []).find((d: any) => !d.pushToken);
            if (match) {
                await (strapi.documents(deviceUid) as any).update({
                    documentId: match.documentId,
                    data: {
                        pushToken: token,
                        pushPlatform: platform,
                        pushTokenUpdatedAt: now,
                        lastActive: now,
                        ...(userAgent ? { userAgent } : {}),
                    },
                });
                ctx.body = { ok: true, action: 'attached', documentId: match.documentId };
                return;
            }
        }

        // Last resort: create a standalone push registration row.
        const created = await (strapi.documents(deviceUid) as any).create({
            data: {
                subscriberId: subscriberId ?? '__push_only__',
                name: platform === 'web' ? 'Navigateur web' : platform === 'ios' ? 'iPhone' : 'Android',
                deviceType: platform,
                pushToken: token,
                pushPlatform: platform,
                pushTokenUpdatedAt: now,
                lastActive: now,
                userAgent: userAgent ?? '',
                fingerprint: token.slice(-16),
                current: false,
            },
        });
        ctx.body = { ok: true, action: 'created', documentId: created?.documentId };
    },

    async unregisterToken(ctx) {
        const { token } = ctx.request.body as { token?: string };
        if (!token) return ctx.badRequest('token required.');
        const matches = await (strapi.documents('api::device.device' as any) as any)
            .findMany({ filters: { pushToken: token }, limit: 25 })
            .catch(() => []);
        for (const m of matches ?? []) {
            await (strapi.documents('api::device.device' as any) as any).update({
                documentId: (m as any).documentId,
                data: { pushToken: null, pushPlatform: null },
            });
        }
        ctx.body = { ok: true, removed: (matches ?? []).length };
    },

    /**
     * POST /api/push/test
     * Body: { subscriberId? | email? | token?; title?; body? }
     * Sends a test push using the configured Firebase credentials.
     */
    async test(ctx) {
        const { subscriberId, email, token, title, body } = ctx.request.body as {
            subscriberId?: string;
            email?: string;
            token?: string;
            title?: string;
            body?: string;
        };

        const payload = {
            title: title ?? 'Cameroon Tribune',
            body: body ?? 'Notification de test envoyée avec succès.',
            data: { kind: 'test' },
        };

        let result;
        if (token) {
            result = await sendPush(strapi, { tokens: [token] }, payload);
        } else if (subscriberId) {
            result = await sendPushToSubscriber(strapi, subscriberId, payload);
        } else if (email) {
            result = await sendPushToSubscriberByEmail(strapi, email, payload);
        } else {
            return ctx.badRequest('Provide subscriberId, email or token.');
        }

        ctx.body = result;
    },
};

export default controller;
