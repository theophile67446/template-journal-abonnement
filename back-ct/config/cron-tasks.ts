/**
 * Cron tasks — Ad reservation automatic status transitions
 *
 * Runs daily at 01:00 Africa/Douala time:
 *  confirmed  → active    when start_date <= today
 *  confirmed|active → completed  when end_date < today
 */
export default {
  updateAdReservationStatuses: {
    task: async ({ strapi }: { strapi: any }) => {
      const today     = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
      const db        = strapi.db.query("api::ad-reservation.ad-reservation");
      let activated   = 0;
      let completed   = 0;

      try {
        // ── confirmed → active (campaign started) ────────────────────────
        const toActivate = await db.findMany({
          where: {
            status:     { $eq: "confirmed" },
            start_date: { $lte: today },
          },
        });

        for (const r of toActivate) {
          await db.update({ where: { id: r.id }, data: { status: "active" } });
          activated++;
        }

        // ── confirmed|active → completed (campaign ended) ─────────────────
        // end_date < today means the last day of the campaign has passed
        const toComplete = await db.findMany({
          where: {
            status:   { $in: ["confirmed", "active"] },
            end_date: { $lt: today },
          },
        });

        for (const r of toComplete) {
          await db.update({ where: { id: r.id }, data: { status: "completed" } });
          completed++;
        }

        strapi.log.info(
          `[cron] Ad reservations: ${activated} activated, ${completed} completed`
        );
      } catch (err) {
        strapi.log.error("[cron] Ad reservation status update failed:", err);
      }
    },
    options: {
      rule: "0 1 * * *",   // 01:00 every day
      tz:   "Africa/Douala",
    },
  },
};
