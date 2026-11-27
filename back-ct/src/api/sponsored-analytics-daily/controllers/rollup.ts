/**
 * CT-DOC-SPONSOR-001 §M5.1 — Déclenchement manuel du rollup journalier
 *
 * POST /api/sponsored-analytics-dailies/run-rollup
 * Body optionnel : { date?: "YYYY-MM-DD" }
 *
 * Accès : super_admin uniquement (middleware sponsored-auth).
 */

import { runDailyRollup } from '../services/rollup';

export default ({ strapi }: { strapi: any }) => ({
  async runRollup(ctx: any) {
    const requestedDate = ctx.request.body?.date;
    if (requestedDate && !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
      ctx.status = 400;
      ctx.body = {
        error: {
          status: 400,
          message: 'Format de date invalide. Attendu : YYYY-MM-DD.',
        },
      };
      return;
    }

    try {
      const result = await runDailyRollup(strapi, requestedDate);
      ctx.status = 200;
      ctx.body = { ok: true, ...result };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      strapi.log.error(`[run-rollup] ${msg}`);
      ctx.status = 500;
      ctx.body = { error: { status: 500, message: 'Erreur lors du rollup.' } };
    }
  },
});
