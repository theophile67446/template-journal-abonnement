import { factories } from '@strapi/strapi';
import { linearizeEditionPdf } from '../../../utils/pdf-linearize-lifecycle';
import { isQpdfAvailable } from '../../../utils/pdf-linearize';

function isAuthorizedAdminRequest(ctx: any): boolean {
  const token = process.env.STRAPI_API_TOKEN;
  if (!token) return false;
  const header = ctx.request.headers.authorization;
  if (typeof header !== 'string') return false;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return Boolean(match && match[1] === token);
}

export default factories.createCoreController('api::edition.edition' as any, ({ strapi }) => ({
    async incrementView(ctx: any) {
        const accountId = ctx.request.headers['x-account-id'];
        const accountType = ctx.request.headers['x-account-type'];

        if (!accountId || accountType !== 'subscriber') {
            ctx.status = 401;
            ctx.body = { ok: false, error: 'unauthorized' };
            return;
        }

        const { id } = ctx.params as { id: string };
        if (!id) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'missing_id' };
            return;
        }

        try {
            const edition: any = await (strapi.documents('api::edition.edition' as any) as any).findOne({
                documentId: id,
            });

            if (!edition) {
                ctx.status = 404;
                ctx.body = { ok: false, error: 'not_found' };
                return;
            }

            const currentViews = Number(edition.views) || 0;
            const updated: any = await (strapi.documents('api::edition.edition' as any) as any).update({
                documentId: id,
                data: { views: currentViews + 1 },
            });

            ctx.body = { ok: true, views: updated?.views ?? currentViews + 1 };
        } catch (error: any) {
            strapi.log.error(`[edition.incrementView] ${error?.message || error}`);
            ctx.status = 500;
            ctx.body = { ok: false, error: 'server_error' };
        }
    },

    async linearizePdf(ctx: any) {
        if (!isAuthorizedAdminRequest(ctx)) {
            ctx.status = 401;
            ctx.body = { ok: false, error: 'unauthorized' };
            return;
        }

        const { id } = ctx.params as { id: string };
        if (!id) {
            ctx.status = 400;
            ctx.body = { ok: false, error: 'missing_id' };
            return;
        }

        try {
            const qpdfOk = await isQpdfAvailable();
            if (!qpdfOk) {
                ctx.status = 503;
                ctx.body = { ok: false, error: 'qpdf_unavailable' };
                return;
            }

            const result = await linearizeEditionPdf(strapi, id);
            ctx.body = {
                ok: true,
                editionId: id,
                fileId: result.fileId,
                linearized: result.linearized,
                message: result.linearized
                    ? 'PDF linearisé (Fast Web View).'
                    : 'PDF déjà linearisé ou inchangé.',
            };
        } catch (error: any) {
            strapi.log.error(`[edition.linearizePdf] ${error?.message || error}`);
            ctx.status = 500;
            ctx.body = {
                ok: false,
                error: error instanceof Error ? error.message : 'linearize_failed',
            };
        }
    },

    async linearizeAllPdfs(ctx: any) {
        if (!isAuthorizedAdminRequest(ctx)) {
            ctx.status = 401;
            ctx.body = { ok: false, error: 'unauthorized' };
            return;
        }

        try {
            const qpdfOk = await isQpdfAvailable();
            if (!qpdfOk) {
                ctx.status = 503;
                ctx.body = { ok: false, error: 'qpdf_unavailable' };
                return;
            }

            const editions: any[] = await (strapi.documents('api::edition.edition' as any) as any).findMany({
                filters: { deletedAt: { $null: true } },
                fields: ['documentId'],
                limit: -1,
            });

            const results: Array<{ editionId: string; linearized: boolean; error?: string }> = [];

            for (const edition of editions) {
                const editionId = String(edition?.documentId ?? '');
                if (!editionId) continue;

                try {
                    const result = await linearizeEditionPdf(strapi, editionId);
                    results.push({ editionId, linearized: result.linearized });
                } catch (error: any) {
                    results.push({
                        editionId,
                        linearized: false,
                        error: error instanceof Error ? error.message : 'error',
                    });
                }
            }

            ctx.body = {
                ok: true,
                count: results.length,
                linearized: results.filter((r) => r.linearized).length,
                results,
            };
        } catch (error: any) {
            strapi.log.error(`[edition.linearizeAllPdfs] ${error?.message || error}`);
            ctx.status = 500;
            ctx.body = { ok: false, error: 'linearize_batch_failed' };
        }
    },
}));

