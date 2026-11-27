import type { Core } from '@strapi/strapi';
import { dispatchEmailRaw } from '../../../utils/mailer';
import { ABONNEMENT_ADMIN_LEADS_URL } from '../../../config/sopecam-leads';

export type SubscriptionLeadRecord = {
  documentId: string;
  fullName: string;
  email: string;
  phone: string;
  productCode: string;
  productLabel: string;
  productCategory: string;
  priceLabel?: string | null;
  submittedAt?: string | null;
};

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const CATEGORY_LABELS: Record<string, string> = {
  pub_meta: 'Publicité Meta',
  abonnement: 'Abonnement numérique',
  prestation: 'Prestation',
  offre_speciale: 'Offre spéciale',
};

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(value?: string | null): string {
  if (!value) return new Date().toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? value
    : d.toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' });
}

function formatDateShort(value?: string | null): string {
  if (!value) return new Date().toLocaleDateString('fr-FR');
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString('fr-FR');
}

function refNumber(documentId: string): string {
  return `CT-${documentId.slice(0, 8).toUpperCase()}`;
}

async function getLeadNotifyEmails(strapi: Core.Strapi): Promise<string[]> {
  try {
    const settings = await (strapi.documents('api::platform-setting.platform-setting' as any) as any).findFirst({
      fields: ['leadNotifyEmails'],
    });
    if (Array.isArray(settings?.leadNotifyEmails) && settings.leadNotifyEmails.length > 0) {
      return settings.leadNotifyEmails.filter((e: unknown) => typeof e === 'string' && e.trim());
    }
  } catch {
    // ignore — fallback to env
  }
  const envEmail = process.env.SOPECAM_LEAD_NOTIFY_EMAIL?.trim();
  return envEmail ? [envEmail] : [];
}

// ─────────────────────────────────────────────────────────────────────────────
// Client confirmation email — facture pro
// ─────────────────────────────────────────────────────────────────────────────

