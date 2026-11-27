import type { Core } from '@strapi/strapi';
import {
  activateCampaignByDocumentId,
  cancelCampaignByDocumentId,
} from '../services/lifecycle-runner';

function checkApiToken(ctx: any): boolean {
  const expected = process.env.STRAPI_API_TOKEN;
  if (!expected) return false;
  const auth = String(ctx.request.headers['authorization'] ?? '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  // Accepte le token API exact configuré pour ce Strapi
  return token === expected;
}

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async campaignActivate(ctx: any) {
    if (!checkApiToken(ctx)) {
      ctx.status = 401;
      ctx.body = { error: 'Missing or invalid credentials' };
      return;
    }
    const { documentId } = ctx.params;
    try {
      const result = await activateCampaignByDocumentId(strapi, documentId);
      ctx.status = 200;
      ctx.body = result;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur activation campagne';
      ctx.status = 400;
      ctx.body = { error: message };
    }
  },

  async campaignCancel(ctx: any) {
    if (!checkApiToken(ctx)) {
      ctx.status = 401;
      ctx.body = { error: 'Missing or invalid credentials' };
      return;
    }
    const { documentId } = ctx.params;
    try {
      const result = await cancelCampaignByDocumentId(strapi, documentId);
      ctx.status = 200;
      ctx.body = result;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur annulation campagne';
      ctx.status = 400;
      ctx.body = { error: message };
    }
  },
});
