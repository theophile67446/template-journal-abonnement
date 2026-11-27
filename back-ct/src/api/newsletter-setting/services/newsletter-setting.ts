import { factories } from "@strapi/strapi";

const BACK_ABONNEMENT_URL =
  process.env.BACK_ABONNEMENT_URL ?? "http://strapi:1337";

export default factories.createCoreService(
  "api::newsletter-setting.newsletter-setting",
  ({ strapi }) => ({

    async getSettings() {
      return strapi.db
        .query("api::newsletter-setting.newsletter-setting")
        .findOne({});
    },

    async sendEmail(to: string, subject: string, html: string) {
      const res = await fetch(`${BACK_ABONNEMENT_URL}/api/email/raw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to, subject, html }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(`[newsletter] Email API ${res.status}: ${text}`);
      }
      return res.json();
    },
  })
);
