import { factories } from '@strapi/strapi';
import crypto from 'crypto';
import { hashPassword, verifyPassword } from '../../../utils/password';
import { sendPasswordResetNotification } from '../../../utils/notification-service';

const uid = 'api::password-reset.password-reset' as any;
const subscriberUid = 'api::subscriber.subscriber' as any;
const adminUid = 'api::admin-account.admin-account' as any;

type ResetMethod = 'email' | 'code' | 'sms' | 'whatsapp';

type AdminContext = {
  id?: string;
  email?: string;
  name?: string;
};

const PASSWORD_HISTORY_LIMIT = 3;
const TEMP_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizeCode(value: string) {
  return value.replace(/[^a-z0-9]/gi, '').toUpperCase();
}

function formatCode(raw: string) {
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
}

function generateTemporaryCode() {
  let raw = '';
  while (raw.length < 8) {
    raw += TEMP_CODE_ALPHABET[crypto.randomInt(0, TEMP_CODE_ALPHABET.length)];
  }
  return formatCode(raw);
}

function generateResetToken() {
  return crypto.randomBytes(48).toString('hex');
}

function buildFrontendUrl(path: string) {
  const baseUrl = (process.env.FRONTEND_URL || 'https://srv1603650.hstgr.cloud').replace(/\/$/, '');
  if (process.env.NODE_ENV === 'production' && !baseUrl.startsWith('https://')) {
    throw new Error('FRONTEND_URL doit utiliser HTTPS en production.');
  }
  return `${baseUrl}${path}`;
}

function assertPasswordPolicy(password: string) {
  if (password.length < 6) {
    throw new Error('Le mot de passe doit contenir au moins 6 caractères.');
  }
  if (/\s/.test(password)) {
    throw new Error('Le mot de passe ne doit pas contenir d’espace.');
  }
}

async function findSubscriberByEmail(strapi: any, email: string) {
  const subscribers = await strapi.documents(subscriberUid).findMany({
    filters: { email: normalizeEmail(email) },
    limit: 1,
  });
  return subscribers?.[0] ?? null;
}

async function findSubscriberById(strapi: any, id: string) {
  return strapi.documents(subscriberUid).findOne({ documentId: id });
}

async function findAdmin(strapi: any, adminId?: string) {
  if (!adminId) return null;
  try {
    return await strapi.documents(adminUid).findOne({ documentId: adminId });
  } catch {
    return null;
  }
}

async function expirePendingResets(strapi: any, subscriberId: string) {
  const pending = await strapi.documents(uid).findMany({
    filters: { subscriberId, status: 'pending' },
    limit: -1,
  });
  for (const reset of pending || []) {
    await strapi.documents(uid).update({
      documentId: reset.documentId,
      data: { status: 'expired' },
    });
  }
}

async function getPendingResets(strapi: any, subscriberId: string, method?: ResetMethod) {
  const filters: any = { subscriberId, status: 'pending' };
  if (method) filters.method = method;
  return strapi.documents(uid).findMany({
    filters,
    sort: ['createdAt:desc'],
    limit: -1,
  });
}

async function markExpired(strapi: any, reset: any) {
  await strapi.documents(uid).update({
    documentId: reset.documentId,
    data: { status: 'expired' },
  });
}

async function markUsed(strapi: any, reset: any) {
  await strapi.documents(uid).update({
    documentId: reset.documentId,
    data: { status: 'used', usedAt: new Date().toISOString() },
  });
}

async function assertNotRecentlyUsed(subscriber: any, newPassword: string) {
  const hashes = [
    subscriber.password,
    ...(Array.isArray(subscriber.passwordHistoryHashes) ? subscriber.passwordHistoryHashes : []),
  ]
    .filter(Boolean)
    .slice(0, PASSWORD_HISTORY_LIMIT);

  for (const hash of hashes) {
    if (typeof hash === 'string' && await verifyPassword(newPassword, hash)) {
      throw new Error('Vous ne pouvez pas réutiliser l’un de vos 3 derniers mots de passe.');
    }
  }
}

