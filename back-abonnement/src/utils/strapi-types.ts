import type { Core } from '@strapi/strapi';

/**
 * Helper function to bypass Strapi v5 ContentType strict typing
 * Allows using string UIDs directly without type errors
 */
export function getDocuments(strapi: Core.Strapi, uid: string): any {
  return (strapi as any).documents(uid);
}
