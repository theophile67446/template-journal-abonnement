import type { Core } from "@strapi/strapi";

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async find(ctx) {
    try {
      const { q = "", limit = 20 } = ctx.query;

      // Ensure limit is reasonable
      const maxLimit = Math.min(parseInt(limit as string) || 20, 100);

      if (!q || String(q).trim().length < 2) {
        return ctx.send({ articles: [], jobs: [], personalities: [], editions: [] });
      }

      const searchTerm = String(q).trim().toLowerCase();
      const filters = {
        $or: [
          { title: { $containsi: searchTerm } },
          { subtitle: { $containsi: searchTerm } },
          { description: { $containsi: searchTerm } },
        ],
      };

      // Search articles
      const articles = await strapi.entityService.findMany("api::article.article", {
        filters,
        limit: maxLimit,
        populate: ["author", "rubric", "cover"],
      } as any);

      // Search jobs
      const jobFilters = {
        $or: [
          { title: { $containsi: searchTerm } },
          { company: { $containsi: searchTerm } },
          { sector: { $containsi: searchTerm } },
        ],
        isActive: { $ne: false },
      };

      const jobs = await strapi.entityService.findMany("api::job.job", {
        filters: jobFilters,
        limit: Math.floor(maxLimit / 2),
      } as any);

      // Search personalities
      const personalityFilters = {
        $or: [
          { name: { $containsi: searchTerm } },
          { function: { $containsi: searchTerm } },
          { sector: { $containsi: searchTerm } },
        ],
        isActive: { $ne: false },
      };

      const personalities = await strapi.entityService.findMany("api::personality.personality", {
        filters: personalityFilters,
        limit: Math.floor(maxLimit / 2),
        populate: ["avatar"],
      } as any);

      // Search kiosque editions
      const editionFilters = {
        $or: [
          { number: { $containsi: searchTerm } },
          { publication: { $containsi: searchTerm } },
        ],
      };

      const editions = await strapi.entityService.findMany("api::kiosque-edition.kiosque-edition", {
        filters: editionFilters,
        limit: Math.floor(maxLimit / 2),
        populate: ["cover"],
      } as any);

      ctx.body = {
        articles: articles || [],
        jobs: jobs || [],
        personalities: personalities || [],
        editions: editions || [],
        query: searchTerm,
      };
    } catch (error) {
      strapi.log.error("[search] Error:", error);
      ctx.throw(500, "Search failed");
    }
  },
});
