const next-journal-numerique_URL = process.env.next-journal-numerique_URL ?? "https://www.cameroon-tribune.cm";

function buildArticleEmail(title: string, articleUrl: string, unsubUrl: string): string {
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
  <tr><td style="padding:36px 32px 24px;">
    <p style="margin:0 0 8px;color:#666;font-size:13px;">Nouvel article publié</p>
    <h2 style="margin:0 0 24px;color:#1a1a1a;font-size:20px;line-height:1.4;font-weight:600;">${title}</h2>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px;">
      <tr><td style="border-radius:8px;background-color:#0f4d34;">
        <a href="${articleUrl}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#fff;text-decoration:none;border-radius:8px;">Lire l'article →</a>
      </td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:0 32px;"><div style="border-top:1px solid #e8e7e3;"></div></td></tr>
  <tr><td style="padding:20px 32px 28px;text-align:center;">
    <p style="margin:0;color:#aaa;font-size:12px;">© ${new Date().getFullYear()} Cameroon Tribune — Société de Presse et d'Éditions du Cameroun</p>
    <p style="margin:4px 0 0;color:#aaa;font-size:11px;">Vous recevez cet email car vous êtes abonné(e) à la newsletter.<br/>
      <a href="${unsubUrl}" style="color:#0f4d34;">Se désabonner</a></p>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

async function dispatchNewsletter(article: { title?: string; slug?: string }) {
  try {
    const title = article.title ?? "";
    const slug  = article.slug  ?? "";
    if (!title || !slug) return;

    const settings = await (strapi as any)
      .service("api::newsletter-setting.newsletter-setting")
      .getSettings();

    if (!settings?.isEnabled) return;

    const subscribers: { email: string; unsubscribeToken?: string }[] =
      await (strapi as any).db
        .query("api::newsletter-subscriber.newsletter-subscriber")
        .findMany({
          where: { isActive: true, isConfirmed: true },
          select: ["email", "unsubscribeToken"],
        });

    if (!subscribers.length) return;

    const articleUrl = `${next-journal-numerique_URL}/article/${slug}`;
    const subject    = `[CT] ${title}`;

    await Promise.allSettled(
      subscribers.map(async (sub) => {
        const unsubUrl = sub.unsubscribeToken
          ? `${next-journal-numerique_URL}/api/newsletter/unsubscribe?token=${sub.unsubscribeToken}`
          : `${next-journal-numerique_URL}/newsletter`;
        try {
          const html = buildArticleEmail(title, articleUrl, unsubUrl);
          await (strapi as any)
            .service("api::newsletter-setting.newsletter-setting")
            .sendEmail(sub.email, subject, html);
        } catch (e: any) {
          strapi.log.warn(`[newsletter] Échec envoi → ${sub.email}: ${e?.message}`);
        }
      })
    );

    strapi.log.info(`[newsletter] "${title}" — ${subscribers.length} email(s) envoyé(s).`);
  } catch (e: any) {
    strapi.log.error(`[newsletter] dispatchNewsletter error: ${e?.message}`);
  }
}

export default {
  async afterCreate(event: any) {
    const { result } = event;
    if (result?.publishedAt) await dispatchNewsletter(result);
  },

  async afterUpdate(event: any) {
    const { result, params } = event;
    const newPublishedAt = params?.data?.publishedAt;
    if (newPublishedAt && result?.publishedAt) await dispatchNewsletter(result);
  },
};
