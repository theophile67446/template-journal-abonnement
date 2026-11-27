import type { Core } from '@strapi/strapi';
import crypto from 'crypto';
import { sendTransactionalEmail, sendWelcomeEmail, dispatchEmailRaw } from '../../../utils/mailer';
import { normalizeSubscriberEmailTemplates } from '../../../utils/subscriber-email-templates';
import { hashResetToken, timingSafeEqual, verifyPassword } from '../../../utils/password';
import { isPushEnabled, sendPushToSubscriberByEmail } from '../../../utils/push';

/**
 * Fire-and-forget push companion for an email. Never throws.
 */
async function pushAlongsideEmail(email: string, title: string, body: string, clickAction?: string) {
    try {
        if (!(await isPushEnabled(strapi))) return;
        const result = await sendPushToSubscriberByEmail(strapi, email, {
            title,
            body,
            clickAction,
        });
        if (!result.ok && result.error && result.error !== 'no-tokens' && result.error !== 'subscriber-not-found') {
            strapi.log.warn(`[push] companion send failed for ${email}: ${result.error}`);
        }
    } catch (err: any) {
        strapi.log.warn(`[push] companion send error for ${email}: ${err?.message ?? err}`);
    }
}

function renderTemplate(template: string, context: Record<string, string>) {
    return template.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (_match, key) => {
        return context[key] ?? '';
    });
}