async function updateSubscriberPassword(strapi: any, subscriber: any, newPassword: string) {
  assertPasswordPolicy(newPassword);
  await assertNotRecentlyUsed(subscriber, newPassword);

  const previousHashes = [
    subscriber.password,
    ...(Array.isArray(subscriber.passwordHistoryHashes) ? subscriber.passwordHistoryHashes : []),
  ]
    .filter((value) => typeof value === 'string' && value.trim().length > 0)
    .slice(0, PASSWORD_HISTORY_LIMIT);

  await strapi.documents(subscriberUid).update({
    documentId: subscriber.documentId,
    data: {
      password: newPassword,
      passwordHistoryHashes: previousHashes,
      defaultPasswordHash: null,
      resetToken: null,
      resetTokenExpiry: null,
      mustChangePassword: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
    },
  });
}

async function completePendingCodeResets(strapi: any, subscriberId: string) {
  const pending = await getPendingResets(strapi, subscriberId, 'code');
  for (const reset of pending || []) {
    await markUsed(strapi, reset);
  }
}

async function findMatchingPendingReset(strapi: any, subscriberId: string, method: ResetMethod, secret: string) {
  const now = new Date();
  const resets = await getPendingResets(strapi, subscriberId, method);

  for (const reset of resets || []) {
    if (!reset.expiresAt || new Date(reset.expiresAt) <= now) {
      await markExpired(strapi, reset);
      continue;
    }
    if (await verifyPassword(secret, reset.tokenHash)) {
      return reset;
    }
  }

  return null;
}

