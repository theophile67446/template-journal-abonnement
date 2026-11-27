/**
 * Service WhatsApp transactionnel — envoi via Meta Cloud API.
 *
 * Responsabilités :
 * - Lire la configuration WhatsApp depuis platform-setting
 * - Normaliser les numéros au format international
 * - Construire le payload attendu par l'API WhatsApp Cloud
 * - Appeler l'API avec le token d'authentification
 * - Retourner un résultat structuré sans exposer le token
 */

interface WhatsAppComponent {
  type: "header" | "body" | "button";
  /** Obligatoire pour les boutons : "url" ou "quick_reply" */
  sub_type?: "url" | "quick_reply";
  /** Index du bouton (0 pour le premier) */
  index?: string;
  parameters: Array<{ type: "text" | "currency" | "date_time" | "image" | "document" | "video"; text?: string }>;
}

interface WhatsAppSendParams {
  /** Numéro destinataire (format attendu : 2376XXXXXXXX) */
  to: string;
  /** Nom du template WhatsApp approuvé par Meta */
  templateName: string;
  /** Code langue (fr, en) */
  languageCode: string;
  /** Composants du template (header, body, button) */
  components?: WhatsAppComponent[];
}

interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

async function getWhatsAppConfig(): Promise<{
  phoneNumberId: string;
  accessToken: string;
  apiBaseUrl: string;
} | null> {
  try {
    const settings = await (strapi.documents("api::platform-setting.platform-setting" as any) as any).findFirst();
    if (!settings) return null;

    const enabled = settings.whatsappNotificationsEnabled === true;
    if (!enabled) return null;

    const phoneNumberId = settings.whatsappPhoneNumberId as string | undefined;
    const accessToken = settings.whatsappAccessToken as string | undefined;
    const apiBaseUrl = (settings.whatsappApiBaseUrl as string) || "https://graph.facebook.com/v20.0";

    if (!phoneNumberId || !accessToken) return null;

    return { phoneNumberId, accessToken, apiBaseUrl: apiBaseUrl.replace(/\/+$/, "") };
  } catch {
    return null;
  }
}

function normalizePhoneNumber(raw: string): string | null {
  const digits = raw.replace(/[\s+\-().]/g, "");
  if (!/^\d+$/.test(digits)) return null;

  if (digits.startsWith("237") && digits.length >= 12) {
    return digits.slice(0, 12);
  }
  if (digits.startsWith("6") && digits.length >= 9) {
    return "237" + digits.slice(0, 9);
  }
  return null;
}

export async function sendWhatsAppTemplateMessage(
  params: WhatsAppSendParams
): Promise<WhatsAppSendResult> {
  try {
    // 1. Numéro normalisé
    const normalizedTo = normalizePhoneNumber(params.to);
    if (!normalizedTo) {
      return { success: false, error: "Format de numéro invalide" };
    }

    // 2. Configuration WhatsApp
    const config = await getWhatsAppConfig();
    if (!config) {
      return { success: false, error: "WhatsApp non configuré ou désactivé" };
    }

    const url = `${config.apiBaseUrl}/${config.phoneNumberId}/messages`;

    // 3. Construction du payload
    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: normalizedTo,
      type: "template",
      template: {
        name: params.templateName,
        language: { code: params.languageCode || "fr" },
        ...(params.components && params.components.length > 0
          ? { components: params.components }
          : {}),
      },
    };

    // 4. Appel API
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });

    const body = await response.json().catch(() => ({}));

    if (!response.ok) {
      const errorMsg =
        (body as any)?.error?.message ||
        (body as any)?.error?.error_user_msg ||
        `Erreur HTTP ${response.status}`;
      strapi.log.warn(
        `[whatsapp] Envoi échoué vers ${normalizedTo} : ${errorMsg}`
      );
      return { success: false, error: errorMsg };
    }

    const messageId = (body as any)?.messages?.[0]?.id;
    return { success: true, messageId };
  } catch (error: any) {
    const msg =
      error?.name === "TimeoutError" || error?.name === "AbortError"
        ? "Timeout API WhatsApp"
        : error?.message || "Erreur inconnue";
    strapi.log.error(`[whatsapp] Erreur d'envoi : ${msg}`);
    return { success: false, error: msg };
  }
}
