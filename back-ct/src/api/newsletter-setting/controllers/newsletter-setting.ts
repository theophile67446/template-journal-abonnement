import { factories } from "@strapi/strapi";

export default factories.createCoreController(
  "api::newsletter-setting.newsletter-setting",
  ({ strapi }) => ({
    async find(ctx: any) {
      const data = await (strapi as any)
        .service("api::newsletter-setting.newsletter-setting")
        .getSettings();
      return ctx.send({ data: data ?? {} });
    },
  })
);
