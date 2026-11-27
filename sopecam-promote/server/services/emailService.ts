import nodemailer from "nodemailer";

export interface ConfirmationEmailData {
  to: string;
  firstName: string;
  lastName: string;
  reference: string;
  offerType: "subscription" | "advertising";
  offerLabel: string;
  offerDetails: string;
  totalAmount: number;
  paymentMethod: "cash" | "transfer";
  receiptUrl?: string;
}

function formatFCFA(amount: number): string {
  return new Intl.NumberFormat("fr-FR").format(amount) + " FCFA";
}

// Domaine de production pour les assets statiques
const ASSET_BASE = process.env.R2_PUBLIC_URL ?? "";
const LOGO_SOPECAM = `${ASSET_BASE}/manus-storage/logo-sopecam_225bcb3b.png`;
const LOGO_CT      = `${ASSET_BASE}/manus-storage/logo-ct_0537d39f.png`;
const LOGO_CBT     = `${ASSET_BASE}/manus-storage/logo-cbt_6e3f50dd.png`;
const LOGO_INSIDER = `${ASSET_BASE}/manus-storage/logo-insider_3a23d834.png`;
const LOGO_NYANGA  = `${ASSET_BASE}/manus-storage/logo-nyanga_c947eb4a.png`;
const LOGO_WEEKEND = `${ASSET_BASE}/manus-storage/logo-weekend_5a348276.png`;

// Logos des produits par label
const PRODUCT_LOGOS: Record<string, string> = {
  "cameroon tribune": LOGO_CT,
  "ct": LOGO_CT,
  "cameroon business today": LOGO_CBT,
  "cbt": LOGO_CBT,
  "cameroon insider": LOGO_INSIDER,
  "insider": LOGO_INSIDER,
  "nyanga": LOGO_NYANGA,
  "week-end": LOGO_WEEKEND,
  "weekend": LOGO_WEEKEND,
  "wsl": LOGO_WEEKEND,
};

function getProductLogo(offerLabel: string): string | null {
  const key = offerLabel.toLowerCase();
  for (const [k, v] of Object.entries(PRODUCT_LOGOS)) {
    if (key.includes(k)) return v;
  }
  return null;
}

