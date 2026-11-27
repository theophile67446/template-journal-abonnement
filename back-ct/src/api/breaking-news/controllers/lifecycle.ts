import type { Core } from '@strapi/strapi';
import { runBreakingLifecycleTick } from '../services/lifecycle-runner';
import { BREAKING_LIFECYCLE_RUN_TOKEN } from '../../../config/breaking-flags';

/**
 * POST /api/breaking-news/run-lifecycle
 * Déclenchement manuel — auth admin Strapi ; token header optionnel si configuré.
 */
export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async runLifecycle(ctx: any) {
    if (BREAKING_LIFECYCLE_RUN_TOKEN) {
      const headerToken = ctx.request.headers['x-breaking-lifecycle-token'];
      if (headerToken !== BREAKING_LIFECYCLE_RUN_TOKEN) {
        return ctx.unauthorized('Token lifecycle invalide ou absent');
      }
    }

    try {
      const result = await runBreakingLifecycleTick(strapi);
      ctx.status = 200;
      ctx.body = {
        ok: true,
        activated: result.activated,
        expired: result.expired,
        processed: result.processed,
        transitions: result.transitions.length,
        errors: result.errors.length,
        detail: result,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      strapi.log.error(`[breaking-lifecycle] Échec manuel : ${msg}`);
      ctx.status = 500;
      ctx.body = { ok: false, error: msg };
    }
  },
});
