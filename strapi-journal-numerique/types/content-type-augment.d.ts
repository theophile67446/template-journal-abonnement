/**
 * Stubs pour content-types ajoutés après la dernière génération Strapi.
 * À regénérer via `npx strapi ts:generate-types` quand l'environnement le permet.
 */
import type { Schema, Struct } from '@strapi/strapi';

type StubCollection = Struct.CollectionTypeSchema & {
  collectionName: string;
  info: {
    displayName: string;
    pluralName: string;
    singularName: string;
  };
  options: { draftAndPublish: false };
  attributes: {
    createdAt: Schema.Attribute.DateTime;
    updatedAt: Schema.Attribute.DateTime;
  };
};

declare module '@strapi/strapi' {
  export module Public {
    export interface ContentTypeSchemas {
      'api::breaking-news-audit-log.breaking-news-audit-log': StubCollection;
      'api::sponsored-analytics-daily.sponsored-analytics-daily': StubCollection;
      'api::sponsored-analytics-event.sponsored-analytics-event': StubCollection;
      'api::sponsored-campaign.sponsored-campaign': StubCollection;
      'api::sponsored-lifecycle-log.sponsored-lifecycle-log': StubCollection;
      'api::sponsored-reboost.sponsored-reboost': StubCollection;
      'api::newsletter-campaign.newsletter-campaign': StubCollection;
      'api::newsletter-template.newsletter-template': StubCollection;
      'api::newsletter-topic.newsletter-topic': StubCollection;
      'api::newsletter-setting.newsletter-setting': StubCollection;
    }
  }
}

export {};