function buildEmailHTML(data: ConfirmationEmailData): string {
  const isSubscription = data.offerType === "subscription";
  const productLogo = isSubscription ? getProductLogo(data.offerLabel) : null;

  const offerIcon = isSubscription
    ? `<span style="display:inline-block;background:#e8f5e9;color:#1b5e20;font-size:11px;font-weight:bold;padding:3px 10px;border-radius:20px;letter-spacing:1px;">ABONNEMENT NUMÉRIQUE</span>`
    : `<span style="display:inline-block;background:#e3f2fd;color:#0d47a1;font-size:11px;font-weight:bold;padding:3px 10px;border-radius:20px;letter-spacing:1px;">ESPACE PUBLICITAIRE</span>`;

  const paymentBadge = data.paymentMethod === "cash"
    ? `<span style="background:#fff8e1;color:#f57f17;font-size:12px;font-weight:bold;padding:4px 12px;border-radius:20px;border:1px solid #ffe082;">💵 Paiement en espèces</span>`
    : `<span style="background:#e8eaf6;color:#283593;font-size:12px;font-weight:bold;padding:4px 12px;border-radius:20px;border:1px solid #c5cae9;">🏦 Virement bancaire</span>`;

  const paymentInstructions = data.paymentMethod === "cash"
    ? `
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="padding:6px 0;vertical-align:top;">
            <span style="color:#2e7d32;font-size:18px;margin-right:8px;">①</span>
          </td>
          <td style="padding:6px 0;font-size:13px;color:#333;line-height:1.5;">
            Présentez-vous au siège de la SOPECAM muni de votre numéro de référence <strong style="color:#1b5e20;">${data.reference}</strong>.
          </td>
        </tr>
        <tr>
          <td style="padding:6px 0;vertical-align:top;">
            <span style="color:#2e7d32;font-size:18px;margin-right:8px;">②</span>
          </td>
          <td style="padding:6px 0;font-size:13px;color:#333;line-height:1.5;">
            Effectuez le règlement en espèces de <strong style="color:#1b5e20;">${formatFCFA(data.totalAmount)}</strong> à la caisse.
          </td>
        </tr>
        <tr>
          <td style="padding:6px 0;vertical-align:top;">
            <span style="color:#2e7d32;font-size:18px;margin-right:8px;">③</span>
          </td>
          <td style="padding:6px 0;font-size:13px;color:#333;line-height:1.5;">
            Récupérez votre reçu officiel et conservez-le précieusement.
          </td>
        </tr>
        <tr>
          <td colspan="2" style="padding-top:10px;font-size:12px;color:#666;">
            📍 <strong>Adresse :</strong> Immeuble SOPECAM, Yaoundé, Cameroun
          </td>
        </tr>
      </table>`
    : `
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="padding:6px 0;vertical-align:top;">
            <span style="color:#2e7d32;font-size:18px;margin-right:8px;">①</span>
          </td>
          <td style="padding:6px 0;font-size:13px;color:#333;line-height:1.5;">
            Effectuez un virement de <strong style="color:#1b5e20;">${formatFCFA(data.totalAmount)}</strong> sur le compte SOPECAM ci-dessous.
          </td>
        </tr>
        <tr>
          <td style="padding:6px 0;vertical-align:top;">
            <span style="color:#2e7d32;font-size:18px;margin-right:8px;">②</span>
          </td>
          <td style="padding:6px 0;font-size:13px;color:#333;line-height:1.5;">
            Indiquez impérativement la référence <strong style="color:#1b5e20;">${data.reference}</strong> dans le libellé du virement.
          </td>
        </tr>
        <tr>
          <td style="padding:6px 0;vertical-align:top;">
            <span style="color:#2e7d32;font-size:18px;margin-right:8px;">③</span>
          </td>
          <td style="padding:6px 0;font-size:13px;color:#333;line-height:1.5;">
            Envoyez le justificatif de virement à <a href="mailto:serviceclient@sopecam.cm" style="color:#1b5e20;font-weight:bold;">serviceclient@sopecam.cm</a>.
          </td>
        </tr>
      </table>
      <!-- Coordonnées bancaires -->
      <div style="background:#fff8e1;border:1px solid #ffe082;border-radius:8px;padding:16px;margin-top:14px;">
        <div style="font-size:11px;font-weight:bold;color:#f57f17;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;">Coordonnées bancaires SOPECAM</div>
        <table width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;">
          <tr>
            <td style="color:#888;padding:3px 0;width:45%;">Banque</td>
            <td style="color:#333;font-weight:bold;">Afriland First Bank Cameroun</td>
          </tr>
          <tr>
            <td style="color:#888;padding:3px 0;">Titulaire</td>
            <td style="color:#333;font-weight:bold;">SOPECAM</td>
          </tr>
          <tr>
            <td style="color:#888;padding:3px 0;">N° de compte</td>
            <td style="color:#333;font-weight:bold;font-family:monospace;">10005 00001 0000000001 62</td>
          </tr>
          <tr>
            <td style="color:#888;padding:3px 0;">Code SWIFT/BIC</td>
            <td style="color:#333;font-weight:bold;font-family:monospace;">CCEICMCX</td>
          </tr>
          <tr>
            <td style="color:#888;padding:3px 0;">Libellé obligatoire</td>
            <td style="color:#1b5e20;font-weight:bold;font-family:monospace;">${data.reference}</td>
          </tr>
        </table>
      </div>`;

  const productLogoBlock = productLogo
    ? `<img src="${productLogo}" alt="${data.offerLabel}" style="max-height:48px;max-width:160px;object-fit:contain;display:block;margin:0 auto 12px auto;" />`
    : "";

  const receiptBlock = data.receiptUrl
    ? `
      <tr>
        <td style="padding:0 32px 24px 32px;text-align:center;">
          <a href="${data.receiptUrl}"
             style="display:inline-block;background:#1b5e20;color:#ffffff;text-decoration:none;
                    padding:13px 32px;border-radius:8px;font-weight:bold;font-size:14px;
                    letter-spacing:0.5px;">
            📄&nbsp;&nbsp;Télécharger mon reçu PDF
          </a>
          <p style="margin:10px 0 0 0;font-size:11px;color:#aaa;">
            Le reçu est disponible pendant 30 jours.
          </p>
        </td>
      </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Confirmation SOPECAM — ${data.reference}</title>
</head>
<body style="margin:0;padding:0;background-color:#f0f2f5;font-family:Arial,Helvetica,sans-serif;">

  <!-- Outer wrapper -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
         style="background-color:#f0f2f5;padding:32px 16px;">
    <tr><td align="center">

      <!-- Card -->
      <table role="presentation" width="600" cellpadding="0" cellspacing="0"
             style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;
                    overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

        <!-- ══ HEADER ══════════════════════════════════════════════════════ -->
        <tr>
          <td style="background:linear-gradient(135deg,#1b5e20 0%,#2e7d32 60%,#388e3c 100%);
                     padding:28px 32px 24px 32px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <!-- Logo SOPECAM -->
                <td style="vertical-align:middle;width:72px;">
                  <img src="${LOGO_SOPECAM}" alt="SOPECAM"
                       style="width:64px;height:64px;object-fit:contain;
                              background:#ffffff;border-radius:10px;padding:6px;
                              display:block;" />
                </td>
                <td style="vertical-align:middle;padding-left:16px;">
                  <div style="color:#ffffff;font-size:22px;font-weight:bold;
                               letter-spacing:1px;line-height:1.1;">SOPECAM</div>
                  <div style="color:#a5d6a7;font-size:11px;margin-top:3px;line-height:1.3;">
                    Société de Presse et d'Éditions du Cameroun
                  </div>
                  <div style="color:#fbc02d;font-size:10px;font-weight:bold;
                               margin-top:6px;letter-spacing:2px;text-transform:uppercase;">
                    ✦ Salon Promote ✦
                  </div>
                </td>
                <td align="right" style="vertical-align:middle;">
                  <div style="background:rgba(255,255,255,0.15);border-radius:8px;
                               padding:8px 14px;text-align:center;">
                    <div style="color:#fbc02d;font-size:10px;font-weight:bold;
                                 letter-spacing:2px;text-transform:uppercase;">Confirmation</div>
                    <div style="color:#ffffff;font-size:11px;margin-top:2px;">de souscription</div>
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Barre décorative tricolore -->
        <tr>
          <td style="padding:0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:#1b5e20;height:4px;width:33%;"></td>
                <td style="background:#fbc02d;height:4px;width:34%;"></td>
                <td style="background:#c62828;height:4px;width:33%;"></td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- ══ GREETING ════════════════════════════════════════════════════ -->
        <tr>
          <td style="padding:32px 32px 20px 32px;">
            <h2 style="margin:0 0 10px 0;color:#1b5e20;font-size:20px;font-weight:bold;">
              Bonjour ${data.firstName} ${data.lastName},
            </h2>
            <p style="margin:0;color:#555;font-size:14px;line-height:1.7;">
              Votre souscription à une offre <strong>SOPECAM</strong> a bien été enregistrée.
              Vous trouverez ci-dessous le récapitulatif complet de votre commande ainsi que
              les instructions pour finaliser votre paiement.
            </p>
          </td>
        </tr>

        <!-- ══ RÉFÉRENCE ════════════════════════════════════════════════════ -->
        <tr>
          <td style="padding:0 32px 24px 32px;">
            <div style="background:linear-gradient(135deg,#1b5e20,#2e7d32);
                         border-radius:12px;padding:20px;text-align:center;">
              <div style="color:#a5d6a7;font-size:10px;font-weight:bold;
                           text-transform:uppercase;letter-spacing:3px;margin-bottom:8px;">
                Numéro de référence
              </div>
              <div style="color:#ffffff;font-size:30px;font-weight:bold;
                           letter-spacing:6px;font-family:monospace;">
                ${data.reference}
              </div>
              <div style="color:#c8e6c9;font-size:11px;margin-top:8px;line-height:1.5;">
                Conservez ce numéro — il sera demandé lors du paiement<br/>et de tout échange avec nos équipes.
              </div>
            </div>
          </td>
        </tr>

        <!-- ══ RÉCAPITULATIF DE L'OFFRE ════════════════════════════════════ -->
        <tr>
          <td style="padding:0 32px 24px 32px;">
            <div style="border:1px solid #e0e0e0;border-radius:12px;overflow:hidden;">

              <!-- Titre section -->
              <div style="background:#f9f9f9;padding:14px 20px;border-bottom:1px solid #e0e0e0;">
                <span style="font-size:11px;font-weight:bold;color:#888;
                              text-transform:uppercase;letter-spacing:1.5px;">
                  Récapitulatif de l'offre
                </span>
              </div>

              <div style="padding:20px;">

                <!-- Logo produit + badge type -->
                <div style="text-align:center;margin-bottom:16px;">
                  ${productLogoBlock}
                  ${offerIcon}
                </div>

                <!-- Tableau récapitulatif -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                       style="font-size:13px;">
                  <tr>
                    <td style="color:#888;padding:8px 0;border-bottom:1px solid #f0f0f0;
                                width:40%;vertical-align:top;">Offre souscrite</td>
                    <td style="color:#222;font-weight:bold;padding:8px 0;
                                border-bottom:1px solid #f0f0f0;text-align:right;">
                      ${data.offerLabel}
                    </td>
                  </tr>
                  <tr>
                    <td style="color:#888;padding:8px 0;border-bottom:1px solid #f0f0f0;
                                vertical-align:top;">Détails</td>
                    <td style="color:#444;padding:8px 0;border-bottom:1px solid #f0f0f0;
                                text-align:right;line-height:1.5;">
                      ${data.offerDetails}
                    </td>
                  </tr>
                  <tr>
                    <td style="color:#888;padding:8px 0;border-bottom:1px solid #f0f0f0;">
                      Mode de paiement
                    </td>
                    <td style="padding:8px 0;border-bottom:1px solid #f0f0f0;text-align:right;">
                      ${paymentBadge}
                    </td>
                  </tr>
                  <tr>
                    <td style="color:#1b5e20;font-size:15px;font-weight:bold;
                                padding:14px 0 4px 0;">
                      Montant total (HT)
                    </td>
                    <td style="color:#1b5e20;font-size:22px;font-weight:bold;
                                text-align:right;padding:14px 0 4px 0;">
                      ${formatFCFA(data.totalAmount)}
                    </td>
                  </tr>
                </table>

              </div>
            </div>
          </td>
        </tr>

        <!-- ══ INSTRUCTIONS DE PAIEMENT ════════════════════════════════════ -->
        <tr>
          <td style="padding:0 32px 24px 32px;">
            <div style="background:#e8f5e9;border:1px solid #c8e6c9;border-radius:12px;padding:20px;">
              <div style="font-size:11px;font-weight:bold;color:#2e7d32;
                           text-transform:uppercase;letter-spacing:1.5px;margin-bottom:14px;">
                📋 Instructions de paiement
              </div>
              ${paymentInstructions}
            </div>
          </td>
        </tr>

        <!-- ══ BOUTON REÇU PDF ══════════════════════════════════════════════ -->
        ${receiptBlock}

        <!-- ══ INFORMATIONS CLIENT ═════════════════════════════════════════ -->
        <tr>
          <td style="padding:0 32px 24px 32px;">
            <div style="border:1px solid #e0e0e0;border-radius:12px;overflow:hidden;">
              <div style="background:#f9f9f9;padding:14px 20px;border-bottom:1px solid #e0e0e0;">
                <span style="font-size:11px;font-weight:bold;color:#888;
                              text-transform:uppercase;letter-spacing:1.5px;">
                  Vos informations
                </span>
              </div>
              <div style="padding:16px 20px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                       style="font-size:13px;">
                  <tr>
                    <td style="color:#888;padding:5px 0;width:40%;">Nom complet</td>
                    <td style="color:#333;font-weight:bold;text-align:right;">
                      ${data.firstName} ${data.lastName}
                    </td>
                  </tr>
                  <tr>
                    <td style="color:#888;padding:5px 0;">Adresse email</td>
                    <td style="color:#333;text-align:right;">${data.to}</td>
                  </tr>
                </table>
              </div>
            </div>
          </td>
        </tr>

        <!-- ══ CONTACT ═════════════════════════════════════════════════════ -->
        <tr>
          <td style="padding:0 32px 28px 32px;">
            <div style="background:#fafafa;border-radius:10px;padding:18px 20px;">
              <div style="font-size:12px;font-weight:bold;color:#555;margin-bottom:10px;">
                Besoin d'aide ? Notre équipe est disponible.
              </div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                     style="font-size:12px;color:#666;">
                <tr>
                  <td style="padding:4px 0;">
                    📞 <a href="tel:+237699525203" style="color:#1b5e20;text-decoration:none;">
                      +237 6 99 52 52 03
                    </a>
                  </td>
                  <td style="padding:4px 0;text-align:right;">
                    ✉️ <a href="mailto:serviceclient@sopecam.cm"
                          style="color:#1b5e20;text-decoration:none;">
                      serviceclient@sopecam.cm
                    </a>
                  </td>
                </tr>
                <tr>
                  <td colspan="2" style="padding:4px 0;">
                    🌐 <a href="https://www.cameroon-tribune.cm"
                          style="color:#1b5e20;text-decoration:none;">
                      www.cameroon-tribune.cm
                    </a>
                  </td>
                </tr>
              </table>
            </div>
          </td>
        </tr>

        <!-- ══ FOOTER ══════════════════════════════════════════════════════ -->
        <tr>
          <td style="padding:0;">
            <!-- Barre tricolore -->
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td style="background:#1b5e20;height:3px;width:33%;"></td>
                <td style="background:#fbc02d;height:3px;width:34%;"></td>
                <td style="background:#c62828;height:3px;width:33%;"></td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="background:#1a1a1a;padding:20px 32px;text-align:center;">
            <!-- Logos produits -->
            <table role="presentation" cellpadding="0" cellspacing="0"
                   style="margin:0 auto 14px auto;">
              <tr>
                <td style="padding:0 6px;">
                  <img src="${LOGO_CT}" alt="Cameroon Tribune"
                       style="height:28px;width:auto;object-fit:contain;
                              background:#fff;border-radius:4px;padding:3px;" />
                </td>
                <td style="padding:0 6px;">
                  <img src="${LOGO_CBT}" alt="CBT"
                       style="height:28px;width:auto;object-fit:contain;
                              background:#fff;border-radius:4px;padding:3px;" />
                </td>
                <td style="padding:0 6px;">
                  <img src="${LOGO_INSIDER}" alt="Cameroon Insider"
                       style="height:28px;width:auto;object-fit:contain;
                              background:#fff;border-radius:4px;padding:3px;" />
                </td>
                <td style="padding:0 6px;">
                  <img src="${LOGO_NYANGA}" alt="Nyanga"
                       style="height:28px;width:auto;object-fit:contain;
                              background:#fff;border-radius:4px;padding:3px;" />
                </td>
                <td style="padding:0 6px;">
                  <img src="${LOGO_WEEKEND}" alt="Week-End"
                       style="height:28px;width:auto;object-fit:contain;
                              background:#fff;border-radius:4px;padding:3px;" />
                </td>
              </tr>
            </table>
            <div style="color:#aaa;font-size:11px;line-height:1.6;">
              © ${new Date().getFullYear()} <strong style="color:#ccc;">SOPECAM</strong>
              — Société de Presse et d'Éditions du Cameroun<br/>
              <span style="color:#666;">Plateforme Salon Promote — Tous droits réservés</span>
            </div>
            <div style="margin-top:10px;font-size:10px;color:#555;line-height:1.5;">
              Cet email a été envoyé automatiquement suite à votre souscription.<br/>
              Ne pas répondre directement à cet email.
            </div>
          </td>
        </tr>

      </table>
      <!-- End card -->

    </td></tr>
  </table>
  <!-- End outer wrapper -->

</body>
</html>`;
}

