import type { Core } from '@strapi/strapi';
import crypto from 'crypto';
import { sendWelcomeEmail } from '../../../utils/mailer';
import { hashPassword, hashResetToken } from '../../../utils/password';
import { resolveOrganizationFromCompanyName } from '../../../utils/organization-link';

interface CsvRow {
    name: string;
    email: string;
    phone?: string;
    company?: string;
    category?: string;
    password?: string;
}

interface ImportSubscriptionPayload {
    offerId: string;
    offer: string;
    durationMonths: number;
    amount: string;
    startDate: string;
    paymentMethod?: string;
}

interface ImportResult {
    total: number;
    created: number;
    subscriptionsCreated?: number;
    duplicates: number;
    errors: { row: number; email: string; reason: string }[];
}

function normalizeCategory(value: string | undefined): string {
    const normalized = String(value ?? '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    if (!normalized) return 'personnel';
    if (normalized === 'vip') return 'VIP';
    if (['societe', 'company', 'enterprise', 'entreprises'].includes(normalized)) return 'entreprise';
    if (['organisation internationale', 'organisationinternationale', 'orgint', 'ong'].includes(normalized)) return 'organisation_internationale';
    return normalized.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'personnel';
}

function parseFrDate(value: string): Date {
    const [day, month, year] = value.split('/').map(Number);
    return new Date(year, month - 1, day);
}

function formatFrDate(date: Date): string {
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function addMonthsFr(startDate: string, months: number): string {
    const date = parseFrDate(startDate);
    date.setMonth(date.getMonth() + months);
    return formatFrDate(date);
}

const controller: Core.Controller = {
    async preview(ctx) {
        const { rows, globalCategory, overrideCategory } = ctx.request.body as {
            rows?: CsvRow[];
            globalCategory?: string;
            overrideCategory?: boolean;
        };

        if (!rows || !Array.isArray(rows)) {
            return ctx.badRequest('Missing required field: rows (array)');
        }

        // Fetch existing emails
        const existingSubscribers = await (strapi
            .documents('api::subscriber.subscriber' as any) as any)
            .findMany({ fields: ['email'], pagination: { limit: -1 } });

        const existingEmails = new Set(
            (existingSubscribers || []).map((s: any) => s.email?.toLowerCase())
        );

        let valid = 0;
        let duplicates = 0;
        const errors: { row: number; email: string; reason: string }[] = [];

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            if (!row.name?.trim() || !row.email?.trim()) {
                errors.push({ row: i + 1, email: row.email || '', reason: 'Nom ou email manquant' });
                continue;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(row.email.trim())) {
                errors.push({ row: i + 1, email: row.email, reason: 'Email invalide' });
                continue;
            }

            if (existingEmails.has(row.email.trim().toLowerCase())) {
                duplicates++;
                continue;
            }

            normalizeCategory(overrideCategory && row.category ? row.category : globalCategory);
            valid++;
        }

        ctx.body = {
            ok: true,
            total: rows.length,
            valid,
            duplicates,
            errors: errors.length,
            errorDetails: errors,
        };
    },

    async execute(ctx) {
        const { rows, globalCategory, overrideCategory, subscription } = ctx.request.body as {
            rows?: CsvRow[];
            globalCategory?: string;
            overrideCategory?: boolean;
            subscription?: ImportSubscriptionPayload;
        };

        if (!rows || !Array.isArray(rows)) {
            return ctx.badRequest('Missing required field: rows (array)');
        }

        // Fetch existing emails
        const existingSubscribers = await (strapi
            .documents('api::subscriber.subscriber' as any) as any)
            .findMany({ fields: ['email'], pagination: { limit: -1 } });

        const existingEmails = new Set(
            (existingSubscribers || []).map((s: any) => s.email?.toLowerCase())
        );

        const result: ImportResult = { total: rows.length, created: 0, subscriptionsCreated: 0, duplicates: 0, errors: [] };
        const now = new Date();
        const dateStr = now.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];

            if (!row.name?.trim() || !row.email?.trim()) {
                result.errors.push({ row: i + 1, email: row.email || '', reason: 'Nom ou email manquant' });
                continue;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(row.email.trim())) {
                result.errors.push({ row: i + 1, email: row.email, reason: 'Email invalide' });
                continue;
            }

            const normalizedEmail = row.email.trim().toLowerCase();
            if (existingEmails.has(normalizedEmail)) {
                result.duplicates++;
                continue;
            }

            try {
                const finalCategory = normalizeCategory(overrideCategory && row.category ? row.category : globalCategory);
                const orgLink = await resolveOrganizationFromCompanyName(
                    strapi,
                    row.company?.trim() || '',
                    finalCategory
                );
                const expiry = subscription ? addMonthsFr(subscription.startDate, subscription.durationMonths) : undefined;
                const setupToken = crypto.randomBytes(32).toString('hex');
                const hashedToken = hashResetToken(setupToken);
                const tokenExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

                const createdSubscriber = await (strapi
                    .documents('api::subscriber.subscriber' as any) as any)
                    .create({
                        data: {
                            name: row.name.trim(),
                            email: normalizedEmail,
                            phone: row.phone?.trim() || '',
                            company: orgLink.company,
                            organization: orgLink.organization,
                            category: finalCategory,
                            accountStatus: 'actif',
                            subscription: subscription?.offer,
                            expiry,
                            registeredAt: dateStr,
                            lastAccess: now.toISOString(),
                            password: row.password?.trim() || '',
                            mustChangePassword: true,
                            resetToken: hashedToken,
                            resetTokenExpiry: tokenExpiry,
                        },
                    });

                if (subscription && expiry) {
                    const subscriberId = String(createdSubscriber?.documentId ?? createdSubscriber?.id ?? '');
                    const createdSubscription = await (strapi
                        .documents('api::subscription.subscription' as any) as any)
                        .create({
                            data: {
                                subscriberId,
                                subscriberName: row.name.trim(),
                                offerId: subscription.offerId,
                                offer: subscription.offer,
                                startDate: subscription.startDate,
                                endDate: expiry,
                                subscriptionStatus: 'actif',
                                amount: subscription.amount,
                                paymentMethod: subscription.paymentMethod || 'Manuel',
                                source: 'admin',
                                activationReason: 'Import fichier administrateur',
                                activatedAt: now.toISOString(),
                            },
                        });

                    await (strapi
                        .documents('api::invoice.invoice' as any) as any)
                        .create({
                            data: {
                                reference: `FAC-IMP-${Date.now()}-${i + 1}`,
                                subscriberId,
                                subscriptionId: String(createdSubscription?.documentId ?? createdSubscription?.id ?? ''),
                                date: dateStr,
                                period: subscription.offer,
                                amount: subscription.amount,
                                paymentStatus: 'Payée',
                                paidAt: now.toISOString(),
                            },
                        });
                    result.subscriptionsCreated = (result.subscriptionsCreated ?? 0) + 1;
                }

                // Send Welcome Email
                const baseUrl = process.env.FRONTEND_URL || 'https://srv1603650.hstgr.cloud';
                const readingUrl = `${baseUrl}/espace-abonne/kiosque`;
                const finalLoginUrl = `${baseUrl}/first-login?email=${encodeURIComponent(normalizedEmail)}&token=${setupToken}`;

                await sendWelcomeEmail({
                    to: normalizedEmail,
                    subscriberName: row.name.trim(),
                    loginUrl: finalLoginUrl,
                    readingUrl,
                }).catch(err => {
                    strapi.log.error(`[import/execute] Welcome email failed for ${normalizedEmail}:`, err);
                });

                existingEmails.add(normalizedEmail);
                result.created++;
            } catch (error: any) {
                result.errors.push({
                    row: i + 1,
                    email: normalizedEmail,
                    reason: error?.message || 'Erreur création',
                });
            }
        }

        ctx.body = { ok: true, ...result };
    },
};

export default controller;
