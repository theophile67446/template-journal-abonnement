import { factories } from '@strapi/strapi';

const uid = 'api::password-reset.password-reset' as any;

function getResetService(strapi: any) {
  return strapi.service(uid) as any;
}

function requireAdmin(ctx: any) {
  const accountId = ctx.request.headers['x-account-id'];
  const accountType = ctx.request.headers['x-account-type'];
  if (!accountId || accountType !== 'admin') {
    ctx.status = 401;
    ctx.body = { ok: false, error: 'Session administrative requise.' };
    return null;
  }
  return {
    id: String(accountId),
    email: ctx.request.headers['x-account-email'] ? String(ctx.request.headers['x-account-email']) : undefined,
  };
}

function handleError(ctx: any, error: unknown, status = 400) {
  ctx.status = status;
  ctx.body = {
    ok: false,
    error: error instanceof Error ? error.message : 'Erreur lors de la réinitialisation.',
  };
}

export default factories.createCoreController(uid, ({ strapi }) => ({
  async listForSubscriber(ctx) {
    const admin = requireAdmin(ctx);
    if (!admin) return;

    try {
      const resets = await getResetService(strapi).listForSubscriber(ctx.params.id);
      ctx.body = { ok: true, data: resets };
    } catch (error) {
      handleError(ctx, error);
    }
  },

  async createEmailReset(ctx) {
    const admin = requireAdmin(ctx);
    if (!admin) return;

    try {
      const result = await getResetService(strapi).createEmailReset(ctx.params.id, admin);
      ctx.body = {
        ok: true,
        data: result.reset,
        message: 'Lien de réinitialisation envoyé par e-mail.',
      };
    } catch (error) {
      handleError(ctx, error);
    }
  },

  async createCodeReset(ctx) {
    const admin = requireAdmin(ctx);
    if (!admin) return;

    try {
      const result = await getResetService(strapi).createCodeReset(ctx.params.id, admin);
      ctx.body = {
        ok: true,
        data: result.reset,
        temporaryCode: result.temporaryCode,
        message: 'Code temporaire généré.',
      };
    } catch (error) {
      handleError(ctx, error);
    }
  },

  async completeEmailReset(ctx) {
    const { email, token, newPassword } = ctx.request.body ?? {};
    if (!email || !token || !newPassword) {
      return ctx.badRequest('Email, token et nouveau mot de passe requis.');
    }

    try {
      await getResetService(strapi).consumeEmailReset(String(email), String(token), String(newPassword));
      ctx.body = { ok: true, message: 'Mot de passe mis à jour avec succès.' };
    } catch (error) {
      handleError(ctx, error);
    }
  },

  async changeForcedPassword(ctx) {
    const accountId = ctx.request.headers['x-account-id'];
    const accountType = ctx.request.headers['x-account-type'];
    if (!accountId || accountType !== 'subscriber') {
      ctx.status = 401;
      ctx.body = { ok: false, error: 'Session abonné requise.' };
      return;
    }

    const { currentPassword, newPassword } = ctx.request.body ?? {};
    if (!newPassword) {
      return ctx.badRequest('Nouveau mot de passe requis.');
    }

    try {
      await getResetService(strapi).changeForcedPassword(
        String(accountId),
        currentPassword ? String(currentPassword) : undefined,
        String(newPassword)
      );
      ctx.body = { ok: true, message: 'Mot de passe mis à jour avec succès.' };
    } catch (error) {
      handleError(ctx, error);
    }
  },
}));
