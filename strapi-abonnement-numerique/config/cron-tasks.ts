import type { Core } from '@strapi/strapi';
import { sendTransactionalEmail } from '../src/utils/mailer';

/* ────────────────────────────────────────────────────────────────────── */
/* Helpers                                                                */
/* ────────────────────────────────────────────────────────────────────── */

function parseFlexibleDate(value: unknown): Date | null {
    if (!value) return null;
    const raw = String(value).trim();
    if (!raw) return null;

    const parts = raw.split(' ')[0].split('/');
    if (parts.length === 3 && parts[0].length === 2) {
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10);
        const year = parseInt(parts[2], 10);
        if (
            day >= 1 && day <= 31 &&
            month >= 1 && month <= 12 &&
            year >= 2000 && year <= 2100
        ) {
            const d = new Date(year, month - 1, day);
            if (!isNaN(d.getTime())) return d;
        }
    }

    const iso = new Date(raw);
    if (!isNaN(iso.getTime())) return iso;
    return null;
}

async function getPlatformSettings(strapi: Core.Strapi): Promise<any> {
    try {
        const ps = await (strapi.documents('api::platform-setting.platform-setting' as any) as any)
            .findFirst({});
        return ps || {};
    } catch {
        return {};
    }
}

async function hasRecentNotification(
    strapi: Core.Strapi,
    subscriberId: string,
    titleHint: string,
    sinceHours = 20
): Promise<boolean> {
    try {
        const since = new Date(Date.now() - sinceHours * 3600 * 1000);
        const notifs = await (strapi.documents('api::notification.notification' as any) as any).findMany({
            filters: { subscriberId, title: { $contains: titleHint } },
            sort: ['createdAt:desc'],
            pagination: { limit: 5 },
        });
        if (!Array.isArray(notifs) || notifs.length === 0) return false;
        return notifs.some((n: any) => {
            const d = new Date(n.createdAt || n.date || 0);
            return !isNaN(d.getTime()) && d >= since;
        });
    } catch {
        return false;
    }
}

async function sendReminder(params: {
    strapi: Core.Strapi;
    subscriberId: string;
    subscriberEmail?: string;
    subscriberName?: string;
    title: string;
    message: string;
    notificationType: 'info' | 'warning' | 'success';
    heading: string;
    canSendEmail: boolean;
}) {
    const { strapi, subscriberId, subscriberEmail, subscriberName, title, message, notificationType, heading, canSendEmail } = params;

    try {
        await (strapi.documents('api::notification.notification' as any) as any).create({
            data: {
                subscriberId,
                title,
                message,
                notificationType,
                date: new Date().toISOString(),
                read: false,
            },
        });
    } catch (notifError) {
        strapi.log.warn('[cron] notification create failed', notifError);
    }

    if (canSendEmail && subscriberEmail) {
        try {
            await sendTransactionalEmail({
                to: subscriberEmail,
                toName: subscriberName,
                subject: title,
                heading,
                body: message,
            });
        } catch (emailError) {
            strapi.log.warn(
                `[cron] email failed to ${subscriberEmail}: ${emailError instanceof Error ? emailError.message : String(emailError)}`
            );
        }
    }
}

async function findSubscriber(strapi: Core.Strapi, subscriberId: string): Promise<any | null> {
    try {
        const list = await (strapi.documents('api::subscriber.subscriber' as any) as any).findMany({
            filters: { documentId: subscriberId },
            pagination: { limit: 1 },
        });
        return list?.[0] ?? null;
    } catch {
        return null;
    }
}

/* ────────────────────────────────────────────────────────────────────── */
/* Cron tasks                                                              */
/* ────────────────────────────────────────────────────────────────────── */

