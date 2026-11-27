/**
 * CT-DOC-SPONSOR-001 §M11.1 — Middleware d'autorisation sponsoring
 *
 * Vérifie qu'un token JWT Strapi valide est présent et que le rôle de
 * l'utilisateur est parmi les rôles autorisés.
 *
 * Utilisation dans config de route :
 *   middlewares: ['global::sponsored-auth']              // regie|super_admin
 *   middlewares: ['global::sponsored-auth-read']        // regie|super_admin|redacteur
 *
 * Architecture : middleware Strapi v5 Koa — reçoit (ctx, next).
 * L'authentification principale reste celle de Strapi (JWT) — ce middleware
 * vérifie le rôle APRÈS que Strapi ait authentifié l'utilisateur.
 *
 * Rôles définis §M11.1 :
 *   super_admin      — accès complet (rôle Strapi natif)
 *   regie            — accès complet module sponsoring (rôle custom Users & Permissions)
 *   redacteur        — lecture seule (GET uniquement)
 *   annonceur_viewer — lecture filtrée par advertiserId (non géré ici — voir M7)
 */

import jwt from 'jsonwebtoken';

const ADMIN_ROLES = ['super_admin', 'regie'] as const;
const READ_ROLES  = ['super_admin', 'regie', 'redacteur'] as const;

type Role = typeof ADMIN_ROLES[number] | typeof READ_ROLES[number] | string;

/**
 * Extraire le rôle de l'utilisateur authentifié dans le contexte Strapi.
 * Strapi v5 place l'utilisateur dans ctx.state.user (Users & Permissions plugin).
 * Le rôle est dans ctx.state.user.role (objet) ou ctx.state.user.role.type.
 */
function getUserRole(ctx: any): string | null {
  const user = ctx.state?.user;
  if (!user) return null;

  // Users & Permissions plugin : user.role.type (ex: 'authenticated', 'regie', …)
  const roleType: string | undefined =
    user.role?.type ?? user.role?.name ?? user.role ?? null;

  return roleType ?? null;
}

/**
 * Vérifier si le rôle courant est dans la liste autorisée.
 * 'super_admin' (Strapi Admin panel) peut aussi avoir ctx.state.isAuthenticatedAdmin=true.
 */
function hasRole(ctx: any, allowedRoles: readonly string[]): boolean {
  // Utilisateur du panneau admin Strapi (token API admin)
  if (ctx.state?.isAuthenticatedAdmin) return true;

  const role = getUserRole(ctx);
  if (!role) return false;

  return allowedRoles.includes(role);
}

/**
 * Factory pour créer un middleware avec une liste de rôles configurables.
 */
async function verifyAdminToken(strapi: any, token: string): Promise<boolean> {
  // Strapi v5 a supprimé admin.services.token.decodeJwtToken.
  // On vérifie donc la signature du JWT admin avec le secret configuré.
  const secret = strapi.config.get('admin.auth.secret');
  if (!secret) {
    strapi.log.warn('[sponsored-auth] ADMIN_JWT_SECRET manquant — impossible de vérifier le token admin');
    return false;
  }
  try {
    jwt.verify(token, secret, { algorithms: ['HS256'] });
    return true;
  } catch (err: any) {
    strapi.log.debug(`[sponsored-auth] JWT admin invalide : ${err?.message ?? err}`);
    return false;
  }
}

function makeSponsoredAuthMiddleware(allowedRoles: readonly Role[], strapi: any) {
  return async function sponsoredAuthMiddleware(ctx: any, next: () => Promise<void>) {
    // Token panel admin (react-dashboard-journal-numerique) — Strapi ne peuple pas isAuthenticatedAdmin sur /api avec auth:false
    if (!ctx.state?.user && !ctx.state?.isAuthenticatedAdmin) {
      const authHeader: string = ctx.request?.header?.authorization ?? '';
      if (authHeader.startsWith('Bearer ')) {
        const token = authHeader.slice(7);
        const isAdmin = await verifyAdminToken(strapi, token);
        if (isAdmin) {
          ctx.state.isAuthenticatedAdmin = true;
          strapi.log.debug('[sponsored-auth] Token admin validé');
        }
      }
    }

    // Pas d'utilisateur authentifié
    if (!ctx.state?.user && !ctx.state?.isAuthenticatedAdmin) {
      ctx.status = 401;
      ctx.body = {
        error: {
          status: 401,
          name: 'UnauthorizedError',
          message: 'Authentification requise.',
        },
      };
      return;
    }

    if (!hasRole(ctx, allowedRoles)) {
      ctx.status = 403;
      ctx.body = {
        error: {
          status: 403,
          name: 'ForbiddenError',
          message: `Accès refusé. Rôles autorisés : ${allowedRoles.join(', ')}.`,
        },
      };
      return;
    }

    return next();
  };
}

// ---------------------------------------------------------------------------
// Middlewares exportés
// ---------------------------------------------------------------------------

/**
 * sponsored-auth : regie + super_admin uniquement (écriture + exports)
 * Référence dans les routes : 'global::sponsored-auth'
 */
module.exports = (config: any, { strapi }: { strapi: any }) => {
  // Strapi enregistre le middleware selon le nom du fichier (sponsored-auth)
  // Le nom global correspond à src/middlewares/<nom>.ts → 'global::<nom>'
  const allowedRoles: readonly Role[] =
    (config?.roles as Role[]) ?? ADMIN_ROLES;

  return makeSponsoredAuthMiddleware(allowedRoles, strapi);
};