function buildClientInvoiceHtml(lead: SubscriptionLeadRecord): string {
  const ref = refNumber(lead.documentId);
  const firstName = lead.fullName.split(' ')[0] || lead.fullName;
  const categoryLabel = CATEGORY_LABELS[lead.productCategory] ?? lead.productCategory;
  const dateFormatted = formatDate(lead.submittedAt);
  const dateShort = formatDateShort(lead.submittedAt);
  const priceDisplay = lead.priceLabel?.trim() || 'Sur devis';

  // Extract numeric value for TVA block if parseable
  const numericMatch = priceDisplay.replace(/\s/g, '').match(/(\d+)/);
  const numericPrice = numericMatch ? parseInt(numericMatch[1], 10) : null;
  const showTvaBlock = numericPrice !== null && numericPrice > 0 && !priceDisplay.toLowerCase().includes('négocier') && !priceDisplay.toLowerCase().includes('devis');

  const tvaAmount = showTvaBlock ? Math.round(numericPrice * 0.1925) : null;
  const ttcAmount = showTvaBlock && tvaAmount !== null ? numericPrice + tvaAmount : null;

  const tvaRows = showTvaBlock ? `
          <tr>
            <td colspan="2" style="padding:0;"><div style="border-top:1px dashed #e2e8f0;margin:8px 0;"></div></td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#64748b;font-size:13px;">Montant HT</td>
            <td style="padding:6px 0;text-align:right;color:#1e293b;font-size:13px;font-weight:600;">${numericPrice.toLocaleString('fr-FR')} FCFA</td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#64748b;font-size:13px;">TVA (19,25 %)</td>
            <td style="padding:6px 0;text-align:right;color:#1e293b;font-size:13px;">${tvaAmount!.toLocaleString('fr-FR')} FCFA</td>
          </tr>
          <tr>
            <td colspan="2" style="padding:0;"><div style="border-top:2px solid #0f4d34;margin:8px 0;"></div></td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#0f4d34;font-size:15px;font-weight:700;">Total TTC estimé</td>
            <td style="padding:6px 0;text-align:right;color:#0f4d34;font-size:15px;font-weight:800;">${ttcAmount!.toLocaleString('fr-FR')} FCFA</td>
          </tr>` : `
          <tr>
            <td colspan="2" style="padding:0;"><div style="border-top:2px solid #0f4d34;margin:8px 0;"></div></td>
          </tr>
          <tr>
            <td style="padding:6px 0;color:#0f4d34;font-size:15px;font-weight:700;">Tarif indicatif</td>
            <td style="padding:6px 0;text-align:right;color:#0f4d34;font-size:15px;font-weight:800;">${esc(priceDisplay)}</td>
          </tr>`;

  return `<!DOCTYPE html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <meta name="x-apple-disable-message-reformatting"/>
  <title>Confirmation de demande — Cameroon Tribune</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Oxygen,Ubuntu,Cantarell,sans-serif;-webkit-text-size-adjust:100%;">

  <!-- ── Wrapper ── -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:40px 16px;">
    <tr>
      <td align="center">

        <!-- ── Card ── -->
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.10);">

          <!-- ══ HEADER ══ -->
          <tr>
            <td style="background:linear-gradient(135deg,#0d3d29 0%,#0f4d34 60%,#166944 100%);padding:36px 40px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <!-- Logo text -->
                    <div style="font-size:11px;font-weight:700;color:#d9b251;letter-spacing:3px;text-transform:uppercase;margin-bottom:4px;">SOPECAM</div>
                    <div style="font-size:24px;font-weight:800;color:#ffffff;letter-spacing:0.5px;line-height:1.1;">CAMEROON TRIBUNE</div>
                    <div style="font-size:11px;color:rgba(255,255,255,0.55);letter-spacing:2px;text-transform:uppercase;margin-top:4px;">Société de Presse et d'Éditions du Cameroun</div>
                  </td>
                  <td align="right" style="vertical-align:top;">
                    <!-- Status badge -->
                    <div style="display:inline-block;background-color:rgba(217,178,81,0.15);border:1px solid rgba(217,178,81,0.4);border-radius:20px;padding:6px 14px;">
                      <span style="color:#d9b251;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">✓ Demande enregistrée</span>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══ HERO LINE ══ -->
          <tr>
            <td style="background-color:#0f4d34;padding:0 40px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <!-- Ref number -->
                  <td>
                    <div style="font-size:12px;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px;margin-bottom:2px;">Référence</div>
                    <div style="font-size:18px;font-weight:800;color:#ffffff;font-family:Consolas,Monaco,'Courier New',monospace;letter-spacing:2px;">${esc(ref)}</div>
                  </td>
                  <!-- Date -->
                  <td align="right">
                    <div style="font-size:12px;color:rgba(255,255,255,0.5);text-transform:uppercase;letter-spacing:1px;margin-bottom:2px;">Date</div>
                    <div style="font-size:14px;font-weight:600;color:rgba(255,255,255,0.85);">${esc(dateShort)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══ GREETING ══ -->
          <tr>
            <td style="padding:36px 40px 0;">
              <h1 style="margin:0 0 12px;font-size:22px;font-weight:700;color:#0f172a;line-height:1.3;">
                Merci, ${esc(firstName)}&nbsp;!
              </h1>
              <p style="margin:0;font-size:15px;color:#475569;line-height:1.7;">
                Votre demande a bien été enregistrée. Vous trouverez ci-dessous le récapitulatif complet de votre commande. Notre équipe commerciale vous contactera <strong style="color:#0f4d34;">sous 24 à 48h ouvrées</strong> pour finaliser votre souscription.
              </p>
            </td>
          </tr>

          <!-- ══ DIVIDER ══ -->
          <tr>
            <td style="padding:28px 40px 0;">
              <div style="height:1px;background:linear-gradient(90deg,#0f4d34 0%,#d9b251 50%,transparent 100%);"></div>
            </td>
          </tr>

          <!-- ══ SECTION TITLE : OFFRE ══ -->
          <tr>
            <td style="padding:24px 40px 16px;">
              <div style="font-size:11px;font-weight:700;color:#0f4d34;letter-spacing:2px;text-transform:uppercase;">Détail de l'offre</div>
            </td>
          </tr>

          <!-- ══ PRODUCT CARD ══ -->
          <tr>
            <td style="padding:0 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#f0fdf4 0%,#f8fafc 100%);border:1.5px solid #bbf7d0;border-radius:12px;overflow:hidden;">
                <tr>
                  <!-- Left accent bar -->
                  <td width="4" style="background:linear-gradient(180deg,#0f4d34,#166944);border-radius:4px 0 0 4px;"></td>
                  <td style="padding:20px 20px 20px 16px;">
                    <!-- Category chip -->
                    <div style="display:inline-block;background-color:#dcfce7;color:#166534;font-size:11px;font-weight:700;letter-spacing:0.5px;padding:3px 10px;border-radius:20px;margin-bottom:10px;text-transform:uppercase;">${esc(categoryLabel)}</div>
                    <!-- Product label -->
                    <div style="font-size:17px;font-weight:700;color:#0f172a;line-height:1.3;margin-bottom:6px;">${esc(lead.productLabel)}</div>
                    <!-- Product code -->
                    <div style="font-size:11px;color:#94a3b8;font-family:Consolas,Monaco,monospace;letter-spacing:1px;">${esc(lead.productCode)}</div>
                  </td>
                  <td align="right" style="padding:20px 20px 20px 0;vertical-align:top;">
                    <div style="font-size:11px;color:#64748b;text-align:right;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.5px;">Tarif indicatif</div>
                    <div style="font-size:20px;font-weight:800;color:#0f4d34;white-space:nowrap;">${esc(priceDisplay)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══ PRICING SUMMARY ══ -->
          <tr>
            <td style="padding:20px 40px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:10px;padding:0;">
                <tr>
                  <td style="padding:20px 20px 14px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-bottom:12px;" colspan="2">
                          <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1.5px;">Récapitulatif tarifaire</div>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;color:#64748b;font-size:13px;">Produit</td>
                        <td style="padding:6px 0;text-align:right;color:#1e293b;font-size:13px;font-weight:600;">${esc(lead.productLabel)}</td>
                      </tr>
                      <tr>
                        <td style="padding:6px 0;color:#64748b;font-size:13px;">Catégorie</td>
                        <td style="padding:6px 0;text-align:right;color:#1e293b;font-size:13px;">${esc(categoryLabel)}</td>
                      </tr>
                      ${tvaRows}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══ NOTE TVA ══ -->
          ${showTvaBlock ? `
          <tr>
            <td style="padding:10px 40px 0;">
              <p style="margin:0;font-size:11px;color:#94a3b8;line-height:1.5;">
                * Montant TTC estimé basé sur la TVA camerounaise de 19,25 %. Le montant définitif sera confirmé dans le contrat.
              </p>
            </td>
          </tr>` : ''}

          <!-- ══ DIVIDER ══ -->
          <tr>
            <td style="padding:28px 40px 0;">
              <div style="height:1px;background-color:#e2e8f0;"></div>
            </td>
          </tr>

          <!-- ══ SECTION TITLE : CONTACT ══ -->
          <tr>
            <td style="padding:24px 40px 16px;">
              <div style="font-size:11px;font-weight:700;color:#0f4d34;letter-spacing:2px;text-transform:uppercase;">Vos informations</div>
            </td>
          </tr>

          <!-- ══ CONTACT INFO ══ -->
          <tr>
            <td style="padding:0 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
                <tr>
                  <td width="50%" style="padding:16px 20px;border-right:1px solid #e2e8f0;vertical-align:top;">
                    <div style="font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">Nom complet</div>
                    <div style="font-size:14px;font-weight:600;color:#0f172a;">${esc(lead.fullName)}</div>
                  </td>
                  <td width="50%" style="padding:16px 20px;vertical-align:top;">
                    <div style="font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">Téléphone</div>
                    <div style="font-size:14px;font-weight:600;color:#0f172a;">${esc(lead.phone)}</div>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:0 20px;">
                    <div style="height:1px;background-color:#e2e8f0;"></div>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:16px 20px;">
                    <div style="font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">Adresse e-mail</div>
                    <div style="font-size:14px;font-weight:600;color:#0f172a;">${esc(lead.email)}</div>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:0 20px;">
                    <div style="height:1px;background-color:#e2e8f0;"></div>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:16px 20px;">
                    <div style="font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">Date de la demande</div>
                    <div style="font-size:14px;font-weight:600;color:#0f172a;">${esc(dateFormatted)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══ DIVIDER ══ -->
          <tr>
            <td style="padding:28px 40px 0;">
              <div style="height:1px;background-color:#e2e8f0;"></div>
            </td>
          </tr>

          <!-- ══ PROCHAINES ÉTAPES ══ -->
          <tr>
            <td style="padding:24px 40px 16px;">
              <div style="font-size:11px;font-weight:700;color:#0f4d34;letter-spacing:2px;text-transform:uppercase;">Prochaines étapes</div>
            </td>
          </tr>

          <tr>
            <td style="padding:0 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <!-- Step 1 -->
                <tr>
                  <td width="36" style="vertical-align:top;padding:0 12px 20px 0;">
                    <div style="width:32px;height:32px;background-color:#0f4d34;border-radius:50%;text-align:center;line-height:32px;font-size:13px;font-weight:800;color:#ffffff;">1</div>
                  </td>
                  <td style="vertical-align:top;padding-bottom:20px;">
                    <div style="font-size:14px;font-weight:600;color:#0f172a;margin-bottom:2px;">Prise de contact</div>
                    <div style="font-size:13px;color:#64748b;line-height:1.5;">Notre équipe commerciale vous appellera au <strong>${esc(lead.phone)}</strong> dans les 24 à 48h ouvrées.</div>
                  </td>
                </tr>
                <!-- Step 2 -->
                <tr>
                  <td width="36" style="vertical-align:top;padding:0 12px 20px 0;">
                    <div style="width:32px;height:32px;background-color:#d9b251;border-radius:50%;text-align:center;line-height:32px;font-size:13px;font-weight:800;color:#ffffff;">2</div>
                  </td>
                  <td style="vertical-align:top;padding-bottom:20px;">
                    <div style="font-size:14px;font-weight:600;color:#0f172a;margin-bottom:2px;">Validation de l'offre</div>
                    <div style="font-size:13px;color:#64748b;line-height:1.5;">Un devis personnalisé vous sera envoyé pour validation avant signature.</div>
                  </td>
                </tr>
                <!-- Step 3 -->
                <tr>
                  <td width="36" style="vertical-align:top;padding:0 12px 0 0;">
                    <div style="width:32px;height:32px;background-color:#0f4d34;border-radius:50%;text-align:center;line-height:32px;font-size:13px;font-weight:800;color:#d9b251;">3</div>
                  </td>
                  <td style="vertical-align:top;">
                    <div style="font-size:14px;font-weight:600;color:#0f172a;margin-bottom:2px;">Activation</div>
                    <div style="font-size:13px;color:#64748b;line-height:1.5;">Votre accès ou votre campagne sera activé(e) dès réception du paiement.</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══ DIVIDER ══ -->
          <tr>
            <td style="padding:28px 40px 0;">
              <div style="height:1px;background-color:#e2e8f0;"></div>
            </td>
          </tr>

          <!-- ══ CONTACT SUPPORT ══ -->
          <tr>
            <td style="padding:24px 40px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#fff8e1,#fefce8);border:1px solid #fde68a;border-radius:12px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <div style="font-size:13px;font-weight:700;color:#92400e;margin-bottom:10px;">Une question ? Contactez-nous</div>
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:3px 0;font-size:13px;color:#78350f;">
                          📞 &nbsp;<a href="tel:+237699525203" style="color:#78350f;text-decoration:none;font-weight:600;">+237 6 99 52 52 03</a>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:3px 0;font-size:13px;color:#78350f;">
                          ✉️ &nbsp;<a href="mailto:serviceclient@sopecam.cm" style="color:#78350f;text-decoration:none;font-weight:600;">serviceclient@sopecam.cm</a>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:3px 0;font-size:13px;color:#78350f;">
                          📍 &nbsp;<span style="font-weight:500;">Yaoundé, Cameroun — Lun–Ven 8h–17h</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- ══ FOOTER ══ -->
          <tr>
            <td style="background-color:#0f172a;padding:28px 40px;border-radius:0 0 16px 16px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="text-align:center;">
                    <div style="font-size:13px;font-weight:700;color:#d9b251;letter-spacing:1px;margin-bottom:4px;">CAMEROON TRIBUNE</div>
                    <div style="font-size:11px;color:rgba(255,255,255,0.4);margin-bottom:12px;">Société de Presse et d'Éditions du Cameroun</div>
                    <div style="font-size:11px;color:rgba(255,255,255,0.3);line-height:1.7;">
                      Référence demande : <span style="font-family:Consolas,Monaco,monospace;color:rgba(255,255,255,0.5);">${esc(ref)}</span><br/>
                      Cet email est un accusé de réception automatique — ne pas répondre directement.<br/>
                      © ${new Date().getFullYear()} SOPECAM — Tous droits réservés
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
        <!-- ── End card ── -->

      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin notification email
// ─────────────────────────────────────────────────────────────────────────────

function buildAdminNotificationHtml(lead: SubscriptionLeadRecord): string {
  const ref = refNumber(lead.documentId);
  const categoryLabel = CATEGORY_LABELS[lead.productCategory] ?? lead.productCategory;
  const dateFormatted = formatDate(lead.submittedAt);
  const priceDisplay = lead.priceLabel?.trim() || '—';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Nouveau lead SOPECAM</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 16px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#0d3d29,#0f4d34);padding:28px 32px;">
              <div style="font-size:10px;font-weight:700;color:#d9b251;letter-spacing:3px;text-transform:uppercase;margin-bottom:2px;">SOPECAM — ADMIN</div>
              <div style="font-size:18px;font-weight:700;color:#ffffff;">Nouveau lead reçu</div>
            </td>
          </tr>

          <!-- Alert badge -->
          <tr>
            <td style="padding:24px 32px 8px;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:8px;">
                <tr>
                  <td style="padding:12px 16px;">
                    <span style="font-size:13px;font-weight:600;color:#dc2626;">🔔 Nouvelle demande depuis /promote — action requise</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Lead info -->
          <tr>
            <td style="padding:16px 32px 0;">
              <div style="font-size:10px;font-weight:700;color:#0f4d34;letter-spacing:2px;text-transform:uppercase;margin-bottom:12px;">Informations du prospect</div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
                <tr style="background-color:#f8fafc;">
                  <td width="140" style="padding:10px 14px;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">Nom</td>
                  <td style="padding:10px 14px;font-size:14px;color:#0f172a;font-weight:600;">${esc(lead.fullName)}</td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;border-top:1px solid #e2e8f0;">Email</td>
                  <td style="padding:10px 14px;font-size:14px;color:#0f172a;border-top:1px solid #e2e8f0;">
                    <a href="mailto:${esc(lead.email)}" style="color:#0f4d34;font-weight:600;">${esc(lead.email)}</a>
                  </td>
                </tr>
                <tr style="background-color:#f8fafc;">
                  <td style="padding:10px 14px;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;border-top:1px solid #e2e8f0;">Téléphone</td>
                  <td style="padding:10px 14px;font-size:14px;color:#0f172a;border-top:1px solid #e2e8f0;">
                    <a href="tel:${esc(lead.phone)}" style="color:#0f4d34;font-weight:600;">${esc(lead.phone)}</a>
                  </td>
                </tr>
                <tr>
                  <td style="padding:10px 14px;font-size:12px;color:#64748b;font-weight:600;text-transform:uppercase;letter-spacing:0.5px;border-top:1px solid #e2e8f0;">Date</td>
                  <td style="padding:10px 14px;font-size:14px;color:#0f172a;border-top:1px solid #e2e8f0;">${esc(dateFormatted)}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Product info -->
          <tr>
            <td style="padding:20px 32px 0;">
              <div style="font-size:10px;font-weight:700;color:#0f4d34;letter-spacing:2px;text-transform:uppercase;margin-bottom:12px;">Offre demandée</div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,#f0fdf4,#f8fafc);border:1px solid #bbf7d0;border-radius:8px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:11px;font-weight:700;color:#166534;background-color:#dcfce7;padding:3px 10px;border-radius:12px;display:inline-block;margin-bottom:8px;text-transform:uppercase;letter-spacing:0.5px;">${esc(categoryLabel)}</div>
                    <div style="font-size:15px;font-weight:700;color:#0f172a;margin-bottom:4px;">${esc(lead.productLabel)}</div>
                    <div style="font-size:11px;color:#94a3b8;font-family:Consolas,Monaco,monospace;">${esc(lead.productCode)}</div>
                    <div style="margin-top:10px;font-size:16px;font-weight:800;color:#0f4d34;">${esc(priceDisplay)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Reference -->
          <tr>
            <td style="padding:16px 32px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;">
                <tr>
                  <td style="padding:12px 16px;">
                    <span style="font-size:12px;color:#64748b;">Réf. demande : </span>
                    <span style="font-size:13px;font-weight:700;color:#0f172a;font-family:Consolas,Monaco,monospace;">${esc(ref)}</span>
                    &nbsp;&nbsp;
                    <span style="font-size:12px;color:#64748b;">ID : </span>
                    <span style="font-size:12px;color:#64748b;font-family:Consolas,Monaco,monospace;">${esc(lead.documentId)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA -->
          <tr>
            <td style="padding:24px 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background-color:#0f4d34;border-radius:8px;">
                    <a href="${esc(ABONNEMENT_ADMIN_LEADS_URL)}/${esc(lead.documentId)}" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:8px;">
                      Voir la fiche dans l'admin →
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f8fafc;padding:16px 32px;border-top:1px solid #e2e8f0;">
              <p style="margin:0;font-size:11px;color:#94a3b8;text-align:center;">
                Email interne automatique — SOPECAM / Cameroon Tribune © ${new Date().getFullYear()}
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Send functions
// ─────────────────────────────────────────────────────────────────────────────

async function sendClientConfirmation(lead: SubscriptionLeadRecord): Promise<void> {
  const html = buildClientInvoiceHtml(lead);
  const ref = refNumber(lead.documentId);
  await dispatchEmailRaw({
    to: lead.email,
    toName: lead.fullName,
    subject: `Votre demande est enregistrée — Réf. ${ref} | Cameroon Tribune`,
    html,
  });
}

async function sendAdminNotifications(
  strapi: Core.Strapi,
  lead: SubscriptionLeadRecord
): Promise<void> {
  const emails = await getLeadNotifyEmails(strapi);
  if (emails.length === 0) {
    strapi.log.info('[subscription-lead] Aucun email admin configuré (leadNotifyEmails vide).');
    return;
  }
  const html = buildAdminNotificationHtml(lead);
  const ref = refNumber(lead.documentId);
  for (const to of emails) {
    await dispatchEmailRaw({
      to,
      subject: `[Promote] Nouveau lead — ${lead.productLabel} (${ref})`,
      html,
    });
  }
}

/**
 * Envoie la confirmation client (facture) + les notifications admin après création du lead.
 * Les erreurs sont loguées sans rollback ni impact sur la réponse API.
 */
export async function notifyLeadEmails(
  strapi: Core.Strapi,
  lead: SubscriptionLeadRecord
): Promise<void> {
  try {
    await sendClientConfirmation(lead);
  } catch (error) {
    strapi.log.warn(
      `[subscription-lead] email failed (client): ${error instanceof Error ? error.message : String(error)}`
    );
  }

  try {
    await sendAdminNotifications(strapi, lead);
  } catch (error) {
    strapi.log.warn(
      `[subscription-lead] email failed (admin): ${error instanceof Error ? error.message : String(error)}`
    );
  }
}
