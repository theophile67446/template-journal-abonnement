import type { Core } from '@strapi/strapi';
import bcrypt from 'bcryptjs';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async login(ctx) {
    const { email, password } = ctx.request.body as { email?: string; password?: string };

    if (!email || !password) {
      return ctx.badRequest('Email et mot de passe requis.');
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Vérifier si le compte est verrouillé
    const results = await strapi.documents('api::ct-subscriber.ct-subscriber').findMany({
      filters: { email: { $eqi: normalizedEmail } } as any,
      populate: ['subscription'],
      limit: 1,
    });

    const subscriber = results?.[0];
    if (!subscriber) {
      return ctx.unauthorized('Aucun compte associé à cette adresse e-mail.');
    }

    if (subscriber.deletedAt) {
      return ctx.forbidden('Ce compte a été supprimé. Veuillez contacter l\'administration.');
    }

    if (subscriber.isActive === false || subscriber.accountStatus === 'inactif') {
      return ctx.forbidden('Votre compte est inactif, veuillez contacter l\'administration.');
    }

    if (subscriber.accountStatus === 'suspendu') {
      return ctx.forbidden('Votre compte a été suspendu.');
    }

    // Vérifier le verrouillage (trop de tentatives)
    if (subscriber.lockedUntil && new Date(subscriber.lockedUntil) > new Date()) {
      const remaining = Math.ceil((new Date(subscriber.lockedUntil).getTime() - Date.now()) / 60000);
      return ctx.tooManyRequests(`Compte temporairement verrouillé. Réessayez dans ${remaining} minute(s).`);
    }

    const stored = (subscriber.password ?? '') as string;
    const storedDefault = (subscriber.defaultPassword ?? '') as string;

    if (!stored && !storedDefault) {
      return ctx.unauthorized('Vous devez créer votre mot de passe. Consultez l\'e-mail de bienvenue.');
    }

    // Vérification du mot de passe (bcrypt ou plaintext legacy)
    let valid = false;
    if (stored) {
      valid = stored.startsWith('$2')
        ? await bcrypt.compare(password, stored)
        : stored === password;
    }
    if (!valid && storedDefault) {
      valid = storedDefault.startsWith('$2')
        ? await bcrypt.compare(password, storedDefault)
        : storedDefault === password;
    }

    if (!valid) {
      // Incrémenter les tentatives échouées
      const attempts = (subscriber.failedLoginAttempts ?? 0) + 1;
      const updateData: Record<string, unknown> = { failedLoginAttempts: attempts };
      if (attempts >= 5) {
        updateData.lockedUntil = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // 1h
      }
      await strapi.documents('api::ct-subscriber.ct-subscriber').update({
        documentId: subscriber.documentId,
        data: updateData as any,
      });

      if (attempts >= 5) {
        return ctx.tooManyRequests('Trop de tentatives. Compte verrouillé pour 1 heure.');
      }
      return ctx.unauthorized('Mot de passe incorrect.');
    }

    // Migration plaintext → bcrypt
    if (stored && !stored.startsWith('$2')) {
      const hashed = await bcrypt.hash(password, 12);
      await strapi.documents('api::ct-subscriber.ct-subscriber').update({
        documentId: subscriber.documentId,
        data: { password: hashed, failedLoginAttempts: 0, lockedUntil: null } as any,
      });
    } else {
      // Réinitialiser les tentatives
      if ((subscriber.failedLoginAttempts ?? 0) > 0) {
        await strapi.documents('api::ct-subscriber.ct-subscriber').update({
          documentId: subscriber.documentId,
          data: { failedLoginAttempts: 0, lockedUntil: null } as any,
        });
      }
    }

    // Mise à jour lastAccess
    const now = new Date().toLocaleString('fr-FR', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }).replace(',', '');
    await strapi.documents('api::ct-subscriber.ct-subscriber').update({
      documentId: subscriber.documentId,
      data: { lastAccess: now } as any,
    });

    return ctx.send({
      ok: true,
      account: {
        id: subscriber.documentId,
        name: subscriber.name,
        email: subscriber.email,
        accountStatus: subscriber.accountStatus,
        isActive: subscriber.isActive !== false,
      },
      accountType: 'subscriber',
      mustChangePassword: subscriber.mustChangePassword === true,
    });
  },
});
