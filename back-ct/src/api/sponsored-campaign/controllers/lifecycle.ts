import type { Core } from '@strapi/strapi';
import { runLifecycleTick } from '../services/lifecycle-runner';

/**
 * POST /api/sponsored-campaigns/run-lifecycle
 * Déclenchement manuel du lifecycle runner — réservé aux tokens admin (§M3.3).
 * Utile pour debug, rattrapage après downtime cron, et recette.
 */
export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async runLifecycle(ctx: any) {
    try {
      const result = await runLifecycleTick(strapi);
      ctx.status = 200;
      ctx.body = {
        ok: true,
        processed: result.processed,
        transitions: result.transitions.length,
        errors: result.errors.length,
        detail: result,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      strapi.log.error(`[sponsored-lifecycle] Échec déclenchement manuel : ${msg}`);
      ctx.status = 500;
      ctx.body = { ok: false, error: msg };
    }
  },
});
