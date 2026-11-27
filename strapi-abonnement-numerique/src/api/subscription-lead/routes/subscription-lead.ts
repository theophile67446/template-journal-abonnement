import { factories } from '@strapi/strapi';

// Public create is disabled via Users & Permissions — submissions use POST /subscription-leads/submit (custom route).
export default factories.createCoreRouter('api::subscription-lead.subscription-lead' as any);
