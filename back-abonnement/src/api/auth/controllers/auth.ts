import type { Core } from '@strapi/strapi';
import crypto from 'crypto';
import { generateSecret, generateURI, verifySync } from 'otplib';
import QRCode from 'qrcode';
import { verifyPassword, hashPassword, isHashed, hashResetToken, timingSafeEqual } from '../../../utils/password';
import { sendTransactionalEmail, sendSelfSignupWelcomeEmail } from '../../../utils/mailer';
import { resolveOrganizationSignupFields } from '../../../utils/organization-link';

const SIGNUP_OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const SIGNUP_OTP_MAX_ATTEMPTS = 5;
const SIGNUP_OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 1 minute
const SUBSCRIBER_MAX_FAILED_LOGINS = 5;
const SUBSCRIBER_LOCK_MS = 60 * 60 * 1000; // 1 hour

function generateNumericOtp(length = 6): string {
    let out = '';
    while (out.length < length) {
        const buf = crypto.randomBytes(1);
        const digit = buf[0] % 10;
        out += digit.toString();
    }
    return out;
}

function isLockedUntil(value: unknown): boolean {
    if (!value) return false;
    const until = new Date(String(value));
    return !Number.isNaN(until.getTime()) && until > new Date();
}

function normalizeTempCode(value: string) {
    return value.replace(/[^a-z0-9]/gi, '').toUpperCase();
}

function passwordCandidates(password: string) {
    const trimmed = password.trim();
    const normalized = normalizeTempCode(trimmed);
    const candidates = [trimmed];
    if (normalized && normalized !== trimmed) {
        candidates.push(normalized);
    }
    return candidates;
}

async function verifySubscriberPassword(password: string, storedPassword: string) {
    for (const candidate of passwordCandidates(password)) {
        if (await verifyPassword(candidate, storedPassword)) {
            return { valid: true, matchedPassword: candidate };
        }
    }
    return { valid: false, matchedPassword: null as string | null };
}

async function registerSubscriberLoginFailure(subscriber: any) {
    const attempts = Number(subscriber.failedLoginAttempts || 0) + 1;
    const lockedUntil =
        attempts >= SUBSCRIBER_MAX_FAILED_LOGINS
            ? new Date(Date.now() + SUBSCRIBER_LOCK_MS).toISOString()
            : null;

    await (strapi
        .documents('api::subscriber.subscriber' as any) as any)
        .update({
            documentId: subscriber.documentId,
            data: {
                failedLoginAttempts: attempts,
                lockedUntil,
            },
        });

    return { attempts, lockedUntil };
}

async function clearSubscriberLoginFailures(subscriber: any) {
    if (!subscriber.failedLoginAttempts && !subscriber.lockedUntil) return;
    await (strapi
        .documents('api::subscriber.subscriber' as any) as any)
        .update({
            documentId: subscriber.documentId,
            data: {
                failedLoginAttempts: 0,
                lockedUntil: null,
            },
        });
}

async function isSubscriberRegistrationEnabled(): Promise<boolean> {
    try {
        const settings: any = await (strapi
            .documents('api::platform-setting.platform-setting' as any) as any)
            .findFirst();
        return settings?.subscriberRegistrationEnabled === true;
    } catch {
        return false;
    }
}

