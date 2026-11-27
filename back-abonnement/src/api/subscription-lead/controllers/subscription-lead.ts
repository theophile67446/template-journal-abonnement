import { factories } from '@strapi/strapi';

const uid = 'api::subscription-lead.subscription-lead';

const VALID_STATUSES = ['pending', 'contacted', 'converted', 'rejected'] as const;
type LeadStatus = (typeof VALID_STATUSES)[number];

function resolveClientIp(ctx: {
  request: { ip?: string; headers?: Record<string, unknown> };
}): string {
  const forwarded = ctx.request.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return ctx.request.ip?.trim() || 'unknown';
}

export default factories.createCoreController(uid as any, ({ strapi }) => ({
  // -----------------------------------------------------------------------
  // PUBLIC — POST /subscription-leads/submit
  // -----------------------------------------------------------------------
  async submit(ctx) {
    const payload = ctx.request.body?.data ?? ctx.request.body ?? {};
    const userAgentHeader = ctx.request.headers['user-agent'];
    const userAgent = typeof userAgentHeader === 'string' ? userAgentHeader : undefined;

    const result = await strapi.service(uid as any).submitLead(payload, {
      ip: resolveClientIp(ctx),
      userAgent,
    });

    if (!result.ok) {
      const status = result.error === 'rate_limited' ? 429 : 400;
      ctx.status = status;
      ctx.body = { ok: false, error: result.error, message: result.message };
      return;
    }

    ctx.status = 201;
    ctx.body = { ok: true, referenceId: result.referenceId };
  },

  // -----------------------------------------------------------------------
  // ADMIN — GET /subscription-leads?status=pending&page=1&pageSize=20
  // -----------------------------------------------------------------------
  async adminList(ctx) {
    const { status, page = '1', pageSize = '20', search } = ctx.query as Record<string, string>;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const pageSizeNum = Math.min(100, Math.max(1, parseInt(pageSize, 10) || 20));

    const filters: Record<string, unknown> = {};
    if (status && VALID_STATUSES.includes(status as LeadStatus)) {
      filters.status = { $eq: status };
    }
    if (search?.trim()) {
      filters.$or = [
        { fullName: { $containsi: search.trim() } },
        { email: { $containsi: search.trim() } },
      ];
    }

    const results = await (strapi.documents(uid as any) as any).findMany({
      filters,
      sort: [{ submittedAt: 'desc' }],
      start: (pageNum - 1) * pageSizeNum,
      limit: pageSizeNum,
      fields: [
        'documentId',
        'fullName',
        'email',
        'phone',
        'productCode',
        'productLabel',
        'productCategory',
        'priceLabel',
        'status',
        'source',
        'adminNotes',
        'submittedAt',
      ],
    });

    const total = await (strapi.documents(uid as any) as any).count({ filters });

    ctx.status = 200;
    ctx.body = {
      data: results,
      meta: {
        pagination: {
          page: pageNum,
          pageSize: pageSizeNum,
          total,
          pageCount: Math.ceil(total / pageSizeNum),
        },
      },
    };
  },

  // -----------------------------------------------------------------------
  // ADMIN — GET /subscription-leads/:documentId
  // -----------------------------------------------------------------------
  async adminGetOne(ctx) {
    const { documentId } = ctx.params as { documentId: string };

    const lead = await (strapi.documents(uid as any) as any).findOne({
      documentId,
      fields: [
        'documentId',
        'fullName',
        'email',
        'phone',
        'productCode',
        'productLabel',
        'productCategory',
        'priceLabel',
        'status',
        'source',
        'adminNotes',
        'submittedAt',
      ],
    });

    if (!lead) {
      ctx.status = 404;
      ctx.body = { ok: false, error: 'not_found', message: 'Demande introuvable.' };
      return;
    }

    ctx.status = 200;
    ctx.body = { data: lead };
  },

  // -----------------------------------------------------------------------
  // ADMIN — PATCH /subscription-leads/:documentId/status
  // -----------------------------------------------------------------------
  async adminUpdateStatus(ctx) {
    const { documentId } = ctx.params as { documentId: string };
    const body = ctx.request.body as { status?: unknown; adminNotes?: unknown };

    const status = String(body?.status ?? '').trim() as LeadStatus;
    if (!VALID_STATUSES.includes(status)) {
      ctx.status = 400;
      ctx.body = {
        ok: false,
        error: 'invalid_status',
        message: `Statut invalide. Valeurs acceptées : ${VALID_STATUSES.join(', ')}.`,
      };
      return;
    }

    const existing = await (strapi.documents(uid as any) as any).findOne({
      documentId,
      fields: ['documentId', 'status'],
    });

    if (!existing) {
      ctx.status = 404;
      ctx.body = { ok: false, error: 'not_found', message: 'Demande introuvable.' };
      return;
    }

    const updateData: Record<string, unknown> = { status };
    if (body.adminNotes !== undefined) {
      updateData.adminNotes =
        body.adminNotes === null ? null : String(body.adminNotes).slice(0, 2000);
    }

    const updated = await (strapi.documents(uid as any) as any).update({
      documentId,
      data: updateData,
      fields: ['documentId', 'status', 'adminNotes'],
    });

    ctx.status = 200;
    ctx.body = { ok: true, data: updated };
  },
}));