export default factories.createCoreService(uid, ({ strapi }) => ({
  async listForSubscriber(subscriberId: string) {
    const resets = await strapi.documents(uid).findMany({
      filters: { subscriberId },
      sort: ['createdAt:desc'],
      limit: 25,
    });

    return (resets || []).map(({ tokenHash, ...reset }: any) => reset);
  },

  async createEmailReset(subscriberId: string, admin: AdminContext) {
    const subscriber = await findSubscriberById(strapi, subscriberId);
    if (!subscriber) {
      throw new Error('Abonné introuvable.');
    }

    await expirePendingResets(strapi, subscriber.documentId);

    const token = generateResetToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const adminAccount = await findAdmin(strapi, admin.id);

    const reset = await strapi.documents(uid).create({
      data: {
        subscriberId: subscriber.documentId,
        subscriberEmail: subscriber.email,
        tokenHash: await hashPassword(token),
        method: 'email',
        createdByAdmin: admin.id || '',
        createdByAdminEmail: adminAccount?.email || admin.email || '',
        createdByAdminName: adminAccount?.name || admin.name || '',
        expiresAt,
        status: 'pending',
      },
    });

    const resetUrl = buildFrontendUrl(
      `/reinitialiser-mot-de-passe?email=${encodeURIComponent(subscriber.email)}&token=${encodeURIComponent(token)}`
    );

    try {
      await sendPasswordResetNotification({
        channel: 'email',
        subscriber,
        resetUrl,
        expiresAt,
      });
    } catch (error) {
      strapi.log.warn(
        `[password-reset] Lien généré sans notification email: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }

    return { reset: { ...reset, tokenHash: undefined }, resetUrl };
  },

  async createCodeReset(subscriberId: string, admin: AdminContext) {
    const subscriber = await findSubscriberById(strapi, subscriberId);
    if (!subscriber) {
      throw new Error('Abonné introuvable.');
    }

    await expirePendingResets(strapi, subscriber.documentId);

    const code = generateTemporaryCode();
    const normalizedCode = normalizeCode(code);
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
    const adminAccount = await findAdmin(strapi, admin.id);

    const reset = await strapi.documents(uid).create({
      data: {
        subscriberId: subscriber.documentId,
        subscriberEmail: subscriber.email,
        tokenHash: await hashPassword(normalizedCode),
        method: 'code',
        createdByAdmin: admin.id || '',
        createdByAdminEmail: adminAccount?.email || admin.email || '',
        createdByAdminName: adminAccount?.name || admin.name || '',
        expiresAt,
        status: 'pending',
      },
    });

    // Le code sert de mot de passe provisoire : connexion à /connexion puis changement obligatoire.
    await strapi.documents(subscriberUid).update({
      documentId: subscriber.documentId,
      data: {
        mustChangePassword: true,
        password: normalizedCode,
        failedLoginAttempts: 0,
        lockedUntil: null,
      } as any,
    });

    try {
      await sendPasswordResetNotification({
        channel: 'code',
        subscriber,
        expiresAt,
      });
    } catch (error) {
      strapi.log.warn(
        `[password-reset] Code temporaire généré sans notification email: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
    }

    return { reset: { ...reset, tokenHash: undefined }, temporaryCode: code };
  },

  async consumeEmailReset(email: string, token: string, newPassword: string) {
    const subscriber = await findSubscriberByEmail(strapi, email);
    if (!subscriber) {
      throw new Error('Lien de réinitialisation invalide ou expiré.');
    }

    const reset = await findMatchingPendingReset(strapi, subscriber.documentId, 'email', token);
    if (!reset) {
      throw new Error('Lien de réinitialisation invalide, expiré ou déjà utilisé.');
    }

    await updateSubscriberPassword(strapi, subscriber, newPassword);
    await markUsed(strapi, reset);
    return { ok: true };
  },

  /** Valide un code temporaire sans le consommer (réutilisable jusqu'au changement de mot de passe). */
  async validateCodeLogin(email: string, code: string) {
    const subscriber = await findSubscriberByEmail(strapi, email);
    if (!subscriber) {
      return null;
    }

    const reset = await findMatchingPendingReset(strapi, subscriber.documentId, 'code', normalizeCode(code));
    if (!reset) {
      return null;
    }

    await strapi.documents(subscriberUid).update({
      documentId: subscriber.documentId,
      data: {
        mustChangePassword: true,
        failedLoginAttempts: 0,
        lockedUntil: null,
      } as any,
    });

    return { subscriber: { ...subscriber, mustChangePassword: true }, reset };
  },

  async hasActiveCodeReset(subscriberId: string, code: string) {
    const subscriber = await findSubscriberById(strapi, subscriberId);
    if (!subscriber) return false;
    const reset = await findMatchingPendingReset(
      strapi,
      subscriber.documentId,
      'code',
      normalizeCode(code)
    );
    return Boolean(reset);
  },

  async ensureMustChangePassword(subscriberId: string) {
    await strapi.documents(subscriberUid).update({
      documentId: subscriberId,
      data: { mustChangePassword: true } as any,
    });
  },

  /** @deprecated Utiliser validateCodeLogin — conservé pour compatibilité des appels existants. */
  async consumeCodeLogin(email: string, code: string) {
    return this.validateCodeLogin(email, code);
  },

  async changeForcedPassword(subscriberId: string, currentPassword: string | undefined, newPassword: string) {
    const subscriber = await findSubscriberById(strapi, subscriberId);
    if (!subscriber) {
      throw new Error('Abonné introuvable.');
    }

    if (!subscriber.mustChangePassword) {
      if (!currentPassword || !subscriber.password || !(await verifyPassword(currentPassword, subscriber.password))) {
        throw new Error('Mot de passe actuel incorrect.');
      }
    }

    await updateSubscriberPassword(strapi, subscriber, newPassword);
    await completePendingCodeResets(strapi, subscriber.documentId);
    return { ok: true };
  },

  async expirePending() {
    const expired = await strapi.documents(uid).findMany({
      filters: { status: 'pending', expiresAt: { $lt: new Date().toISOString() } },
      limit: -1,
    });

    for (const reset of expired || []) {
      await markExpired(strapi, reset);
    }

    return expired?.length ?? 0;
  },
}));
