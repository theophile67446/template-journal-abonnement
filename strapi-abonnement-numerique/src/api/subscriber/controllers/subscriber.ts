import { factories } from '@strapi/strapi';
import { hashResetToken, verifyPassword } from '../../../utils/password';
import { normalizeSubscriberOrganizationData } from '../../../utils/organization-link';
import { permanentDeleteSubscriber } from '../services/subscriber-cascade';
import { resolveSubscriberEntitlements } from '../../../utils/subscriber-entitlements';
import {
  assertReaderAccessApiAuth,
  checkSubscriberReaderAccess,
} from '../../../utils/reader-access';

type LoginBody = {
  email?: string;
  password?: string;
};

const DEFAULT_PASSWORDS = ['Temp1234!', 'User123!'];
const uid = 'api::subscriber.subscriber' as any;

function sanitizeSubscriber(data: any) {
  if (!data || typeof data !== 'object') return data;
  const { defaultPassword, defaultPasswordHash, ...safe } = data;
  return safe;
}

export default factories.createCoreController('api::subscriber.subscriber' as any, ({ strapi }) => ({
  async create(ctx) {
    const body = ctx.request.body ?? {};
    const data = body.data ?? body;
    const { defaultPassword, ...payload } = data;

    if (defaultPassword && typeof defaultPassword === 'string') {
      payload.defaultPasswordHash = defaultPassword.trim();
      payload.mustChangePassword = true;
    }

    await normalizeSubscriberOrganizationData(strapi, payload);

    const created = await (strapi.documents(uid) as any).create({
      data: payload,
      status: 'published',
    });

    ctx.body = { data: sanitizeSubscriber(created), meta: {} };
  },

  async update(ctx) {
    const body = ctx.request.body ?? {};
    const data = body.data ?? body;
    const { defaultPassword, ...payload } = data;

    if (defaultPassword && typeof defaultPassword === 'string') {
      payload.defaultPasswordHash = defaultPassword.trim();
      payload.mustChangePassword = true;
    }

    await normalizeSubscriberOrganizationData(strapi, payload);

    const updated = await (strapi.documents(uid) as any).update({
      documentId: ctx.params.id,
      data: payload,
      status: 'published',
    });

    ctx.body = { data: sanitizeSubscriber(updated), meta: {} };
  },

  async login(ctx) {
    const { email, password } = (ctx.request.body ?? {}) as LoginBody;

    if (!email || !password) {
      return ctx.badRequest('Email et mot de passe requis.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const subscribers = await (strapi.documents('api::subscriber.subscriber' as any) as any).findMany({
      filters: { email: normalizedEmail },
      limit: 1,
    });

    const subscriber = subscribers?.[0];

    if (!subscriber) {
      ctx.status = 404;
      ctx.body = {
        ok: false,
        reason: 'email',
        error: "Aucun compte n'est associe a cette adresse e-mail.",
      };
      return;
    }

    const storedPassword =
      typeof subscriber.password === 'string' && subscriber.password.trim().length > 0
        ? subscriber.password
        : null;

    const isPasswordValid = storedPassword
      ? await verifyPassword(password, storedPassword)
      : DEFAULT_PASSWORDS.includes(password);

    if (!isPasswordValid) {
      ctx.status = 401;
      ctx.body = {
        ok: false,
        reason: 'password',
        error: 'Mot de passe incorrect.',
      };
      return;
    }

    ctx.body = {
      ok: true,
      data: {
        id: subscriber.documentId,
        name: subscriber.name ?? '',
        email: subscriber.email ?? normalizedEmail,
        status: subscriber.accountStatus ?? 'actif',
      },
    };
  },

  async verifyDefaultPassword(ctx) {
    const { email, token, defaultPassword } = (ctx.request.body ?? {}) as {
      email?: string;
      token?: string;
      defaultPassword?: string;
    };

    if (!email || !token || !defaultPassword) {
      return ctx.badRequest('Email, token et mot de passe par défaut requis.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const subscribers = await (strapi.documents(uid) as any).findMany({
      filters: { email: normalizedEmail },
      limit: 1,
    });
    const subscriber = subscribers?.[0];

    if (!subscriber) {
      ctx.status = 400;
      ctx.body = { ok: false, error: 'Compte introuvable.' };
      return;
    }

    const incomingToken = hashResetToken(token);
    if (!subscriber.resetToken || subscriber.resetToken !== incomingToken) {
      ctx.status = 400;
      ctx.body = { ok: false, error: 'Lien de configuration invalide ou expiré.' };
      return;
    }

    if (!subscriber.resetTokenExpiry || new Date(subscriber.resetTokenExpiry) < new Date()) {
      ctx.status = 400;
      ctx.body = { ok: false, error: 'Lien de configuration expiré.' };
      return;
    }

    if (!subscriber.defaultPasswordHash) {
      ctx.status = 400;
      ctx.body = { ok: false, error: 'Aucun mot de passe par défaut n’est associé à ce compte.' };
      return;
    }

    const valid = await verifyPassword(defaultPassword, subscriber.defaultPasswordHash);
    if (!valid) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'Mot de passe par défaut incorrect.' };
      return;
    }

    ctx.body = { ok: true };
  },

  async resetDefaultPassword(ctx) {
    const { id } = ctx.params;
    const accountId = ctx.request.headers['x-account-id'];
    const accountType = ctx.request.headers['x-account-type'];
    if (!accountId || accountType !== 'admin') {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'Session administrative requise.' };
      return;
    }

    const result = await (strapi.service('api::password-reset.password-reset' as any) as any)
      .createCodeReset(id, { id: String(accountId) });

    ctx.body = {
      ok: true,
      temporaryPassword: result.temporaryCode,
      data: result.reset,
      message: 'Code temporaire généré et notification email envoyée.',
    };
  },

  async meEntitlements(ctx) {
    const accountId = ctx.request.headers['x-account-id'];
    const accountType = ctx.request.headers['x-account-type'];

    if (!accountId || accountType !== 'subscriber') {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'Authentification abonné requise.' };
      return;
    }

    const entitlements = await resolveSubscriberEntitlements(strapi, String(accountId));
    ctx.set('Cache-Control', 'no-store');
    ctx.body = { ok: true, entitlements };
  },

  async readerAccess(ctx) {
    if (!assertReaderAccessApiAuth(ctx)) {
      ctx.status = 401;
      ctx.body = { error: 'API token required.' };
      return;
    }

    const subscriberId = String(ctx.params.id ?? '').trim();
    const editionId = String(ctx.query?.editionId ?? '').trim();

    if (!subscriberId || !editionId) {
      return ctx.badRequest('subscriberId and editionId are required.');
    }

    const edition = await (strapi.documents('api::edition.edition' as any) as any).findOne({
      documentId: editionId,
      fields: ['documentId', 'date', 'publishedAt', 'title', 'deletedAt'],
    });

    if (!edition) {
      ctx.status = 404;
      ctx.body = { allowed: false, reason: 'edition_not_found' };
      return;
    }

    const result = await checkSubscriberReaderAccess(strapi, subscriberId, edition);
    ctx.set('Cache-Control', 'no-store');
    ctx.body = {
      allowed: result.allowed,
      reason: result.reason,
      ...(process.env.NODE_ENV !== 'production' ? { debug: result.debug } : {}),
    };
  },

  async dashboardStats(ctx) {
    const token = ctx.request.headers['x-stats-token'];
    if (!process.env.ANALYTICS_STATS_TOKEN || token !== process.env.ANALYTICS_STATS_TOKEN) {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'Token requis.' };
      return;
    }

    const db = (strapi as any).db.connection;

    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 19).replace('T', ' ');

    const [statusRows, newRows, deviceRows, subRows] = await Promise.all([
      db('subscribers').select('account_status').count('* as count').groupBy('account_status'),
      db('subscribers').count('* as count').where('created_at', '>=', firstOfMonth).first(),
      db('devices').count('* as count').first(),
      db('subscriptions').select('subscription_status').count('* as count').groupBy('subscription_status'),
    ]);

    const byStatus: Record<string, number> = {};
    let total = 0;
    for (const row of statusRows) {
      const key = String(row.account_status ?? 'autre');
      const n = Number(row.count ?? 0);
      byStatus[key] = n;
      total += n;
    }

    const bySubStatus: Record<string, number> = {};
    for (const row of subRows) {
      bySubStatus[String(row.subscription_status ?? 'autre')] = Number(row.count ?? 0);
    }

    ctx.set('Cache-Control', 'no-store');
    ctx.body = {
      ok: true,
      total,
      actif: byStatus['actif'] ?? 0,
      expire: byStatus['expiré'] ?? byStatus['expire'] ?? 0,
      suspendu: byStatus['suspendu'] ?? 0,
      newThisMonth: Number((newRows as any)?.count ?? 0),
      devices: Number((deviceRows as any)?.count ?? 0),
      subscriptions: bySubStatus,
    };
  },

  async permanentDelete(ctx) {
    const accountId = ctx.request.headers['x-account-id'];
    const accountType = ctx.request.headers['x-account-type'];
    if (!accountId || accountType !== 'admin') {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'Session administrative requise.' };
      return;
    }

    const { id } = ctx.params;
    if (!id) {
      return ctx.badRequest('Identifiant abonné requis.');
    }

    try {
      const result = await permanentDeleteSubscriber(strapi, String(id));
      ctx.body = {
        ok: true,
        message: 'Abonné et données associées supprimés définitivement.',
        ...result,
      };
    } catch (error) {
      ctx.status = 400;
      ctx.body = {
        ok: false,
        error: error instanceof Error ? error.message : 'Erreur lors de la suppression définitive.',
      };
    }
  },
}));

