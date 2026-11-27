import nodemailer from 'nodemailer';
import { MailerSend, EmailParams, Sender, Recipient } from 'mailersend';
import { Resend } from 'resend';

export interface WelcomeEmailParams {
  to: string;
  subscriberName: string;
  loginUrl: string;
  readingUrl: string;
  defaultPassword?: string;
  subscription?: {
    offerName: string;
    duration: string;
    price: number;
    startDate: string;
    endDate: string;
  };
}

export interface TransactionalEmailParams {
  to: string;
  toName?: string;
  subject: string;
  heading: string;
  body: string;
  cta?: {
    label: string;
    url: string;
  };
}

export interface PasswordResetEmailParams {
  to: string;
  subscriberName: string;
  resetUrl: string;
}

export interface DefaultPasswordResetEmailParams {
  to: string;
  subscriberName: string;
  temporaryPassword: string;
  setupUrl: string;
}

export interface SelfSignupWelcomeEmailParams {
  to: string;
  subscriberName: string;
  loginUrl: string;
  offersUrl: string;
}

async function getMailConfig(forcedProvider?: 'gmail' | 'mailersend' | 'resend') {
  let settings: any = null;
  try {
    // @ts-ignore
    settings = await strapi.documents('api::platform-setting.platform-setting').findFirst();
  } catch (err) {
    // Ignore error if strapi is not available globally or DB is not ready
  }

  const provider = forcedProvider || settings?.mailProvider || 'gmail';

  if (provider === 'mailersend') {
    const apiKey = settings?.mailersendApiKey?.trim() || process.env.MAILERSEND_API_KEY?.trim();
    const senderEmail = settings?.mailersendSenderEmail?.trim() || process.env.MAILERSEND_SENDER_EMAIL?.trim() || 'noreply@cameroontribune.cm';
    const senderName = settings?.mailersendSenderName?.trim() || process.env.MAILERSEND_SENDER_NAME?.trim() || 'Cameroon Tribune';

    if (!apiKey) {
      throw new Error('Clé API MailerSend manquante (ni en base de données, ni en variable d\'environnement).');
    }

    const mailerSend = new MailerSend({ apiKey });
    return {
      provider: 'mailersend' as const,
      mailerSend,
      senderEmail,
      senderName,
    };
  }

  if (provider === 'resend') {
    const apiKey = settings?.resendApiKey?.trim() || process.env.RESEND_API_KEY?.trim();
    const senderEmail = settings?.resendSenderEmail?.trim() || process.env.RESEND_SENDER_EMAIL?.trim() || 'noreply@resend.dev';
    const senderName = settings?.resendSenderName?.trim() || process.env.RESEND_SENDER_NAME?.trim() || 'Cameroon Tribune';

    if (!apiKey) {
      throw new Error('Clé API Resend manquante (ni en base de données, ni en variable d\'environnement).');
    }

    const resend = new Resend(apiKey);
    return {
      provider: 'resend' as const,
      resend,
      senderEmail,
      senderName,
    };
  }

  // Gmail (SMTP) configuration with priority to DB
  const smtpEmail = settings?.gmailUser?.trim() || process.env.SMTP_EMAIL?.trim();
  const smtpPassword = settings?.gmailPassword?.trim() || process.env.SMTP_PASSWORD?.replace(/\s+/g, '');

  if (!smtpEmail || !smtpPassword) {
    throw new Error('Identifiants Gmail manquants dans la configuration ou les variables d\'environnement.');
  }

  return {
    provider: 'gmail' as const,
    smtpEmail,
    transporter: nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: smtpEmail,
        pass: smtpPassword,
      },
    }),
  };
}

export interface EmailDispatchResult {
  provider: 'gmail' | 'mailersend' | 'resend';
  messageId: string | null;
}

/**
 * Low-level dispatcher — exported for custom HTML emails (e.g. lead invoice).
 * Uses the platform-setting mail provider automatically.
 */
export async function dispatchEmailRaw(options: { to: string; toName?: string; subject: string; html: string; provider?: 'gmail' | 'mailersend' | 'resend' }): Promise<EmailDispatchResult> {
  return dispatchEmail(options);
}

