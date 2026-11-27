import type { Core } from '@strapi/strapi';

/**
 * Global middleware to check if the account making the request is still active/valid.
 * Expects X-Account-Id and X-Account-Type headers.
 */
export default (config: any, { strapi }: { strapi: Core.Strapi }) => {
    return async (ctx: any, next: () => Promise<void>) => {
        const accountId = ctx.request.headers['x-account-id'];
        const accountType = ctx.request.headers['x-account-type'];
        const requestPath = ctx.request.path;
        const requestMethod = ctx.request.method;

        // Admin-only resources
        const adminResources = [
            '/api/admin-accounts',
            '/api/edition-types',
            '/api/subscription-offers',
            '/api/notification-batches',
            '/api/campaigns',
            '/api/platform-setting',
            '/api/password-resets',
        ];

        const isSubscriberResource = requestPath.startsWith('/api/devices') ||
            requestPath.startsWith('/api/support-tickets') ||
            requestPath.startsWith('/api/notifications') ||
            requestPath.startsWith('/api/subscriber-favorites') ||
            requestPath.startsWith('/api/subscriber-reading-histories');

        // /api/subscribers : list/create/delete are admin-only.
        // GET/PUT on /api/subscribers/:id is allowed for the owner subscriber (self-service).
        const subscribersSelfMatch = requestPath.match(/^\/api\/subscribers\/([^\/?]+)/);
        const isSubscribersCollection = requestPath === '/api/subscribers' || requestPath.startsWith('/api/subscribers?');
        const isSubscribersAdminOp =
            isSubscribersCollection ||
            (subscribersSelfMatch != null && requestMethod === 'DELETE') ||
            /^\/api\/subscribers\/[^\/?]+\/reset-default-password$/.test(requestPath);
        const isSubscribersMeEntitlements =
            requestPath === '/api/subscribers/me/entitlements' &&
            requestMethod === 'GET' &&
            accountType === 'subscriber' &&
            !!accountId;

        const isSubscribersSelfOp =
            (isSubscribersMeEntitlements ||
                (subscribersSelfMatch != null &&
                    (requestMethod === 'GET' || requestMethod === 'PUT') &&
                    subscribersSelfMatch[1] === accountId)) &&
            accountType === 'subscriber' &&
            !!accountId;

        // Resources subscribers may write to for the self-service purchase flow.
        // (Reads & broad operations still go through their own controller / Strapi defaults.)
        const isSelfServiceWrite =
            (requestPath.startsWith('/api/subscriptions') ||
                requestPath.startsWith('/api/invoices') ||
                requestPath.startsWith('/api/renewal-intents') ||
                requestPath.startsWith('/api/payment-transactions') ||
                requestPath.startsWith('/api/activity-logs')) &&
            (requestMethod === 'POST' || requestMethod === 'GET') &&
            !!accountId;
        const isRenewalSelfService =
            (requestPath.startsWith('/api/renewal-intents') ||
                requestPath.startsWith('/api/payment-transactions')) &&
            (requestMethod === 'GET' || requestMethod === 'POST') &&
            accountType === 'subscriber' &&
            !!accountId;

        const isAdminResource =
            adminResources.some((res) => requestPath.startsWith(res)) ||
            isSubscribersAdminOp ||
            ((requestPath.startsWith('/api/subscriptions') ||
                requestPath.startsWith('/api/invoices') ||
                requestPath.startsWith('/api/renewal-intents') ||
                requestPath.startsWith('/api/payment-transactions') ||
                requestPath.startsWith('/api/activity-logs')) &&
                !isSelfServiceWrite);
        const isPasswordResetPublicAction =
            requestPath === '/api/password-resets/complete-email' ||
            requestPath === '/api/password-resets/change-forced-password';

        // Active subscription offers are public marketing data (landing / pricing pages).
        const isPublicSubscriptionOffersRead =
            requestMethod === 'GET' && requestPath.startsWith('/api/subscription-offers');

        // Edition GET is public, but POST/PUT/DELETE is admin
        const isEditionAdminAction = requestPath.startsWith('/api/editions') && requestMethod !== 'GET';

        // Allow subscribers to increment view counts via the dedicated endpoint
        const isEditionViewIncrement =
            requestMethod === 'POST' &&
            /^\/api\/editions\/[^\/]+\/view$/.test(requestPath);

        const isStrapiApiTokenAuthorized = () => {
            const token = process.env.STRAPI_API_TOKEN;
            if (!token) return false;
            const header = ctx.request.headers.authorization;
            if (typeof header !== 'string') return false;
            const match = /^Bearer\s+(.+)$/i.exec(header.trim());
            return Boolean(match && match[1] === token);
        };

        const isEditionLinearizeAction =
            requestMethod === 'POST' &&
            (requestPath === '/api/editions/linearize-pdfs' ||
                /^\/api\/editions\/[^\/]+\/linearize-pdf$/.test(requestPath));

        if (
            (isAdminResource || isEditionAdminAction) &&
            (!accountId || accountType !== 'admin') &&
            !isSubscribersSelfOp &&
            !isEditionViewIncrement &&
            !isPasswordResetPublicAction &&
            !isPublicSubscriptionOffersRead &&
            !(isEditionLinearizeAction && isStrapiApiTokenAuthorized())
        ) {
            // Allow login/auth paths
            if (!requestPath.includes('/api/auth/')) {
                ctx.status = 401;
                ctx.body = { ok: false, error: 'session_expired', message: 'Session administrative requise.' };
                return;
            }
        }

        if (!accountId || !accountType) {
            return next();
        }

        const isBlacklisted = async (identifier: string) => {
            const blacklisted = await (strapi.documents('api::blacklist.blacklist' as any) as any).findMany({
                filters: { identifier, isActive: true }
            });
            return blacklisted?.length > 0;
        };

        try {
            if (accountType === 'admin') {
                const admin = await (strapi.documents('api::admin-account.admin-account' as any) as any).findOne({
                    documentId: accountId
                });

                if (!admin || admin.isActive === false) {
                    ctx.status = 403;
                    ctx.body = { ok: false, error: 'account_disabled', message: 'Votre compte est inactif.' };
                    return;
                }

                if (await isBlacklisted(admin.email)) {
                    ctx.status = 403;
                    ctx.body = { ok: false, error: 'account_blacklisted', message: 'Votre compte est banni.' };
                    return;
                }
            } else if (accountType === 'subscriber') {
                const subscriber = await (strapi.documents('api::subscriber.subscriber' as any) as any).findOne({
                    documentId: accountId
                });

                if (!subscriber || subscriber.deletedAt || subscriber.isActive === false) {
                    ctx.status = 403;
                    ctx.body = { ok: false, error: 'account_disabled', message: 'Votre compte est inactif.' };
                    return;
                }

                if (subscriber.accountStatus === 'suspendu') {
                    ctx.status = 403;
                    ctx.body = { ok: false, error: 'account_suspended', message: 'Votre compte est suspendu.' };
                    return;
                }

                if (
                    subscriber.accountStatus === 'expiré' &&
                    !isRenewalSelfService &&
                    !isSubscribersMeEntitlements
                ) {
                    ctx.status = 403;
                    ctx.body = { ok: false, error: 'account_expired', message: 'Votre abonnement est expiré.' };
                    return;
                }

                if (await isBlacklisted(subscriber.email)) {
                    ctx.status = 403;
                    ctx.body = { ok: false, error: 'account_blacklisted', message: 'Votre compte est banni.' };
                    return;
                }
            }
        } catch (error) {
            strapi.log.error(`[auth-check] Error checking account ${accountId}:`, error);
        }

        return next();
    };
};