export async function sendConfirmationEmail(data: ConfirmationEmailData): Promise<void> {
  const smtpHost = process.env.SMTP_HOST ?? "smtp.gmail.com";
  const smtpPort = parseInt(process.env.SMTP_PORT ?? "587");
  const smtpUser = process.env.SMTP_EMAIL;
  const smtpPass = process.env.SMTP_PASSWORD;
  const smtpFrom = process.env.SMTP_EMAIL ?? "noreply@sopecam.cm";

  let transporter: nodemailer.Transporter;

  if (smtpUser && smtpPass) {
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });
  } else {
    // Mode développement : compte Ethereal
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    console.log("[Email] Mode dev — compte Ethereal:", testAccount.user);
  }

  const subject = `Confirmation de souscription SOPECAM — Réf. ${data.reference}`;

  const textFallback = `
Bonjour ${data.firstName} ${data.lastName},

Votre souscription SOPECAM a bien été enregistrée.

──────────────────────────────
RÉCAPITULATIF DE VOTRE OFFRE
──────────────────────────────
Référence     : ${data.reference}
Type          : ${data.offerType === "subscription" ? "Abonnement numérique" : "Espace publicitaire"}
Offre         : ${data.offerLabel}
Détails       : ${data.offerDetails}
Montant total : ${formatFCFA(data.totalAmount)}
Paiement      : ${data.paymentMethod === "cash" ? "Espèces" : "Virement bancaire"}
${data.receiptUrl ? `\nReçu PDF      : ${data.receiptUrl}` : ""}

──────────────────────────────
INSTRUCTIONS DE PAIEMENT
──────────────────────────────
${data.paymentMethod === "cash"
  ? `Présentez-vous au siège SOPECAM avec la référence ${data.reference} et réglez ${formatFCFA(data.totalAmount)} en espèces.`
  : `Effectuez un virement de ${formatFCFA(data.totalAmount)} sur le compte Afriland First Bank (SWIFT: CCEICMCX) en indiquant la référence ${data.reference} dans le libellé.`}

──────────────────────────────
CONTACT
──────────────────────────────
Téléphone : +237 6 99 52 52 03
Email     : serviceclient@sopecam.cm
Web       : www.cameroon-tribune.cm

SOPECAM — Société de Presse et d'Éditions du Cameroun
`.trim();

  const info = await transporter.sendMail({
    from: `"SOPECAM — Salon Promote" <${smtpFrom}>`,
    to: data.to,
    subject,
    html: buildEmailHTML(data),
    text: textFallback,
  });

  console.log("[Email] Confirmation envoyée:", info.messageId);
  if (!smtpHost) {
    console.log("[Email] Aperçu Ethereal:", nodemailer.getTestMessageUrl(info));
  }
}