const controller: Core.Controller = {
    async login(ctx) {
        const { email, password, accountType } = ctx.request.body as {
            email?: string;
            password?: string;
            accountType?: 'subscriber' | 'admin';
        };

        if (!email || !password) {
            return ctx.badRequest('Email et mot de passe requis.');
        }

        const normalizedEmail = email.trim().toLowerCase();

        // 0. Vérifier la blacklist
        const isBlacklisted = async (identifier: string) => {
            const blacklisted = await (strapi.documents('api::blacklist.blacklist' as any) as any).findMany({
                filters: { identifier, isActive: true }
            });
            return blacklisted?.length > 0;
        };

        if (await isBlacklisted(normalizedEmail)) {
            ctx.status = 403;
            ctx.body = { ok: false, error: 'Cette adresse e-mail a été bannie de la plateforme.', errorField: 'email' };
            return;
        }

        // 1. Chercher dans les deux collections...
        const admins = await (strapi
            .documents('api::admin-account.admin-account' as any) as any)
            .findMany({ filters: { email: normalizedEmail } });
        const adminFound = admins?.[0];

        const subscribers = await (strapi
            .documents('api::subscriber.subscriber' as any) as any)
            .findMany({ filters: { email: normalizedEmail } });
        const subscriberFound = subscribers?.[0];

        // 2. Déterminer quel compte utiliser
        let activeUser = null;
        let activeType: 'admin' | 'subscriber' = 'subscriber';

        if (accountType === 'admin') {
            if (adminFound) {
                activeUser = adminFound;
                activeType = 'admin';
            } else if (subscriberFound) {
                activeUser = subscriberFound;
                activeType = 'subscriber';
            }
        } else {
            // Par défaut ou explicitement 'subscriber'
            if (subscriberFound) {
                activeUser = subscriberFound;
                activeType = 'subscriber';
            } else if (adminFound) {
                activeUser = adminFound;
                activeType = 'admin';
            }
        }

        if (!activeUser) {
            ctx.status = 401;
            ctx.body = { ok: false, error: 'Aucun compte associé à cette adresse e-mail.', errorField: 'email' };
            return;
        }

        // Vérifier si le compte est mis en corbeille (soft delete)
        if (activeUser.deletedAt) {
            ctx.status = 403;
            ctx.body = { ok: false, error: 'Votre compte est inactif.', errorField: 'general' };
            return;
        }

        // 3. Traiter la connexion selon le type réel détecté
        if (activeType === 'admin') {
            const admin = activeUser;

            // Check if account is active
            if (admin.isActive === false) {
                ctx.status = 403;
                ctx.body = { ok: false, error: 'Votre compte est inactif.', errorField: 'general' };
                return;
            }

            if (!admin.password) {
                ctx.status = 401;
                ctx.body = { ok: false, error: 'Mot de passe non configuré.', errorField: 'password' };
                return;
            }

            const valid = await verifyPassword(password, admin.password);
            if (!valid) {
                ctx.status = 401;
                ctx.body = { ok: false, error: 'Mot de passe incorrect.', errorField: 'password' };
                return;
            }

            // Migration du mot de passe en clair vers hash si nécessaire
            if (!isHashed(admin.password)) {
                const hashed = await hashPassword(password);
                await (strapi
                    .documents('api::admin-account.admin-account' as any) as any)
                    .update({ documentId: admin.documentId, data: { password: hashed } });
            }

            // Vérifier si la 2FA est activée
            if (admin.twoFactorEnabled && admin.twoFactorSecret) {
                ctx.body = {
                    ok: true,
                    requires2FA: true,
                    account: {
                        id: admin.documentId,
                        name: admin.name,
                        email: admin.email,
                        role: admin.role,
                    },
                    accountType: 'admin',
                };
                return;
            }

            ctx.body = {
                ok: true,
                account: {
                    id: admin.documentId,
                    name: admin.name,
                    email: admin.email,
                    role: admin.role,
                },
                accountType: 'admin',
            };
            return;
        } else {
            // Traitement pour un abonné
            const subscriber = activeUser;
            if (isLockedUntil(subscriber.lockedUntil)) {
                ctx.status = 423;
                ctx.body = {
                    ok: false,
                    error: 'Compte temporairement bloqué après 5 tentatives échouées. Réessayez plus tard ou contactez le support.',
                    errorField: 'general',
                };
                return;
            }

            if (!subscriber.password || subscriber.password.trim().length === 0) {
                const codeLogin = await (strapi.service('api::password-reset.password-reset' as any) as any)
                    .validateCodeLogin(normalizedEmail, password)
                    .catch(() => null);
                if (codeLogin?.subscriber) {
                    ctx.body = {
                        ok: true,
                        account: {
                            id: subscriber.documentId,
                            name: subscriber.name,
                            email: subscriber.email,
                            category: subscriber.category,
                            accountStatus: subscriber.accountStatus,
                            subscription: subscriber.subscription,
                            expiry: subscriber.expiry,
                        },
                        accountType: 'subscriber',
                        mustChangePassword: true,
                    };
                    return;
                }

                ctx.status = 401;
                ctx.body = {
                    ok: false,
                    mustSetPassword: true,
                    error: 'Vous devez créer votre mot de passe. Consultez l\'e-mail de bienvenue ou utilisez le code temporaire reçu.',
                    errorField: 'password',
                };
                return;
            }

            const passwordResetService = strapi.service(
                'api::password-reset.password-reset' as any
            ) as any;

            const passwordCheck = await verifySubscriberPassword(password, subscriber.password);
            let mustChangePassword = subscriber.mustChangePassword === true;

            if (!passwordCheck.valid) {
                const codeLogin = await passwordResetService
                    .validateCodeLogin(normalizedEmail, password)
                    .catch(() => null);
                if (!codeLogin?.subscriber) {
                    const failure = await registerSubscriberLoginFailure(subscriber);
                    ctx.status = 401;
                    ctx.body = {
                        ok: false,
                        error: failure.lockedUntil
                            ? 'Compte bloqué après 5 tentatives échouées. Réessayez plus tard ou contactez le support.'
                            : 'Mot de passe incorrect.',
                        errorField: 'password',
                    };
                    return;
                }
                mustChangePassword = true;
            } else {
                const activeCodeReset = await passwordResetService
                    .hasActiveCodeReset(subscriber.documentId, password)
                    .catch(() => false);
                if (activeCodeReset) {
                    mustChangePassword = true;
                    await passwordResetService
                        .ensureMustChangePassword(subscriber.documentId)
                        .catch(() => undefined);
                }
            }

            await clearSubscriberLoginFailures(subscriber);

            const matchedPassword = passwordCheck.matchedPassword ?? password.trim();

            // Migration du mot de passe en clair vers hash si nécessaire
            if (!isHashed(subscriber.password)) {
                const hashed = await hashPassword(matchedPassword);
                await (strapi
                    .documents('api::subscriber.subscriber' as any) as any)
                    .update({
                        documentId: subscriber.documentId,
                        data: {
                            password: hashed,
                            ...(mustChangePassword ? { mustChangePassword: true } : {}),
                        },
                    });
            }

            // Check if subscriber account is active
            if (subscriber.isActive === false) {
                ctx.status = 403;
                ctx.body = { ok: false, error: 'Votre compte est inactif.', errorField: 'general' };
                return;
            }

            if (subscriber.accountStatus === 'suspendu') {
                ctx.status = 403;
                ctx.body = {
                    ok: false,
                    error: 'Votre compte a été suspendu. Veuillez contacter le service client.',
                    errorField: 'general',
                };
                return;
            }

            if (subscriber.accountStatus === 'expiré') {
                ctx.status = 403;
                ctx.body = {
                    ok: false,
                    error: 'Votre abonnement a expiré. Veuillez le renouveler pour accéder à la plateforme.',
                    errorField: 'general',
                };
                return;
            }

            // Mise à jour de lastAccess
            const now = new Date().toISOString();
            await (strapi
                .documents('api::subscriber.subscriber' as any) as any)
                .update({ documentId: subscriber.documentId, data: { lastAccess: now } });

            ctx.body = {
                ok: true,
                account: {
                    id: subscriber.documentId,
                    name: subscriber.name,
                    email: subscriber.email,
                    category: subscriber.category,
                    accountStatus: subscriber.accountStatus,
                    subscription: subscriber.subscription,
                    expiry: subscriber.expiry,
                },
                accountType: 'subscriber',
                mustChangePassword,
            };
        }
    },

    async verify2FA(ctx) {
        const { email, code } = ctx.request.body as { email?: string; code?: string };
        if (!email || !code) {
            return ctx.badRequest('Email et code 2FA requis.');
        }

        const admins = await (strapi
            .documents('api::admin-account.admin-account' as any) as any)
            .findMany({ filters: { email: email.trim().toLowerCase() } });

        const admin = admins?.[0];
        if (!admin || !admin.twoFactorSecret || !admin.twoFactorEnabled) {
            ctx.status = 401;
            ctx.body = { ok: false, error: 'Code 2FA invalide.' };
            return;
        }

        if (admin.isActive === false) {
            ctx.status = 403;
            ctx.body = { ok: false, error: 'Votre compte est inactif, veuillez contacter un administrateur.' };
            return;
        }

        const valid = verifySync({ token: code, secret: admin.twoFactorSecret });
        if (!valid) {
            ctx.status = 401;
            ctx.body = { ok: false, error: 'Code 2FA invalide.' };
            return;
        }

        ctx.body = {
            ok: true,
            account: {
                id: admin.documentId,
                name: admin.name,
                email: admin.email,
                role: admin.role,
            },
            accountType: 'admin',
        };
    },

    async setup2FA(ctx) {
        const { email } = ctx.request.body as { email?: string };
        if (!email) {
            return ctx.badRequest('Email requis.');
        }

        const admins = await (strapi
            .documents('api::admin-account.admin-account' as any) as any)
            .findMany({ filters: { email: email.trim().toLowerCase() } });

        const admin = admins?.[0];
        if (!admin) {
            ctx.status = 404;
            ctx.body = { ok: false, error: 'Administrateur introuvable.' };
            return;
        }

        const secret = generateSecret();
        const otpauth = generateURI({ secret, issuer: 'Cameroon Tribune Admin', label: admin.email });

        // Save secret temporarily (not enabled until confirmed)
        await (strapi
            .documents('api::admin-account.admin-account' as any) as any)
            .update({
                documentId: admin.documentId,
                data: { twoFactorSecret: secret, twoFactorEnabled: false },
            });

        const qrCodeDataUrl = await QRCode.toDataURL(otpauth);

        ctx.body = {
            ok: true,
            secret,
            qrCode: qrCodeDataUrl,
        };
    },

    async confirm2FA(ctx) {
        const { email, code } = ctx.request.body as { email?: string; code?: string };
        if (!email || !code) {
            return ctx.badRequest('Email et code requis.');
        }

        const admins = await (strapi
            .documents('api::admin-account.admin-account' as any) as any)
            .findMany({ filters: { email: email.trim().toLowerCase() } });

        const admin = admins?.[0];
        if (!admin || !admin.twoFactorSecret) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'Configuration 2FA non trouvée.' };
            return;
        }

        const valid = verifySync({ token: code, secret: admin.twoFactorSecret });
        if (!valid) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'Code incorrect. Veuillez réessayer.' };
            return;
        }

        await (strapi
            .documents('api::admin-account.admin-account' as any) as any)
            .update({
                documentId: admin.documentId,
                data: { twoFactorEnabled: true },
            });

        ctx.body = { ok: true, message: '2FA activé avec succès.' };
    },

    async disable2FA(ctx) {
        const { email } = ctx.request.body as { email?: string };
        if (!email) {
            return ctx.badRequest('Email requis.');
        }

        const admins = await (strapi
            .documents('api::admin-account.admin-account' as any) as any)
            .findMany({ filters: { email: email.trim().toLowerCase() } });

        const admin = admins?.[0];
        if (!admin) {
            ctx.status = 404;
            ctx.body = { ok: false, error: 'Administrateur introuvable.' };
            return;
        }

        await (strapi
            .documents('api::admin-account.admin-account' as any) as any)
            .update({
                documentId: admin.documentId,
                data: { twoFactorSecret: null, twoFactorEnabled: false },
            });

        ctx.body = { ok: true, message: '2FA désactivé.' };
    },

    /* ──────────────────────────────────────────────
     *  Self-service subscriber signup (with email OTP)
     * ────────────────────────────────────────────── */

    async signupStatus(ctx) {
        const enabled = await isSubscriberRegistrationEnabled();
        ctx.body = { ok: true, enabled };
    },

    async requestSignupOtp(ctx) {
        const enabled = await isSubscriberRegistrationEnabled();
        if (!enabled) {
            ctx.status = 403;
            ctx.body = {
                ok: false,
                error: 'registration_disabled',
                message: "L'inscription en libre-service est actuellement désactivée.",
            };
            return;
        }

        const { email } = (ctx.request.body ?? {}) as { email?: string };
        const normalizedEmail = (email || '').trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'invalid_email', message: 'Adresse e-mail invalide.' };
            return;
        }

        // Reject if email already belongs to a subscriber
        const existing = await (strapi
            .documents('api::subscriber.subscriber' as any) as any)
            .findMany({ filters: { email: normalizedEmail }, limit: 1 });
        if (existing && existing.length > 0) {
            ctx.status = 409;
            ctx.body = {
                ok: false,
                error: 'email_exists',
                message: 'Un compte existe déjà avec cette adresse e-mail.',
            };
            return;
        }

        // Reject if blacklisted
        try {
            const blacklisted = await (strapi
                .documents('api::blacklist.blacklist' as any) as any)
                .findMany({ filters: { identifier: normalizedEmail, isActive: true }, limit: 1 });
            if (blacklisted && blacklisted.length > 0) {
                ctx.status = 403;
                ctx.body = {
                    ok: false,
                    error: 'blacklisted',
                    message: "Cette adresse e-mail n'est pas autorisée.",
                };
                return;
            }
        } catch {
            // Blacklist API not available; ignore
        }

        // Throttle resend
        const otpCollection = strapi.documents('api::signup-otp.signup-otp' as any) as any;
        const previous = (await otpCollection.findMany({ filters: { email: normalizedEmail } })) || [];
        const latest = previous.sort(
            (a: any, b: any) =>
                new Date(b.updatedAt || b.createdAt || 0).getTime() -
                new Date(a.updatedAt || a.createdAt || 0).getTime()
        )[0];

        if (latest) {
            const lastSent = new Date(latest.updatedAt || latest.createdAt || 0).getTime();
            if (Date.now() - lastSent < SIGNUP_OTP_RESEND_COOLDOWN_MS) {
                ctx.status = 429;
                ctx.body = {
                    ok: false,
                    error: 'rate_limited',
                    message: 'Veuillez patienter avant de redemander un code.',
                    retryAfterSeconds: Math.ceil(
                        (SIGNUP_OTP_RESEND_COOLDOWN_MS - (Date.now() - lastSent)) / 1000
                    ),
                };
                return;
            }
        }

        const otp = generateNumericOtp(6);
        const otpHash = hashResetToken(otp);
        const otpExpiry = new Date(Date.now() + SIGNUP_OTP_TTL_MS).toISOString();

        // Upsert: keep one OTP record per email
        if (latest?.documentId) {
            await otpCollection.update({
                documentId: latest.documentId,
                data: { otpHash, otpExpiry, attempts: 0, verified: false },
            });
        } else {
            await otpCollection.create({
                data: { email: normalizedEmail, otpHash, otpExpiry, attempts: 0, verified: false },
            });
        }

        try {
            await sendTransactionalEmail({
                to: normalizedEmail,
                subject: 'Votre code de vérification — Cameroon Tribune',
                heading: 'Vérification de votre adresse e-mail',
                body:
                    `Bonjour,\n\nVotre code de vérification pour créer votre compte abonné Cameroon Tribune est :\n\n${otp}\n\n` +
                    `Ce code est valable 10 minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.\n\n` +
                    `Cordialement,\nL'équipe Cameroon Tribune`,
            });
        } catch (err: any) {
            strapi.log.error(`[auth/signup] OTP email failed for ${normalizedEmail}: ${err?.message ?? err}`);
            ctx.status = 502;
            ctx.body = {
                ok: false,
                error: 'email_failed',
                message: "Impossible d'envoyer l'e-mail de vérification. Réessayez plus tard.",
            };
            return;
        }

        ctx.body = {
            ok: true,
            message: 'Code de vérification envoyé.',
            ttlSeconds: Math.floor(SIGNUP_OTP_TTL_MS / 1000),
        };
    },

    async verifySignupOtp(ctx) {
        const enabled = await isSubscriberRegistrationEnabled();
        if (!enabled) {
            ctx.status = 403;
            ctx.body = { ok: false, error: 'registration_disabled' };
            return;
        }

        const { email, otp } = (ctx.request.body ?? {}) as { email?: string; otp?: string };
        const normalizedEmail = (email || '').trim().toLowerCase();
        const cleanOtp = (otp || '').trim();

        if (!normalizedEmail || !cleanOtp) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'missing_fields' };
            return;
        }

        const otpCollection = strapi.documents('api::signup-otp.signup-otp' as any) as any;
        const records = (await otpCollection.findMany({ filters: { email: normalizedEmail } })) || [];
        const record = records[0];

        if (!record) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'no_otp', message: 'Aucun code en cours pour cette adresse.' };
            return;
        }

        if (record.attempts >= SIGNUP_OTP_MAX_ATTEMPTS) {
            ctx.status = 429;
            ctx.body = {
                ok: false,
                error: 'too_many_attempts',
                message: 'Trop de tentatives. Demandez un nouveau code.',
            };
            return;
        }

        if (new Date(record.otpExpiry).getTime() < Date.now()) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'expired', message: 'Le code est expiré.' };
            return;
        }

        const submittedHash = hashResetToken(cleanOtp);
        const valid = timingSafeEqual(submittedHash, record.otpHash || '');

        if (!valid) {
            await otpCollection.update({
                documentId: record.documentId,
                data: { attempts: (record.attempts || 0) + 1 },
            });
            ctx.status = 400;
            ctx.body = {
                ok: false,
                error: 'invalid_otp',
                message: 'Code incorrect.',
                remainingAttempts: Math.max(0, SIGNUP_OTP_MAX_ATTEMPTS - ((record.attempts || 0) + 1)),
            };
            return;
        }

        await otpCollection.update({
            documentId: record.documentId,
            data: { verified: true, attempts: 0 },
        });

        ctx.body = { ok: true, message: 'Code vérifié.' };
    },

    async completeSignup(ctx) {
        const enabled = await isSubscriberRegistrationEnabled();
        if (!enabled) {
            ctx.status = 403;
            ctx.body = { ok: false, error: 'registration_disabled' };
            return;
        }

        const body = (ctx.request.body ?? {}) as {
            email?: string;
            otp?: string;
            name?: string;
            phone?: string;
            company?: string;
            organizationId?: string | null;
            category?: string;
            password?: string;
        };
        const normalizedEmail = (body.email || '').trim().toLowerCase();
        const otp = (body.otp || '').trim();
        const name = (body.name || '').trim();
        const phone = (body.phone || '').trim();
        const category = (body.category || '').trim() || 'personnel';
        const password = body.password || '';
        const organizationFields = await resolveOrganizationSignupFields(strapi, {
            email: normalizedEmail,
            organizationId: body.organizationId,
            company: body.company,
            category,
        });

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'invalid_email' };
            return;
        }
        if (!otp || !/^\d{4,8}$/.test(otp)) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'invalid_otp' };
            return;
        }
        if (!name || name.length < 2) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'invalid_name', message: 'Nom requis (au moins 2 caractères).' };
            return;
        }
        if (!password || password.length < 8) {
            ctx.status = 400;
            ctx.body = {
                ok: false,
                error: 'weak_password',
                message: 'Le mot de passe doit comporter au moins 8 caractères.',
            };
            return;
        }

        // Re-check duplicate email
        const existing = await (strapi
            .documents('api::subscriber.subscriber' as any) as any)
            .findMany({ filters: { email: normalizedEmail }, limit: 1 });
        if (existing && existing.length > 0) {
            ctx.status = 409;
            ctx.body = { ok: false, error: 'email_exists', message: 'Un compte existe déjà avec cette adresse.' };
            return;
        }

        // Re-verify OTP atomically (must match current record AND be marked verified or still valid)
        const otpCollection = strapi.documents('api::signup-otp.signup-otp' as any) as any;
        const records = (await otpCollection.findMany({ filters: { email: normalizedEmail } })) || [];
        const record = records[0];
        if (!record) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'no_otp', message: 'Aucun code en cours.' };
            return;
        }
        if (new Date(record.otpExpiry).getTime() < Date.now()) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'expired', message: 'Code expiré, redemandez un code.' };
            return;
        }
        const submittedHash = hashResetToken(otp);
        if (!timingSafeEqual(submittedHash, record.otpHash || '')) {
            await otpCollection.update({
                documentId: record.documentId,
                data: { attempts: (record.attempts || 0) + 1 },
            });
            ctx.status = 400;
            ctx.body = { ok: false, error: 'invalid_otp', message: 'Code incorrect.' };
            return;
        }

        // Create the subscriber. No subscription/expiry set → expired/no subscription by default.
        const hashedPassword = await hashPassword(password);
        const now = new Date();
        const dateStr = now.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        });

        try {
            await (strapi
                .documents('api::subscriber.subscriber' as any) as any)
                .create({
                    data: {
                        name,
                        email: normalizedEmail,
                        phone,
                        company: organizationFields.company,
                        organization: organizationFields.organization,
                        category,
                        accountStatus: 'actif',
                        registeredAt: dateStr,
                        lastAccess: now.toISOString(),
                        password: hashedPassword,
                        mustChangePassword: false,
                        isActive: true,
                    },
                });
        } catch (error: any) {
            strapi.log.error(`[auth/signup] Subscriber create failed for ${normalizedEmail}:`, error);
            ctx.status = 500;
            ctx.body = {
                ok: false,
                error: 'create_failed',
                message: error?.message || 'Échec de la création du compte.',
            };
            return;
        }

        // Consume the OTP
        try {
            await otpCollection.delete({ documentId: record.documentId });
        } catch {
            // Non-blocking
        }

        // Send self-signup welcome email (no password change, invitation to subscribe)
        const baseUrl =
            process.env.FRONTEND_URL || 'https://srv1603650.hstgr.cloud';
        const loginUrl = `${baseUrl}/connexion`;
        const offersUrl = `${baseUrl}/espace-abonne/abonnement`;

        try {
            await sendSelfSignupWelcomeEmail({
                to: normalizedEmail,
                subscriberName: name,
                loginUrl,
                offersUrl,
            });
        } catch (err: any) {
            strapi.log.warn(
                `[auth/signup] Welcome (self) email failed for ${normalizedEmail}: ${err?.message ?? err}`
            );
        }

        ctx.body = { ok: true, message: 'Compte créé avec succès.' };
    },
};

export default controller;