export default {
    /**
     * Hourly — expire pending password reset tokens/codes.
     */
    '0 * * * *': async ({ strapi }: { strapi: Core.Strapi }) => {
        try {
            const count = await (strapi.service('api::password-reset.password-reset' as any) as any)
                .expirePending();
            if (count > 0) {
                strapi.log.info(`[cron/password-reset] ${count} reset(s) expiré(s)`);
            }
            const renewalCount = await (strapi.service('api::renewal-intent.renewal-intent' as any) as any)
                .expirePendingIntents();
            if (renewalCount > 0) {
                strapi.log.info(`[cron/renewal] ${renewalCount} intention(s) de renouvellement expirée(s)`);
            }
        } catch (error) {
            strapi.log.error(
                '[cron/hourly-maintenance] failed',
                error instanceof Error ? error.message : String(error)
            );
        }
    },

    /**
     * Daily 08:00 — subscription expiry pipeline.
     * Honors platform-setting flags notifReminder30 / notifReminder7
     * and prevents duplicate sends in the last 20 hours.
     */
    '0 8 * * *': async ({ strapi }: { strapi: Core.Strapi }) => {
        strapi.log.info('[cron] subscription-expiry-check : start');

        try {
            const settings = await getPlatformSettings(strapi);
            const send30 = settings.notifReminder30 !== false;
            const send7 = settings.notifReminder7 !== false;

            const subscriptions = await (strapi
                .documents('api::subscription.subscription' as any) as any)
                .findMany({
                    filters: { subscriptionStatus: { $in: ['actif', 'expiré'] } },
                    pagination: { limit: -1 },
                });

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const reminderCounters: Record<string, number> = {};
            let expired = 0;

            for (const sub of subscriptions || []) {
                const endDate = parseFlexibleDate(sub.endDate);
                if (!endDate) continue;

                const daysLeft = Math.ceil((endDate.getTime() - today.getTime()) / 86400000);

                if (daysLeft < 0 && sub.subscriptionStatus !== 'expiré') {
                    try {
                        await (strapi.documents('api::subscription.subscription' as any) as any).update({
                            documentId: sub.documentId,
                            data: { subscriptionStatus: 'expiré' },
                        });

                        const subscriberId = sub.subscriberId || sub.subscriber?.documentId;
                        if (subscriberId) {
                            const subscriber = await findSubscriber(strapi, subscriberId);
                            if (subscriber?.documentId) {
                                await (strapi.documents('api::subscriber.subscriber' as any) as any).update({
                                    documentId: subscriber.documentId,
                                    data: { accountStatus: 'expiré' },
                                });
                            }
                        }
                        expired++;
                    } catch (err) {
                        strapi.log.error('[cron] mark expired failed', err);
                    }
                }

                const subscriberId = sub.subscriberId || sub.subscriber?.documentId;
                if (!subscriberId) continue;

                const reminder =
                    send30 && daysLeft >= 29 && daysLeft <= 31
                        ? {
                            key: 'J-30',
                            title: 'Renouvellement à prévoir',
                            hint: 'J-30',
                            message: 'Votre abonnement expire dans 30 jours. Pensez à le renouveler.',
                            type: 'info' as const,
                        }
                        : send7 && [15, 7, 3, 1, 0].includes(daysLeft)
                            ? {
                                key: `J-${daysLeft}`,
                                title: daysLeft === 0 ? 'Abonnement expire aujourd’hui' : 'Abonnement bientôt expiré',
                                hint: `J-${daysLeft}`,
                                message:
                                    daysLeft === 0
                                        ? 'Votre abonnement expire aujourd’hui. Renouvelez-le maintenant pour éviter l’interruption.'
                                        : `Votre abonnement expire dans ${daysLeft} jour(s). Renouvelez-le pour continuer à accéder au kiosque.`,
                                type: 'warning' as const,
                            }
                            : send7 && [-1, -3, -7].includes(daysLeft)
                                ? {
                                    key: `J+${Math.abs(daysLeft)}`,
                                    title: 'Réactivation abonnement',
                                    hint: `J+${Math.abs(daysLeft)}`,
                                    message: `Votre abonnement a expiré depuis ${Math.abs(daysLeft)} jour(s). Vous pouvez le réactiver depuis votre espace abonné.`,
                                    type: 'warning' as const,
                                }
                                : null;

                if (!reminder) continue;
                if (await hasRecentNotification(strapi, subscriberId, reminder.hint)) continue;

                const subscriber = await findSubscriber(strapi, subscriberId);
                await sendReminder({
                    strapi,
                    subscriberId,
                    subscriberEmail: subscriber?.email,
                    subscriberName: subscriber?.name,
                    title: `${reminder.title} ${reminder.key}`,
                    message: reminder.message,
                    notificationType: reminder.type,
                    heading: "Renouvellement d'abonnement",
                    canSendEmail: true,
                });
                reminderCounters[reminder.key] = (reminderCounters[reminder.key] ?? 0) + 1;
            }

            strapi.log.info(
                `[cron] expiry-check ok : ${expired} expirés, relances ${JSON.stringify(reminderCounters)}`
            );
        } catch (error) {
            strapi.log.error(
                '[cron] expiry-check failed',
                error instanceof Error ? error.message : String(error)
            );
        }
    },

    /**
     * Every 15 min — broadcast new editions when notifNewEdition is on.
     * Uses an `notifiedAt` field on edition (best-effort).
     */
    '*/15 * * * *': async ({ strapi }: { strapi: Core.Strapi }) => {
        try {
            const settings = await getPlatformSettings(strapi);
            if (settings.notifNewEdition === false) return;

            const editions = await (strapi.documents('api::edition.edition' as any) as any).findMany({
                filters: { editionStatus: 'publié', notifiedAt: { $null: true } },
                pagination: { limit: 5 },
                sort: ['publishDate:desc'],
            }).catch(() => []);

            if (!Array.isArray(editions) || editions.length === 0) return;

            const subscribers = await (strapi.documents('api::subscriber.subscriber' as any) as any).findMany({
                filters: { accountStatus: 'actif' },
                pagination: { limit: -1 },
            });

            for (const edition of editions) {
                const title = `Nouvelle édition : ${edition.title || edition.editionType || 'disponible'}`;
                const message = `Une nouvelle édition est disponible sur votre espace abonné. Connectez-vous pour la découvrir.`;

                let count = 0;
                for (const subscriber of subscribers || []) {
                    if (!subscriber?.documentId) continue;
                    try {
                        await (strapi.documents('api::notification.notification' as any) as any).create({
                            data: {
                                subscriberId: subscriber.documentId,
                                title,
                                message,
                                notificationType: 'info',
                                date: new Date().toISOString(),
                                read: false,
                            },
                        });
                        if (subscriber.email) {
                            sendTransactionalEmail({
                                to: subscriber.email,
                                toName: subscriber.name,
                                subject: title,
                                heading: 'Nouvelle édition disponible',
                                body: message,
                            }).catch((err) =>
                                strapi.log.warn(
                                    `[cron/new-edition] email failed ${subscriber.email}: ${err?.message ?? err}`
                                )
                            );
                        }
                        count++;
                    } catch {
                        // skip
                    }
                }

                try {
                    await (strapi.documents('api::edition.edition' as any) as any).update({
                        documentId: edition.documentId,
                        data: { notifiedAt: new Date().toISOString() },
                    });
                } catch {
                    // field may not exist on schema – ignore
                }

                strapi.log.info(`[cron/new-edition] ${edition.documentId} → ${count} abonnés`);
            }
        } catch (error) {
            strapi.log.error(
                '[cron/new-edition] failed',
                error instanceof Error ? error.message : String(error)
            );
        }
    },
};