const controller: Core.Controller = {
    async sendWelcome(ctx) {
        const { to, subscriberName, loginUrl, subscription, defaultPassword } = ctx.request.body as {
            to?: string;
            subscriberName?: string;
            loginUrl?: string;
            subscription?: {
                offerName?: string;
                duration?: string;
                price?: number;
                startDate?: string;
                endDate?: string;
            };
            defaultPassword?: string;
        };

        if (!to || !subscriberName) {
            return ctx.badRequest('Missing required fields: to, subscriberName');
        }

        const baseUrl = process.env.FRONTEND_URL || 'https://srv1603650.hstgr.cloud';
        const readingUrl = `${baseUrl}/espace-abonne/kiosque`;

        // Generate a setup token for first-time password creation
        const normalizedEmail = to.trim().toLowerCase();
        const subscribers = await (strapi
            .documents('api::subscriber.subscriber' as any) as any)
            .findMany({ filters: { email: normalizedEmail } });

        const subscriber = subscribers?.[0];
        let setupToken = '';
        if (subscriber) {
            setupToken = crypto.randomBytes(32).toString('hex');
            const hashedToken = hashResetToken(setupToken);
            const tokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days
            await (strapi
                .documents('api::subscriber.subscriber' as any) as any)
                .update({
                    documentId: subscriber.documentId,
                    data: { resetToken: hashedToken, resetTokenExpiry: tokenExpiry },
                });
        }

        const finalLoginUrl = loginUrl || `${baseUrl}/first-login?email=${encodeURIComponent(to)}${setupToken ? `&token=${setupToken}` : ''}`;

        try {
            await sendWelcomeEmail({
                to,
                subscriberName,
                loginUrl: finalLoginUrl,
                readingUrl,
                defaultPassword,
                subscription: subscription?.offerName
                    ? {
                        offerName: subscription.offerName,
                        duration: subscription.duration || '',
                        price: subscription.price || 0,
                        startDate: subscription.startDate || '',
                        endDate: subscription.endDate || '',
                    }
                    : undefined,
            });

            await pushAlongsideEmail(
                to,
                'Bienvenue sur Cameroon Tribune',
                `Bonjour ${subscriberName}, votre abonnement est actif. Bonne lecture !`,
                '/espace-abonne/kiosque'
            );

            ctx.body = { ok: true, message: `Welcome email sent to ${to}` };
        } catch (error: any) {
            strapi.log.error(`[email/welcome] Failed to send to ${to}:`, error);
            const isConfigError =
                error?.message?.toLowerCase().includes('manquants') ||
                error?.message?.toLowerCase().includes('missing') ||
                error?.message?.toLowerCase().includes('configuration');
            ctx.status = isConfigError ? 422 : 500;
            ctx.body = {
                ok: false,
                error: error?.message || 'Failed to send email.',
            };
        }
    },

    async sendSubscriberNotification(ctx) {
        const {
            to,
            subscriberName,
            templateKey,
            subject,
            body,
            context,
        } = ctx.request.body as {
            to?: string;
            subscriberName?: string;
            templateKey?: string;
            subject?: string;
            body?: string;
            context?: Record<string, string | undefined>;
        };

        if (!to || !subscriberName) {
            return ctx.badRequest('Missing required fields: to, subscriberName');
        }

        const platformSettings = await (strapi
            .documents('api::platform-setting.platform-setting' as any) as any)
            .findFirst({})
            .catch(() => null as any);

        const templates = normalizeSubscriberEmailTemplates(
            platformSettings?.subscriberEmailTemplates
        );
        const selectedTemplate = templateKey
            ? templates.find((template) => template.key === templateKey)
            : null;

        if (templateKey && !selectedTemplate) {
            return ctx.badRequest('Unknown email template key.');
        }

        if (!selectedTemplate && (!subject || !body)) {
            return ctx.badRequest('Custom subject and body are required when no templateKey is provided.');
        }

        const baseUrl = process.env.FRONTEND_URL || 'https://srv1603650.hstgr.cloud';
        const templateContext: Record<string, string> = {
            subscriberName,
            subscriberEmail: to,
            subscriberPhone: context?.subscriberPhone ?? '',
            subscriberCategory: context?.subscriberCategory ?? '',
            subscriberStatus: context?.subscriberStatus ?? '',
            subscriptionLabel: context?.subscriptionLabel ?? '',
            expiryDate: context?.expiryDate ?? '',
            platformName: platformSettings?.platformName ?? 'Cameroon Tribune',
            contactEmail: platformSettings?.contactEmail ?? process.env.SMTP_EMAIL ?? '',
            supportPhone: platformSettings?.phone ?? '',
            address: platformSettings?.address ?? '',
            currentDate: new Date().toLocaleDateString('fr-FR'),
            firstLoginUrl: `${baseUrl}/first-login?email=${encodeURIComponent(to)}`,
        };

        const resolvedSubject = renderTemplate(
            subject ?? selectedTemplate?.subject ?? '',
            templateContext
        );
        const resolvedBody = renderTemplate(
            body ?? selectedTemplate?.body ?? '',
            templateContext
        );

        try {
            await sendTransactionalEmail({
                to,
                toName: subscriberName,
                subject: resolvedSubject,
                heading: selectedTemplate?.label ?? 'Message Cameroon Tribune',
                body: resolvedBody,
            });

            await pushAlongsideEmail(
                to,
                resolvedSubject || 'Cameroon Tribune',
                (resolvedBody || '').replace(/<[^>]+>/g, '').trim().slice(0, 240),
                '/espace-abonne/notifications'
            );

            ctx.body = {
                ok: true,
                message: `Notification email sent to ${to}`,
                subject: resolvedSubject,
                body: resolvedBody,
            };
        } catch (error: any) {
            strapi.log.error(`[email/subscriber-notification] Failed to send to ${to}:`, error);
            ctx.status = 500;
            ctx.body = {
                ok: false,
                error: error?.message || 'Failed to send email.',
            };
        }
    },

    async sendPasswordReset(ctx) {
        ctx.body = {
            ok: true,
            message: 'La réinitialisation du mot de passe est déclenchée uniquement par un administrateur.',
        };
    },

    async resetPassword(ctx) {
        const { email, token, newPassword, defaultPassword } = ctx.request.body as {
            email?: string;
            token?: string;
            newPassword?: string;
            defaultPassword?: string;
        };

        if (!email || !token || !newPassword) {
            return ctx.badRequest('Missing required fields: email, token, newPassword');
        }

        if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
            return ctx.badRequest('Le mot de passe doit contenir au moins 8 caractères, 1 majuscule et 1 chiffre.');
        }

        const normalizedEmail = email.trim().toLowerCase();

        const subscribers = await (strapi
            .documents('api::subscriber.subscriber' as any) as any)
            .findMany({ filters: { email: normalizedEmail } });

        const subscriber = subscribers?.[0];
        if (!subscriber) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'Lien de réinitialisation invalide ou expiré.' };
            return;
        }

        // Validate token (hash the incoming token and compare with timing-safe check)
        const hashedIncomingToken = hashResetToken(token);
        if (!subscriber.resetToken || !timingSafeEqual(subscriber.resetToken, hashedIncomingToken)) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'Lien de réinitialisation invalide ou expiré.' };
            return;
        }

        // Check expiry
        if (!subscriber.resetTokenExpiry || new Date(subscriber.resetTokenExpiry) < new Date()) {
            // Clear expired token
            await (strapi
                .documents('api::subscriber.subscriber' as any) as any)
                .update({
                    documentId: subscriber.documentId,
                    data: { resetToken: null, resetTokenExpiry: null },
                });
            ctx.status = 400;
            ctx.body = { ok: false, error: 'Ce lien de réinitialisation a expiré. Veuillez en demander un nouveau.' };
            return;
        }

        if (subscriber.mustChangePassword && subscriber.defaultPasswordHash) {
            if (!defaultPassword) {
                ctx.status = 400;
                ctx.body = { ok: false, error: 'Le mot de passe par défaut est requis.' };
                return;
            }

            const defaultPasswordValid = await verifyPassword(defaultPassword, subscriber.defaultPasswordHash);
            if (!defaultPasswordValid) {
                ctx.status = 401;
                ctx.body = { ok: false, error: 'Mot de passe par défaut incorrect.' };
                return;
            }
        }

        const passwordHistory = [
            subscriber.password,
            ...(Array.isArray(subscriber.passwordHistoryHashes) ? subscriber.passwordHistoryHashes : []),
        ].filter(Boolean).slice(0, 3);
        for (const previousHash of passwordHistory) {
            if (typeof previousHash === 'string' && await verifyPassword(newPassword, previousHash)) {
                ctx.status = 400;
                ctx.body = { ok: false, error: 'Vous ne pouvez pas réutiliser l’un de vos 3 derniers mots de passe.' };
                return;
            }
        }

        // Update password and clear token
        await (strapi
            .documents('api::subscriber.subscriber' as any) as any)
            .update({
                documentId: subscriber.documentId,
                data: {
                    password: newPassword,
                    passwordHistoryHashes: passwordHistory,
                    defaultPasswordHash: null,
                    resetToken: null,
                    resetTokenExpiry: null,
                    mustChangePassword: false,
                },
            });

        ctx.body = { ok: true, message: 'Mot de passe mis à jour avec succès.' };
    },

    async sendRaw(ctx) {
        const { to, toName, subject, html } = ctx.request.body as {
            to?: string;
            toName?: string;
            subject?: string;
            html?: string;
        };
        if (!to || !subject || !html) {
            return ctx.badRequest('Missing required fields: to, subject, html');
        }
        try {
            await dispatchEmailRaw({ to, toName, subject, html });
            ctx.body = { ok: true, message: `Email sent to ${to}` };
        } catch (error: any) {
            strapi.log.error(`[email/raw] Failed to send to ${to}:`, error);
            ctx.status = 500;
            ctx.body = { ok: false, error: error?.message ?? 'Failed to send email' };
        }
    },

    async testEmail(ctx) {
        const { to, provider } = ctx.request.body as { to?: string; provider?: 'gmail' | 'mailersend' | 'resend' };
        if (!to) {
            return ctx.badRequest('Missing recipient email (to).');
        }

        try {
            const start = Date.now();
            await sendTransactionalEmail({
                to,
                toName: 'Administrateur Test',
                subject: `Test de configuration ${provider || 'Email'} — Cameroon Tribune`,
                heading: 'Test de Configuration',
                body: `Ceci est un email de test envoyé pour vérifier votre configuration de messagerie via ${provider || 'le fournisseur par défaut'}.\n\nSi vous recevez ce message, cela signifie que votre fournisseur d'email est correctement configuré et opérationnel.\n\nDate du test : ${new Date().toLocaleString('fr-FR')}`,
                provider,
            });
            const latencyMs = Date.now() - start;

            ctx.body = {
                ok: true,
                message: `Email de test envoyé avec succès à ${to}`,
                latencyMs
            };
        } catch (error: any) {
            strapi.log.error(`[email/test] Failed to send to ${to}:`, error);
            ctx.status = 500;
            ctx.body = {
                ok: false,
                error: error?.message || 'Erreur lors de l\'envoi de l\'email de test.',
            };
        }
    },
};

export default controller;
