'use strict';

/**
 * Données de seed Cameroon Tribune (migrées depuis la maquette cameroon-tribune).
 * Chaque module dans ./data/ correspond à un content-type Strapi.
 *
 * Usage: npm run seed
 */

module.exports = {
  rubrics: require('./data/rubrics'),
  categories: require('./data/categories'),
  authors: require('./data/authors'),
  articles: require('./data/articles'),
  articleImages: require('./data/article-images'),
  breakingNews: require('./data/breaking-news'),
  kiosqueEditions: require('./data/kiosque-editions'),
  subscriptionPlans: require('./data/subscription-plans'),
  promoCodes: require('./data/promo-codes'),
  jobs: require('./data/jobs'),
  personalities: require('./data/personalities'),
  governmentFunctions: require('./data/government-functions'),
  governmentPersonalities: [
    ...require('./data/government-personalities'),
    ...require('./data/government-personalities-historical'),
  ],
  governmentEvents: require('./data/government-events'),
  governmentMandates: require('./data/government-mandates'),
  factChecks: require('./data/fact-checks'),
  tenders: require('./data/tenders'),
  legalNoticeTypes: require('./data/legal-notice-types'),
  legalNotices: require('./data/legal-notices'),
  multimediaItems: require('./data/multimedia-items'),
  adPackages: require('./data/ad-packages'),
  advertisers: require('./data/advertisers'),
  adReservations: require('./data/ad-reservations'),
  sponsoredCampaigns: require('./data/sponsored-campaigns'),
  institutionalPages: require('./data/institutional-pages'),
  global: require('./data/global'),
};
