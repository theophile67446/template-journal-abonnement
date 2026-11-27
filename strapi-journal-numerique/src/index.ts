import type { Core } from "@strapi/strapi";
import {
  SPONSORED_LIFECYCLE_CRON_ENABLED,
  SPONSORED_ARTICLES_ENABLED,
} from "./config/sponsored-flags";
import { BREAKING_LIFECYCLE_CRON_ENABLED } from "./config/breaking-flags";
import { runLifecycleTick } from "./api/sponsored-campaign/services/lifecycle-runner";
import { runBreakingLifecycleTick } from "./api/breaking-news/services/lifecycle-runner";
import { runDailyRollup } from "./api/sponsored-analytics-daily/services/rollup";

// Actions accessibles avec un API token authentifié (react-dashboard-journal-numerique)
const AUTHENTICATED_ACTIONS = [
  "api::newsletter-setting.newsletter-setting.find",
  "api::newsletter-setting.newsletter-setting.update",
  "api::newsletter-campaign.newsletter-campaign.testSend",
  "api::newsletter-campaign.newsletter-campaign.dispatch",
];

// Actions that must be publicly accessible for the next-journal-numerique site
const PUBLIC_ACTIONS = [
  "api::ad-reservation.ad-reservation.find",
  "api::ad-reservation.ad-reservation.findOne",
  "api::advertiser.advertiser.find",
  "api::advertiser.advertiser.findOne",
  "api::search.search.find",
  // Ad packages (used both directly as legacy campaigns and as the "ad_space" definition for reservations)
  // Required so that next-journal-numerique can populate ad_space on reservations and read placementKey/format for matching in AdPlaceholder.
  "api::ad-package.ad-package.find",
  "api::ad-package.ad-package.findOne",
  // Public comments for next-journal-numerique reader articles (listing + posting + simple vote updates)
  "api::comment.comment.find",
  "api::comment.comment.findOne",
  "api::comment.comment.create",
  "api::comment.comment.update",
];

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await grantPublicPermissions(strapi as any);
    await grantAuthenticatedPermissions(strapi as any);
    await migrateBookingStatus(strapi as any);
    registerSponsoredCrons(strapi);
    registerBreakingCrons(strapi);
    registerRollupCron(strapi);
  },
};

// ---------------------------------------------------------------------------
// Articles sponsorisés — cron lifecycle (CT-DOC-SPONSOR-001 §M3, §T-04)
// ---------------------------------------------------------------------------

function registerSponsoredCrons(strapi: Core.Strapi) {
  if (!SPONSORED_LIFECYCLE_CRON_ENABLED) {
    strapi.log.info(
      "[sponsored-lifecycle] Cron désactivé (SPONSORED_LIFECYCLE_CRON_ENABLED=false)"
    );
    return;
  }

  strapi.cron.add({
    "sponsored-lifecycle-tick": {
      task: async ({ strapi: s }: { strapi: Core.Strapi }) => {
        await runLifecycleTick(s);
      },
      options: { rule: "*/15 * * * *" },
    },
  });

  strapi.log.info(
    "[sponsored-lifecycle] Cron enregistré — cadence : toutes les 15 min"
  );
}

// ---------------------------------------------------------------------------
// Breaking News — cron lifecycle (CT-DOC-BREAKING-001 §M3, PROMPT 4.1)
// ---------------------------------------------------------------------------

function registerBreakingCrons(strapi: Core.Strapi) {
  if (!BREAKING_LIFECYCLE_CRON_ENABLED) {
    strapi.log.info(
      "[breaking-lifecycle] Cron désactivé (BREAKING_LIFECYCLE_CRON_ENABLED=false)"
    );
    return;
  }

  strapi.cron.add({
    "breaking-lifecycle-tick": {
      task: async ({ strapi: s }: { strapi: Core.Strapi }) => {
        await runBreakingLifecycleTick(s);
      },
      options: { rule: "*/5 * * * *" },
    },
  });

  strapi.log.info(
    "[breaking-lifecycle] Cron enregistré — cadence : toutes les 5 min"
  );
}

// ---------------------------------------------------------------------------
// Articles sponsorisés — cron rollup journalier (CT-DOC-SPONSOR-001 §M5.1)
// ---------------------------------------------------------------------------

function registerRollupCron(strapi: Core.Strapi) {
  if (!SPONSORED_ARTICLES_ENABLED) return;

  strapi.cron.add({
    "sponsored-daily-rollup": {
      task: async ({ strapi: s }: { strapi: Core.Strapi }) => {
        await runDailyRollup(s);
      },
      options: { rule: "5 0 * * *" }, // 00:05 UTC chaque nuit
    },
  });

  strapi.log.info(
    "[sponsored-rollup] Cron enregistré — cadence : 00:05 UTC chaque nuit"
  );
}

// ---------------------------------------------------------------------------

async function migrateBookingStatus(strapi: any) {
  try {
    const knex = strapi.db.connection;
    const hasNew = await knex.schema.hasColumn("ad_reservations", "booking_status");
    const hasOld = await knex.schema.hasColumn("ad_reservations", "status");
    if (!hasNew || !hasOld) {
      strapi.log.info("[bootstrap] Migration booking_status: skipped (columns already in final state)");
      return;
    }
    await knex.raw(`
      UPDATE ad_reservations
      SET \`booking_status\` = \`status\`
      WHERE \`booking_status\` IS NULL AND \`status\` IS NOT NULL
    `);
    strapi.log.info("[bootstrap] Migration booking_status: done");
  } catch (err) {
    strapi.log.error("[bootstrap] Migration booking_status failed:", err);
  }
}

async function grantAuthenticatedPermissions(strapi: any) {
  try {
    const authRole = await strapi.db
      .query("plugin::users-permissions.role")
      .findOne({ where: { type: "authenticated" } });

    if (!authRole) return;

    for (const action of AUTHENTICATED_ACTIONS) {
      const existing = await strapi.db
        .query("plugin::users-permissions.permission")
        .findOne({ where: { action, role: authRole.id } });
      if (!existing) {
        await strapi.db
          .query("plugin::users-permissions.permission")
          .create({ data: { action, role: authRole.id } });
        strapi.log.info(`[bootstrap] Granted authenticated permission: ${action}`);
      }
    }
  } catch (err) {
    strapi.log.error("[bootstrap] Failed to grant authenticated permissions:", err);
  }
}

async function grantPublicPermissions(strapi: any) {
  try {
    const publicRole = await strapi.db
      .query("plugin::users-permissions.role")
      .findOne({ where: { type: "public" } });

    if (!publicRole) {
      strapi.log.warn("[bootstrap] Role 'public' not found — skipping permission grant");
      return;
    }

    for (const action of PUBLIC_ACTIONS) {
      const existing = await strapi.db
        .query("plugin::users-permissions.permission")
        .findOne({ where: { action, role: publicRole.id } });

      if (!existing) {
        await strapi.db
          .query("plugin::users-permissions.permission")
          .create({ data: { action, role: publicRole.id } });
        strapi.log.info(`[bootstrap] Granted public permission: ${action}`);
      }
    }
  } catch (err) {
    strapi.log.error("[bootstrap] Failed to grant public permissions:", err);
  }
}
