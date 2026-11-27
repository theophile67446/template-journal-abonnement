import { factories } from '@strapi/strapi';
import { sendTransactionalEmail, fetchEmailMetrics } from '../../../utils/mailer';

type Provider = 'gmail' | 'mailersend' | 'resend';

async function getActiveProvider(strapi: any): Promise<Provider> {
  try {
    const settings = await strapi.documents('api::platform-setting.platform-setting' as any).findFirst({});
    const p = (settings?.mailProvider || 'gmail') as Provider;
    if (p === 'mailersend' || p === 'resend' || p === 'gmail') return p;
  } catch {
    // ignore
  }
  return 'gmail';
}

function nowIso(): string {
  return new Date().toISOString();
}

function filterRecipients(allSubscribers: any[], audience: string): any[] {
  return (allSubscribers || []).filter((sub: any) => {
    if (!sub.email) return false;
    switch (audience) {
      case 'active':
        return sub.subscriptionStatus === 'actif';
      case 'expired':
        return sub.subscriptionStatus === 'expiré';
      case 'personal':
        return sub.category === 'personnel';
      case 'institutional':
        return ['institution', 'entreprise', 'organisation_internationale'].includes(sub.category);
      default:
        return true;
    }
  });
}

export default factories.createCoreController('api::campaign.campaign' as any, ({ strapi }) => ({
  /**
   * POST /api/campaigns/send/:id
   * Send a campaign to its audience. Creates per-recipient tracking rows
   * with provider message-ids so opens/clicks can be polled later.
   */
  async send(ctx) {
    const { id } = ctx.params as { id: string };
    if (!id) return ctx.badRequest('Missing campaign id');

    const campaign: any = await (strapi.documents('api::campaign.campaign' as any) as any)
      .findOne({ documentId: id });

    if (!campaign) return ctx.notFound('Campaign not found');
    if (campaign.campaignStatus === 'envoyée') {
      return ctx.badRequest('Campaign already sent');
    }

    const audience: string = campaign.audience || 'all';
    const provider = await getActiveProvider(strapi);

    const allSubscribers = await (strapi.documents('api::subscriber.subscriber' as any) as any)
      .findMany({ limit: -1 });

    const recipients = filterRecipients(allSubscribers, audience);

    let successCount = 0;
    let failCount = 0;
    let deliveredCount = 0;
    const batchSize = 5;
    const usedProviders = new Set<string>();

    for (let i = 0; i < recipients.length; i += batchSize) {
      const batch = recipients.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (sub: any) => {
          let result: any = null;
          let errorMessage: string | null = null;
          const sentAt = nowIso();
          try {
            result = await sendTransactionalEmail({
              to: sub.email,
              toName: sub.name,
              subject: campaign.subject || 'Cameroon Tribune',
              heading: campaign.name || 'Communication',
              body: campaign.content || '',
            });
            successCount++;
          } catch (err: any) {
            errorMessage = err?.message || String(err);
            failCount++;
            strapi.log.warn(`[campaign.send] dispatch failed for ${sub.email}: ${errorMessage}`);
          }

          const effectiveProvider: string = result?.provider ?? provider;
          if (!errorMessage) usedProviders.add(effectiveProvider);

          // Gmail SMTP has no delivery webhook: an SMTP-accept is the closest
          // proxy for "delivered" we can ever get. Mark it accordingly so the
          // dashboard shows accurate numbers immediately after send.
          const isGmail = effectiveProvider === 'gmail';
          let recipientStatus: string = 'queued';
          let deliveredAt: string | null = null;

          if (errorMessage) {
            recipientStatus = 'failed';
          } else if (isGmail) {
            recipientStatus = 'delivered';
            deliveredAt = sentAt;
            deliveredCount++;
          } else {
            recipientStatus = 'sent';
          }

          try {
            // Strapi 5 documents API: relations must use { connect: [documentId] } format.
            // Passing a plain string is silently ignored and leaves the relation null,
            // which breaks the filter in recipientsList / refreshMetrics.
            await (strapi.documents('api::campaign-recipient.campaign-recipient' as any) as any).create({
              data: {
                campaign: { connect: [campaign.documentId] },
                subscriberId: String(sub.documentId ?? sub.id ?? ''),
                email: sub.email,
                name: sub.name ?? '',
                provider: effectiveProvider,
                providerMessageId: result?.messageId ?? null,
                recipientStatus,
                errorMessage: errorMessage ?? null,
                sentAt: errorMessage ? null : sentAt,
                deliveredAt,
              },
            });
          } catch (createErr: any) {
            strapi.log.warn(`[campaign.send] failed to create recipient row for ${sub.email}: ${createErr?.message ?? createErr}`);
          }
        }),
      );
    }

    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    // Use the first provider that actually delivered; falls back to settings.
    const effectiveProviderName = usedProviders.size > 0 ? Array.from(usedProviders)[0] : provider;

    try {
      await (strapi.documents('api::campaign.campaign' as any) as any).update({
        documentId: id,
        data: {
          campaignStatus: 'envoyée',
          date: dateStr,
          sentAt: now.toISOString(),
          provider: effectiveProviderName,
          recipients: successCount,
          failed: failCount,
          delivered: deliveredCount,
          opened: 0,
          clicked: 0,
        },
      });
    } catch (updateErr: any) {
      strapi.log.error(`[campaign.send] failed to update campaign ${id}: ${updateErr?.message ?? updateErr}`);
    }

    ctx.body = {
      ok: true,
      provider: effectiveProviderName,
      sent: successCount,
      failed: failCount,
      delivered: deliveredCount,
      total: recipients.length,
    };
  },

  /**
   * GET /api/campaigns/:id/recipients
   * List per-recipient delivery records for a campaign.
   */
  async recipientsList(ctx) {
    const { id } = ctx.params as { id: string };
    if (!id) return ctx.badRequest('Missing campaign id');

    const list = await (strapi.documents('api::campaign-recipient.campaign-recipient' as any) as any).findMany({
      filters: { campaign: { documentId: id } as any },
      limit: -1,
      sort: ['createdAt:desc'],
    });

    ctx.body = { data: list || [] };
  },

  /**
   * POST /api/campaigns/:id/refresh-metrics
   * For each recipient with a providerMessageId, query the provider for
   * the latest delivery / open / click status, then aggregate the totals
   * on the campaign.
   */
  async refreshMetrics(ctx) {
    const { id } = ctx.params as { id: string };
    if (!id) return ctx.badRequest('Missing campaign id');

    const campaign: any = await (strapi.documents('api::campaign.campaign' as any) as any)
      .findOne({ documentId: id });
    if (!campaign) return ctx.notFound('Campaign not found');

    const recipientRows: any[] = await (strapi.documents('api::campaign-recipient.campaign-recipient' as any) as any).findMany({
      filters: { campaign: { documentId: id } as any },
      limit: -1,
    });

    let delivered = 0;
    let opened = 0;
    let clicked = 0;
    let failed = 0;
    let unsupportedProvider = false;

    for (const row of recipientRows) {
      // Failed rows: counted, never queried.
      if (row.recipientStatus === 'failed') {
        failed++;
        continue;
      }

      // If we have no message-id we can't query the provider; rely on what
      // was stored at send time (e.g. Gmail delivered=true upon SMTP accept).
      if (!row.providerMessageId) {
        if (row.deliveredAt || row.recipientStatus === 'delivered') delivered++;
        if (row.openedAt) opened++;
        if (row.clickedAt) clicked++;
        continue;
      }

      const metrics = await fetchEmailMetrics(row.provider, row.providerMessageId);
      if (!metrics.supported) {
        unsupportedProvider = true;
        // Trust what's already stored (Gmail SMTP-accept = delivered).
        if (row.deliveredAt || row.recipientStatus === 'delivered') delivered++;
        if (row.openedAt || row.recipientStatus === 'opened' || row.recipientStatus === 'clicked') opened++;
        if (row.clickedAt || row.recipientStatus === 'clicked') clicked++;
        continue;
      }

      // Providers like Resend return a status string but no event timestamps
      // in their basic email-fetch API. Derive timestamps from what we know:
      // if status says "delivered" but deliveredAt is null, use the stored
      // sentAt (or now) so downstream counts are not zeroed out.
      const resolveAt = (stored: string | null) => stored ?? row.sentAt ?? nowIso();

      const isDelivered = metrics.status === 'delivered' || metrics.status === 'opened' || metrics.status === 'clicked' || !!metrics.deliveredAt;
      const isOpened    = metrics.status === 'opened' || metrics.status === 'clicked' || !!metrics.openedAt;
      const isClicked   = metrics.status === 'clicked' || !!metrics.clickedAt;

      const updateData: any = {
        recipientStatus: metrics.status === 'unknown' ? row.recipientStatus : metrics.status,
        deliveredAt: metrics.deliveredAt ?? (isDelivered ? resolveAt(row.deliveredAt) : row.deliveredAt ?? null),
        openedAt:    metrics.openedAt    ?? (isOpened   ? resolveAt(row.openedAt)    : row.openedAt    ?? null),
        clickedAt:   metrics.clickedAt   ?? (isClicked  ? resolveAt(row.clickedAt)   : row.clickedAt   ?? null),
        lastSyncedAt: nowIso(),
      };
      if (metrics.errorMessage) updateData.errorMessage = metrics.errorMessage;

      try {
        await (strapi.documents('api::campaign-recipient.campaign-recipient' as any) as any).update({
          documentId: row.documentId,
          data: updateData,
        });
      } catch (err: any) {
        strapi.log.warn(`[campaign.refreshMetrics] update failed for ${row.documentId}: ${err?.message ?? err}`);
      }

      // Count based on status OR timestamps — whichever is available.
      if (isClicked) {
        clicked++;
        opened++;
        delivered++;
      } else if (isOpened) {
        opened++;
        delivered++;
      } else if (isDelivered) {
        delivered++;
      }
      if (metrics.status === 'failed') failed++;
    }

    await (strapi.documents('api::campaign.campaign' as any) as any).update({
      documentId: id,
      data: {
        delivered,
        opened,
        clicked,
        failed,
        lastMetricsSyncAt: nowIso(),
      },
    });

    ctx.body = {
      ok: true,
      provider: campaign.provider,
      delivered,
      opened,
      clicked,
      failed,
      total: recipientRows.length,
      unsupportedProvider,
    };
  },
}));
