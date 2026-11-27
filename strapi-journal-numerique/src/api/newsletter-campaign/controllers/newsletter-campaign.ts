import { factories } from "@strapi/strapi";

const next-journal-numerique_URL = process.env.next-journal-numerique_URL ?? "https://www.cameroon-tribune.cm";

function buildCampaignHtml(
  subject: string,
  bodyHtml: string,
  recipientEmail: string,
  unsubToken?: string
): string {
  const unsubUrl = unsubToken
    ? `${next-journal-numerique_URL}/api/newsletter/unsubscribe?token=${unsubToken}`
    : `${next-journal-numerique_URL}/newsletter`;

  const date = new Date().toLocaleDateString("fr-FR", {
    day: "2-digit", month: "long", year: "numeric",
  });

  const resolved = bodyHtml
    .replace(/\{\{subject\}\}/g, subject)
    .replace(/\{\{recipientEmail\}\}/g, recipientEmail)
    .replace(/\{\{unsubscribeUrl\}\}/g, unsubUrl)
    .replace(/\{\{date\}\}/g, date);

  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head>
<body style="margin:0;padding:0;background-color:#f4f3ee;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f3ee;padding:32px 0;">
<tr><td align="center">
<table role="presentation" width="580" cellpadding="0" cellspacing="0" style="background-color:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,.08);">
  <tr><td style="background-color:#0f4d34;padding:28px 32px;text-align:center;">
    <h1 style="margin:0;color:#d9b251;font-size:22px;font-weight:700;letter-spacing:.5px;">CAMEROON TRIBUNE</h1>
    <p style="margin:4px 0 0;color:rgba(255,255,255,.7);font-size:12px;letter-spacing:2px;text-transform:uppercase;">Newsletter</p>
  </td></tr>
  <tr><td style="padding:32px;">${resolved}</td></tr>
  <tr><td style="padding:0 32px;"><div style="border-top:1px solid #e8e7e3;"></div></td></tr>
  <tr><td style="padding:20px 32px 28px;text-align:center;">
    <p style="margin:0;color:#aaa;font-size:12px;">© ${new Date().getFullYear()} Cameroon Tribune — Société de Presse et d'Éditions du Cameroun</p>
    <p style="margin:4px 0 0;color:#aaa;font-size:11px;">Vous recevez cet email car vous êtes abonné(e) à la newsletter Cameroon Tribune.<br/>
      <a href="${unsubUrl}" style="color:#0f4d34;">Se désabonner</a></p>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

export default factories.createCoreController(
  "api::newsletter-campaign.newsletter-campaign",
  ({ strapi }) => ({

    // POST /api/newsletter-campaigns/test-send
    async testSend(ctx: any) {
      const { to, subject, htmlContent } = ctx.request.body as {
        to?: string; subject?: string; htmlContent?: string;
      };
      if (!to || !subject) return ctx.badRequest("Champs requis : to, subject.");

      const settings = await (strapi as any)
        .service("api::newsletter-setting.newsletter-setting")
        .getSettings();
      if (settings?.isEnabled === false) return ctx.badRequest("Newsletter désactivée globalement.");

      try {
        const bodyHtml = htmlContent?.trim()
          || `<p style="margin:0 0 16px;color:#444;font-size:15px;line-height:1.7;">${subject}</p>`;
        const html = buildCampaignHtml(subject, bodyHtml, to);
        await (strapi as any)
          .service("api::newsletter-setting.newsletter-setting")
          .sendEmail(to, `[TEST] ${subject}`, html);
        return ctx.send({ ok: true, message: `Email de test envoyé à ${to}.` });
      } catch (err: any) {
        return ctx.internalServerError(err?.message ?? "Erreur lors de l'envoi.");
      }
    },

    // POST /api/newsletter-campaigns/:documentId/dispatch
    async dispatch(ctx: any) {
      const { documentId } = ctx.params;

      const campaign = await (strapi as any).db
        .query("api::newsletter-campaign.newsletter-campaign")
        .findOne({ where: { documentId } });

      if (!campaign) return ctx.notFound("Campagne introuvable.");
      if (campaign.status === "sending") {
        return ctx.badRequest("Un envoi est déjà en cours pour cette campagne.");
      }

      const settings = await (strapi as any)
        .service("api::newsletter-setting.newsletter-setting")
        .getSettings();
      if (settings?.isEnabled === false) return ctx.badRequest("Newsletter désactivée globalement.");

      // Mark as sending immediately
      await (strapi as any).db
        .query("api::newsletter-campaign.newsletter-campaign")
        .update({ where: { documentId }, data: { status: "sending" } });

      try {
        const targetTopics: string[] = Array.isArray(campaign.targetTopics)
          ? campaign.targetTopics : [];

        const allSubscribers: {
          email: string;
          topics?: string[] | null;
          unsubscribeToken?: string;
        }[] = await (strapi as any).db
          .query("api::newsletter-subscriber.newsletter-subscriber")
          .findMany({
            where: { isActive: true, isConfirmed: true },
            select: ["email", "topics", "unsubscribeToken"],
          });

        const subscribers = targetTopics.length > 0
          ? allSubscribers.filter((s) =>
              (Array.isArray(s.topics) ? s.topics : []).some((t) =>
                targetTopics.includes(t)
              )
            )
          : allSubscribers;

        if (!subscribers.length) {
          await (strapi as any).db
            .query("api::newsletter-campaign.newsletter-campaign")
            .update({
              where: { documentId },
              data: { status: "sent", sentAt: new Date().toISOString(), recipientCount: 0 },
            });
          return ctx.send({ ok: true, sent: 0, total: 0 });
        }

        const bodyHtml = campaign.htmlContent?.trim()
          || `<p style="margin:0 0 16px;color:#444;font-size:15px;line-height:1.7;"><strong>${campaign.subject}</strong></p>`;

        const results = await Promise.allSettled(
          subscribers.map(async (sub) => {
            const html = buildCampaignHtml(
              campaign.subject, bodyHtml, sub.email, sub.unsubscribeToken
            );
            await (strapi as any)
              .service("api::newsletter-setting.newsletter-setting")
              .sendEmail(sub.email, campaign.subject, html);
          })
        );

        const sent = results.filter((r) => r.status === "fulfilled").length;
        const failed = results.length - sent;

        if (failed > 0) {
          const errors = (results as PromiseRejectedResult[])
            .filter((r) => r.status === "rejected")
            .slice(0, 3)
            .map((r) => r.reason?.message ?? String(r.reason))
            .join("; ");
          strapi.log.warn(`[newsletter] Campaign ${documentId}: ${failed} échec(s): ${errors}`);
        }

        await (strapi as any).db
          .query("api::newsletter-campaign.newsletter-campaign")
          .update({
            where: { documentId },
            data: {
              status: "sent",
              sentAt: new Date().toISOString(),
              recipientCount: sent,
            },
          });

        strapi.log.info(`[newsletter] Campaign "${campaign.title}": ${sent}/${subscribers.length} envoyé(s).`);
        return ctx.send({ ok: true, sent, failed, total: subscribers.length });
      } catch (err: any) {
        strapi.log.error(`[newsletter] dispatch error for ${documentId}: ${err?.message}`);
        await (strapi as any).db
          .query("api::newsletter-campaign.newsletter-campaign")
          .update({ where: { documentId }, data: { status: "draft" } });
        return ctx.internalServerError(err?.message ?? "Erreur lors de l'envoi.");
      }
    },
  })
);