async function dispatchEmail(options: { to: string; toName?: string; subject: string; html: string; provider?: 'gmail' | 'mailersend' | 'resend' }): Promise<EmailDispatchResult> {
  const config = await getMailConfig(options.provider);

  if (config.provider === 'mailersend') {
    const sentFrom = new Sender(config.senderEmail, config.senderName);
    const recipients = [
      new Recipient(options.to, options.toName || "Abonné Cameroon Tribune")
    ];

    const emailParams = new EmailParams()
      .setFrom(sentFrom)
      .setTo(recipients)
      .setSubject(options.subject)
      .setHtml(options.html);

    try {
      const resp: any = await config.mailerSend.email.send(emailParams);
      const headerVal = resp?.headers?.['x-message-id'] ?? resp?.headers?.get?.('x-message-id') ?? null;
      const bodyId = resp?.body?.message_id ?? null;
      return { provider: 'mailersend', messageId: headerVal || bodyId || null };
    } catch (error: any) {
      const errorMsg = error?.body?.message || error.message || 'Erreur inconnue';
      throw new Error(`Erreur API MailerSend: ${errorMsg}`);
    }
  } else if (config.provider === 'resend') {
    try {
      const { data, error } = await config.resend.emails.send({
        from: config.senderName ? `${config.senderName} <${config.senderEmail}>` : config.senderEmail,
        to: [options.to],
        subject: options.subject,
        html: options.html,
      });

      if (error) {
        throw new Error(error.message);
      }
      return { provider: 'resend', messageId: data?.id ?? null };
    } catch (error: any) {
      throw new Error(`Erreur API Resend: ${error.message || 'Erreur inconnue'}`);
    }
  } else {
    const info = await config.transporter.sendMail({
      from: `"Cameroon Tribune" <${config.smtpEmail}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
    return { provider: 'gmail', messageId: info?.messageId ?? null };
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatEmailBody(body: string) {
  return escapeHtml(body)
    .split(/\n{2,}/)
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;color:#444;font-size:15px;line-height:1.7;">${paragraph.replace(/\n/g, '<br/>')}</p>`
    )
    .join('');
}

export async function sendTransactionalEmail({ to, toName, subject, heading, body, cta, provider }: TransactionalEmailParams & { provider?: 'gmail' | 'mailersend' | 'resend' }): Promise<EmailDispatchResult> {
  const ctaHtml =
    cta && cta.url
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 4px;"><tr><td style="border-radius:8px;background-color:#0f4d34;"><a href="${escapeHtml(cta.url)}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${escapeHtml(cta.label)}</a></td></tr></table><p style="margin:0 0 16px;color:#888;font-size:12px;line-height:1.6;word-break:break-all;">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br/><a href="${escapeHtml(cta.url)}" style="color:#0f4d34;">${escapeHtml(cta.url)}</a></p>`
      : '';
  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f4f3ee;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f3ee;padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="580" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
          <tr>
            <td style="background-color:#0f4d34;padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#d9b251;font-size:22px;font-weight:700;letter-spacing:0.5px;">CAMEROON TRIBUNE</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:2px;text-transform:uppercase;">Plateforme d'Abonnement Numérique</p>
            </td>
          </tr>
          <tr>
            <td style="padding:36px 32px 24px;">
              <h2 style="margin:0 0 16px;color:#1a1a1a;font-size:20px;font-weight:600;">${escapeHtml(heading)}</h2>
              ${formatEmailBody(body)}
              ${ctaHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px;">
              <div style="border-top:1px solid #e8e7e3;"></div>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 28px;text-align:center;">
              <p style="margin:0 0 4px;color:#aaa;font-size:12px;">© ${new Date().getFullYear()} Cameroon Tribune — Société de Presse et d'Éditions du Cameroun</p>
              <p style="margin:0;color:#aaa;font-size:11px;">Yaoundé, Cameroun</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return dispatchEmail({ to, toName, subject, html, provider });
}

export async function sendPasswordResetEmail({ to, subscriberName, resetUrl }: PasswordResetEmailParams) {
  const firstName = (subscriberName ?? '').split(' ')[0] || 'Abonné';

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f4f3ee;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f3ee;padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="580" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
          <tr>
            <td style="background-color:#0f4d34;padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#d9b251;font-size:22px;font-weight:700;letter-spacing:0.5px;">CAMEROON TRIBUNE</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:2px;text-transform:uppercase;">Plateforme d'Abonnement Num\u00e9rique</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 32px 0;text-align:center;">
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px;">
              <h2 style="margin:0 0 16px;color:#1a1a1a;font-size:20px;font-weight:600;text-align:center;">R\u00e9initialisation de votre mot de passe</h2>
              <p style="margin:0 0 16px;color:#444;font-size:15px;line-height:1.7;">
                Bonjour <strong>${escapeHtml(firstName)}</strong>,
              </p>
              <p style="margin:0 0 16px;color:#444;font-size:15px;line-height:1.7;">
                Nous avons re\u00e7u une demande de r\u00e9initialisation de mot de passe pour votre compte Cameroon Tribune. Cliquez sur le bouton ci-dessous pour d\u00e9finir un nouveau mot de passe :
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;">
                <tr>
                  <td align="center">
                    <a href="${escapeHtml(resetUrl)}" target="_blank" style="display:inline-block;background-color:#0f4d34;color:#ffffff;font-size:16px;font-weight:600;padding:14px 36px;border-radius:8px;text-decoration:none;letter-spacing:0.3px;">
                      R\u00e9initialiser mon mot de passe
                    </a>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fff8e1;border-radius:8px;border-left:4px solid #d9b251;margin:20px 0;">
                <tr>
                  <td style="padding:16px 20px;">
                    <p style="margin:0;color:#8a6d00;font-size:13px;line-height:1.6;">
                      <strong>Important :</strong> Ce lien expire dans <strong>1 heure</strong>. Si vous n'avez pas demand\u00e9 cette r\u00e9initialisation, vous pouvez ignorer cet email en toute s\u00e9curit\u00e9.
                    </p>
                  </td>
                </tr>
              </table>
              <p style="margin:16px 0 0;color:#999;font-size:12px;line-height:1.6;text-align:center;">
                Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br/>
                <a href="${escapeHtml(resetUrl)}" style="color:#0f4d34;word-break:break-all;font-size:11px;">${escapeHtml(resetUrl)}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px;">
              <div style="border-top:1px solid #e8e7e3;"></div>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 32px 28px;text-align:center;">
              <p style="margin:0 0 4px;color:#aaa;font-size:12px;">\u00a9 ${new Date().getFullYear()} Cameroon Tribune</p>
              <p style="margin:0;color:#aaa;font-size:11px;">Yaound\u00e9, Cameroun</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  await dispatchEmail({
    to,
    toName: firstName,
    subject: `R\u00e9initialisation de votre mot de passe \u2014 Cameroon Tribune`,
    html,
  });
}

export async function sendDefaultPasswordResetEmail({
  to,
  subscriberName,
  temporaryPassword,
  setupUrl,
}: DefaultPasswordResetEmailParams) {
  const firstName = (subscriberName ?? '').split(' ')[0] || 'Abonné';

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f4f3ee;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f3ee;padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="580" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
          <tr>
            <td style="background-color:#0f4d34;padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#d9b251;font-size:22px;font-weight:700;letter-spacing:0.5px;">CAMEROON TRIBUNE</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:2px;text-transform:uppercase;">Réinitialisation compte abonné</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;">
              <h2 style="margin:0 0 16px;color:#1a1a1a;font-size:20px;font-weight:600;">Bonjour ${escapeHtml(firstName)},</h2>
              <p style="margin:0 0 18px;color:#444;font-size:15px;line-height:1.7;">
                Un administrateur a réinitialisé le mot de passe par défaut associé à votre compte Cameroon Tribune.
                Utilisez la valeur ci-dessous pour valider votre identité, puis créez votre mot de passe personnel.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8f7f2;border-radius:8px;border-left:4px solid #d9b251;margin:20px 0;">
                <tr>
                  <td style="padding:20px 24px;text-align:center;">
                    <p style="margin:0 0 8px;color:#666;font-size:12px;text-transform:uppercase;letter-spacing:1px;font-weight:700;">Nouveau mot de passe par défaut</p>
                    <p style="margin:0;color:#0f4d34;font-size:28px;font-weight:800;letter-spacing:4px;font-family:Consolas,Monaco,monospace;">${escapeHtml(temporaryPassword)}</p>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 24px;color:#666;font-size:13px;line-height:1.6;">
                Ce code est personnel. Ne le partagez pas. Il sera demandé sur la page de création de mot de passe.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${escapeHtml(setupUrl)}" target="_blank" style="display:inline-block;background-color:#0f4d34;color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-size:16px;font-weight:600;">
                      Créer mon mot de passe
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:22px 0 0;color:#888;font-size:12px;line-height:1.6;text-align:center;">
                Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br/>
                <a href="${escapeHtml(setupUrl)}" style="color:#0f4d34;word-break:break-all;font-size:11px;">${escapeHtml(setupUrl)}</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  await dispatchEmail({
    to,
    toName: firstName,
    subject: `Réinitialisation de votre mot de passe — Cameroon Tribune`,
    html,
  });
}

export async function sendWelcomeEmail({ to, subscriberName, loginUrl, readingUrl, defaultPassword, subscription }: WelcomeEmailParams) {
  const firstName = (subscriberName ?? '').split(' ')[0] || 'Abonné';

  const subscriptionBlock = subscription
    ? `
              <!-- Subscription Info -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f7f4;border-radius:8px;border-left:4px solid #0f4d34;margin:20px 0;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 12px;color:#0f4d34;font-size:14px;text-transform:uppercase;letter-spacing:1px;font-weight:700;">
                      Détails de votre abonnement
                    </p>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:4px 0;color:#444;font-size:14px;width:140px;">Formule :</td>
                        <td style="padding:4px 0;color:#1a1a1a;font-size:14px;font-weight:600;">${escapeHtml(subscription.offerName)}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;color:#444;font-size:14px;">Durée :</td>
                        <td style="padding:4px 0;color:#1a1a1a;font-size:14px;font-weight:600;">${escapeHtml(subscription.duration)}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;color:#444;font-size:14px;">Montant :</td>
                        <td style="padding:4px 0;color:#1a1a1a;font-size:14px;font-weight:600;">${subscription.price.toLocaleString('fr-FR')} FCFA</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;color:#444;font-size:14px;">Début :</td>
                        <td style="padding:4px 0;color:#1a1a1a;font-size:14px;font-weight:600;">${escapeHtml(subscription.startDate)}</td>
                      </tr>
                      <tr>
                        <td style="padding:4px 0;color:#444;font-size:14px;">Expiration :</td>
                        <td style="padding:4px 0;color:#1a1a1a;font-size:14px;font-weight:600;">${escapeHtml(subscription.endDate)}</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>`
    : '';

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f4f3ee;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f3ee;padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="580" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background-color:#0f4d34;padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#d9b251;font-size:22px;font-weight:700;letter-spacing:0.5px;">
                CAMEROON TRIBUNE
              </h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:2px;text-transform:uppercase;">
                Plateforme d'Abonnement Numérique
              </p>
            </td>
          </tr>

          <!-- Welcome Badge -->
          <tr>
            <td style="padding:28px 32px 0;text-align:center;">
              <div style="display:inline-block;background-color:#e8f5e9;color:#2e7d32;font-size:13px;font-weight:600;padding:6px 16px;border-radius:20px;letter-spacing:0.3px;">
                Compte créé avec succès
              </div>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:24px 32px 12px;">
              <h2 style="margin:0 0 16px;color:#1a1a1a;font-size:20px;font-weight:600;">
                Bienvenue, ${escapeHtml(firstName)} !
              </h2>
              <p style="margin:0 0 16px;color:#444;font-size:15px;line-height:1.7;">
                Votre compte abonné <strong>Cameroon Tribune</strong> a été créé avec succès par notre équipe.
                Vous pouvez dès maintenant accéder à l'ensemble de nos éditions numériques et profiter de votre abonnement.
              </p>

              ${subscriptionBlock}

              <!-- Setup Password -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8f7f2;border-radius:8px;margin:20px 0;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 12px;color:#666;font-size:13px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">
                      Votre identifiant
                    </p>
                    <p style="margin:0 0 4px;color:#1a1a1a;font-size:15px;">
                      <strong>E-mail :</strong> ${escapeHtml(to)}
                    </p>
                    <p style="margin:12px 0 0;color:#0f4d34;font-size:13px;line-height:1.5;">
                      Pour des raisons de sécurité, vous devez créer votre mot de passe personnel lors de votre première connexion.
                      Le mot de passe par défaut ci-dessous vous sera demandé avant cette étape.
                    </p>
                    ${defaultPassword ? `
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;background-color:#ffffff;border:1px dashed #0f4d34;border-radius:8px;">
                      <tr>
                        <td style="padding:14px 16px;text-align:center;">
                          <p style="margin:0 0 6px;color:#666;font-size:12px;text-transform:uppercase;letter-spacing:1px;font-weight:700;">Mot de passe par défaut</p>
                          <p style="margin:0;color:#0f4d34;font-size:24px;font-weight:800;letter-spacing:3px;font-family:Consolas,Monaco,monospace;">${escapeHtml(defaultPassword)}</p>
                        </td>
                      </tr>
                    </table>` : ''}
                  </td>
                </tr>
              </table>

              <!-- CTA Buttons -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0;">
                <tr>
                  <td align="center" style="padding-bottom:12px;">
                    <a href="${loginUrl}" target="_blank"
                       style="display:inline-block;background-color:#0f4d34;color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-size:16px;font-weight:600;letter-spacing:0.3px;">
                      Créer mon mot de passe
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center">
                    <a href="${readingUrl}" target="_blank"
                       style="display:inline-block;background-color:#d9b251;color:#1a1a1a;text-decoration:none;padding:14px 36px;border-radius:8px;font-size:15px;font-weight:600;letter-spacing:0.3px;">
                      Lire maintenant
                    </a>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fff8e1;border-radius:8px;border-left:4px solid #d9b251;margin:20px 0;">
                <tr>
                  <td style="padding:16px 20px;">
                    <p style="margin:0;color:#8a6d00;font-size:13px;line-height:1.6;">
                      <strong>Important :</strong> Ce lien de configuration expire dans <strong>7 jours</strong>. Passé ce délai, veuillez contacter notre support.
                    </p>
                  </td>
                </tr>
              </table>

              <p style="margin:0;color:#888;font-size:12px;line-height:1.6;text-align:center;">
                Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br/>
                <a href="${loginUrl}" style="color:#0f4d34;word-break:break-all;font-size:11px;">Créer mon mot de passe</a>
              </p>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:0 32px;">
              <div style="border-top:1px solid #e8e7e3;"></div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 32px 28px;text-align:center;">
              <p style="margin:0 0 4px;color:#aaa;font-size:12px;">
                © ${new Date().getFullYear()} Cameroon Tribune — Société de Presse et d'Éditions du Cameroun
              </p>
              <p style="margin:0;color:#aaa;font-size:11px;">
                Yaoundé, Cameroun
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  await dispatchEmail({
    to,
    toName: firstName,
    subject: `Bienvenue sur Cameroon Tribune, ${firstName} — Votre abonnement est actif !`,
    html,
  });
}

export async function sendSelfSignupWelcomeEmail({
  to,
  subscriberName,
  loginUrl,
  offersUrl,
}: SelfSignupWelcomeEmailParams) {
  const firstName = (subscriberName ?? '').split(' ')[0] || 'Abonné';

  const html = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#f4f3ee;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f3ee;padding:32px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="580" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background-color:#0f4d34;padding:28px 32px;text-align:center;">
              <h1 style="margin:0;color:#d9b251;font-size:22px;font-weight:700;letter-spacing:0.5px;">
                CAMEROON TRIBUNE
              </h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,0.7);font-size:12px;letter-spacing:2px;text-transform:uppercase;">
                Plateforme d'Abonnement Numérique
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:28px 32px 0;text-align:center;">
              <div style="display:inline-block;background-color:#e8f5e9;color:#2e7d32;font-size:13px;font-weight:600;padding:6px 16px;border-radius:20px;letter-spacing:0.3px;">
                Compte créé avec succès
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 32px 12px;">
              <h2 style="margin:0 0 16px;color:#1a1a1a;font-size:20px;font-weight:600;">
                Bienvenue, ${escapeHtml(firstName)} !
              </h2>
              <p style="margin:0 0 16px;color:#444;font-size:15px;line-height:1.7;">
                Merci d'avoir créé votre compte sur <strong>Cameroon Tribune</strong>. Votre adresse e-mail
                <strong>${escapeHtml(to)}</strong> a été vérifiée et votre compte est désormais actif.
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fff8e1;border-radius:8px;border-left:4px solid #d9b251;margin:20px 0;">
                <tr>
                  <td style="padding:18px 22px;">
                    <p style="margin:0 0 8px;color:#8a6d00;font-size:14px;font-weight:700;">
                      Activez votre lecture en souscrivant un abonnement
                    </p>
                    <p style="margin:0;color:#5b4900;font-size:13px;line-height:1.6;">
                      Pour accéder à l'ensemble des éditions numériques du quotidien et au magazine Nyanga,
                      choisissez la formule qui vous correspond. Vous pourrez payer en ligne via Mobile Money
                      ou carte bancaire en quelques minutes.
                    </p>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0;">
                <tr>
                  <td align="center" style="padding-bottom:12px;">
                    <a href="${offersUrl}" target="_blank"
                       style="display:inline-block;background-color:#0f4d34;color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-size:16px;font-weight:600;letter-spacing:0.3px;">
                      Découvrir les abonnements
                    </a>
                  </td>
                </tr>
                <tr>
                  <td align="center">
                    <a href="${loginUrl}" target="_blank"
                       style="display:inline-block;background-color:#d9b251;color:#1a1a1a;text-decoration:none;padding:12px 30px;border-radius:8px;font-size:14px;font-weight:600;letter-spacing:0.3px;">
                      Me connecter
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:24px 0 0;color:#666;font-size:13px;line-height:1.6;text-align:center;">
                Une question ? Contactez notre équipe — nous sommes là pour vous aider.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:0 32px;">
              <div style="border-top:1px solid #e8e7e3;"></div>
            </td>
          </tr>

          <tr>
            <td style="padding:20px 32px 28px;text-align:center;">
              <p style="margin:0 0 4px;color:#aaa;font-size:12px;">
                © ${new Date().getFullYear()} Cameroon Tribune — Société de Presse et d'Éditions du Cameroun
              </p>
              <p style="margin:0;color:#aaa;font-size:11px;">
                Yaoundé, Cameroun
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  await dispatchEmail({
    to,
    toName: firstName,
    subject: `Bienvenue sur Cameroon Tribune, ${firstName} — Choisissez votre abonnement`,
    html,
  });
}

/* ──────────────────────────────────────────────────────────────────────────
 * PROVIDER METRICS — fetch delivery / open / click status per messageId.
 *
 * Returns one normalized event timeline. When a provider does not expose
 * tracking data (Gmail SMTP), all timestamps remain null and the function
 * returns `{ supported: false }`.
 * ─────────────────────────────────────────────────────────────────────── */

export interface EmailMetricsSnapshot {
  supported: boolean;
  status: 'queued' | 'sent' | 'delivered' | 'opened' | 'clicked' | 'failed' | 'unknown';
  sentAt: string | null;
  deliveredAt: string | null;
  openedAt: string | null;
  clickedAt: string | null;
  errorMessage?: string | null;
}

function emptyMetrics(supported: boolean, status: EmailMetricsSnapshot['status'] = 'unknown'): EmailMetricsSnapshot {
  return {
    supported,
    status,
    sentAt: null,
    deliveredAt: null,
    openedAt: null,
    clickedAt: null,
  };
}

async function fetchResendMetrics(apiKey: string, messageId: string): Promise<EmailMetricsSnapshot> {
  if (!apiKey || !messageId) return emptyMetrics(true);
  try {
    const res = await fetch(`https://api.resend.com/emails/${messageId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) {
      return { ...emptyMetrics(true, 'unknown'), errorMessage: `HTTP ${res.status}` };
    }
    const data: any = await res.json();
    const lastEvent: string | undefined = data?.last_event;
    // Resend's GET /emails/{id} response does NOT include per-event timestamps
    // (no last_event_at / delivered_at fields). We fall back to created_at so
    // downstream counting is not zeroed out when status is known.
    const fallbackTs: string | null = data?.last_event_at ?? data?.created_at ?? null;
    const snapshot: EmailMetricsSnapshot = {
      supported: true,
      status: 'sent',
      sentAt: data?.created_at ?? null,
      deliveredAt: null,
      openedAt: null,
      clickedAt: null,
    };
    if (lastEvent === 'delivered') {
      snapshot.status = 'delivered';
      snapshot.deliveredAt = data?.delivered_at ?? fallbackTs;
    } else if (lastEvent === 'opened') {
      snapshot.status = 'opened';
      snapshot.deliveredAt = data?.delivered_at ?? fallbackTs;
      snapshot.openedAt = data?.opened_at ?? fallbackTs;
    } else if (lastEvent === 'clicked') {
      snapshot.status = 'clicked';
      snapshot.deliveredAt = data?.delivered_at ?? fallbackTs;
      snapshot.openedAt = data?.opened_at ?? fallbackTs;
      snapshot.clickedAt = data?.clicked_at ?? fallbackTs;
    } else if (lastEvent === 'bounced' || lastEvent === 'failed' || lastEvent === 'complained') {
      snapshot.status = 'failed';
      snapshot.errorMessage = data?.last_event ?? null;
    }
    return snapshot;
  } catch (err: any) {
    return { ...emptyMetrics(true, 'unknown'), errorMessage: err?.message ?? String(err) };
  }
}

async function fetchMailerSendMetrics(apiKey: string, messageId: string): Promise<EmailMetricsSnapshot> {
  if (!apiKey || !messageId) return emptyMetrics(true);
  try {
    // GET /v1/messages/{id} returns message status + events.
    // The /v1/message-activity/ endpoint does NOT exist in the MailerSend API.
    const res = await fetch(`https://api.mailersend.com/v1/messages/${messageId}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) {
      return { ...emptyMetrics(true, 'unknown'), errorMessage: `HTTP ${res.status}` };
    }
    const data: any = await res.json();
    // GET /v1/messages/{id} — the message object is in data.data.
    // The status array contains chronological events.
    const msgData = data?.data ?? data;
    const events: any[] = Array.isArray(msgData?.status) ? msgData.status : [];
    const snapshot: EmailMetricsSnapshot = emptyMetrics(true, 'sent');
    snapshot.sentAt = msgData?.created_at ?? null;
    // Also check a flat "last_event_type" field present in some API versions.
    const flatStatus = (msgData?.last_event_type || '').toLowerCase();
    for (const evt of events) {
      const t = (evt?.status ?? evt?.type ?? '').toLowerCase();
      const ts = evt?.created_at ?? evt?.timestamp ?? null;
      if ((t === 'sent' || t === 'queued') && !snapshot.sentAt) snapshot.sentAt = ts;
      if (t === 'delivered') {
        snapshot.deliveredAt = ts ?? snapshot.deliveredAt;
        if (snapshot.status === 'sent') snapshot.status = 'delivered';
      }
      if (t === 'opened') {
        snapshot.openedAt = ts ?? snapshot.openedAt;
        if (snapshot.status !== 'clicked') snapshot.status = 'opened';
      }
      if (t === 'clicked') {
        snapshot.clickedAt = ts ?? snapshot.clickedAt;
        snapshot.status = 'clicked';
      }
      if (t === 'soft_bounced' || t === 'hard_bounced' || t === 'spam' || t === 'failed') {
        snapshot.status = 'failed';
        snapshot.errorMessage = evt?.reason ?? evt?.status ?? null;
      }
    }
    // Fallback: if events array is empty, trust the flat status field.
    if (events.length === 0 && flatStatus) {
      if (flatStatus === 'delivered') { snapshot.status = 'delivered'; snapshot.deliveredAt = snapshot.sentAt; }
      else if (flatStatus === 'opened') { snapshot.status = 'opened'; snapshot.deliveredAt = snapshot.sentAt; snapshot.openedAt = snapshot.sentAt; }
      else if (flatStatus === 'clicked') { snapshot.status = 'clicked'; snapshot.deliveredAt = snapshot.sentAt; snapshot.openedAt = snapshot.sentAt; snapshot.clickedAt = snapshot.sentAt; }
      else if (flatStatus === 'soft_bounced' || flatStatus === 'hard_bounced') { snapshot.status = 'failed'; }
    }
    return snapshot;
  } catch (err: any) {
    return { ...emptyMetrics(true, 'unknown'), errorMessage: err?.message ?? String(err) };
  }
}

/**
 * Fetch the latest delivery/engagement status for a single message.
 * Uses platform-setting (or env) credentials for the given provider.
 */
export async function fetchEmailMetrics(
  provider: 'gmail' | 'mailersend' | 'resend' | string | null | undefined,
  messageId: string | null | undefined,
): Promise<EmailMetricsSnapshot> {
  if (!provider || !messageId) return emptyMetrics(false);

  let settings: any = null;
  try {
    // @ts-ignore
    settings = await strapi.documents('api::platform-setting.platform-setting').findFirst();
  } catch {
    // ignore
  }

  if (provider === 'resend') {
    const apiKey = settings?.resendApiKey?.trim() || process.env.RESEND_API_KEY?.trim();
    if (!apiKey) return emptyMetrics(true);
    return fetchResendMetrics(apiKey, messageId);
  }

  if (provider === 'mailersend') {
    const apiKey = settings?.mailersendApiKey?.trim() || process.env.MAILERSEND_API_KEY?.trim();
    if (!apiKey) return emptyMetrics(true);
    return fetchMailerSendMetrics(apiKey, messageId);
  }

  // Gmail SMTP — no metric API.
  return emptyMetrics(false);
}

