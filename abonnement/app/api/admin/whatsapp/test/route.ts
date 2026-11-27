import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";
import { strapiBaseUrl, strapiHeaders } from "@/lib/admin-strapi-auth";

export const dynamic = "force-dynamic";

function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s+\-().]/g, "");
  if (!/^\d+$/.test(digits)) return null;
  if (digits.startsWith("237") && digits.length >= 12) return digits.slice(0, 12);
  if (digits.startsWith("6") && digits.length >= 9) return "237" + digits.slice(0, 9);
  return null;
}

/**
 * POST /api/admin/whatsapp/test
 * Diagnostics complets + envoi de test WhatsApp via Meta Cloud API.
 * Lit la config depuis Strapi (platform-setting) exactement comme le fait le lifecycle.
 */
export async function POST(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ ok: false, error: "Authentification admin requise." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const rawPhone: string = body.phoneNumber ?? "";

  const diagnostics: Record<string, unknown> = {
    strapiUrl: strapiBaseUrl,
    phone: rawPhone,
  };

  // 1. Lire platform-setting depuis Strapi
  // Le middleware auth-check de Strapi exige X-Account-Id + X-Account-Type pour /api/platform-setting
  let settings: Record<string, unknown> | null = null;
  try {
    const res = await fetch(`${strapiBaseUrl}/api/platform-setting`, {
      headers: {
        ...strapiHeaders(),
        "X-Account-Id": session.userId,
        "X-Account-Type": session.accountType,
      },
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      settings = json?.data ?? null;
    } else {
      diagnostics.strapiStatus = res.status;
      diagnostics.strapiError = `HTTP ${res.status} — ${await res.text().catch(() => "")}`;
    }
  } catch (e: any) {
    diagnostics.strapiError = e?.message ?? "Erreur réseau Strapi";
  }

  if (!settings) {
    return NextResponse.json({
      ok: false,
      step: "platform_settings",
      error: "Impossible de lire les paramètres de la plateforme depuis Strapi.",
      diagnostics,
    });
  }

  // 2. Vérifier la configuration WhatsApp
  const enabled = settings.whatsappNotificationsEnabled === true;
  const phoneNumberId = (settings.whatsappPhoneNumberId as string | undefined) ?? "";
  const accessToken = (settings.whatsappAccessToken as string | undefined) ?? "";
  const apiBaseUrl = ((settings.whatsappApiBaseUrl as string) || "https://graph.facebook.com/v20.0").replace(/\/+$/, "");
  const templateName = (settings.whatsappTemplateNewEdition as string) || "new_edition_highlight";
  const languageCode = (settings.whatsappTemplateLanguage as string) || "fr";
  const notifNewEdition = (settings as any)?.notifications?.newEdition ?? settings.notifNewEdition ?? null;

  diagnostics.whatsappEnabled = enabled;
  diagnostics.phoneNumberId = phoneNumberId ? "[PRESENTE]" : "[VIDE]";
  diagnostics.accessToken = accessToken ? `[PRESENTE len=${accessToken.length}]` : "[VIDE]";
  diagnostics.apiBaseUrl = apiBaseUrl;
  diagnostics.templateName = templateName;
  diagnostics.languageCode = languageCode;
  diagnostics.notifNewEdition = notifNewEdition;

  if (!enabled) {
    return NextResponse.json({
      ok: false,
      step: "config_check",
      error: "WhatsApp désactivé dans les paramètres de la plateforme (whatsappNotificationsEnabled = false).",
      diagnostics,
    });
  }

  if (!phoneNumberId || !accessToken) {
    return NextResponse.json({
      ok: false,
      step: "config_check",
      error: `Configuration Meta incomplète : ${!phoneNumberId ? "phoneNumberId manquant" : "accessToken manquant"}.`,
      diagnostics,
    });
  }

  // 3. Normaliser le numéro destinataire
  if (!rawPhone) {
    return NextResponse.json({
      ok: false,
      step: "phone_validation",
      error: "Numéro de téléphone manquant dans la requête.",
      diagnostics,
    });
  }

  const normalizedPhone = normalizePhone(rawPhone);
  diagnostics.normalizedPhone = normalizedPhone ?? "INVALIDE";

  if (!normalizedPhone) {
    return NextResponse.json({
      ok: false,
      step: "phone_validation",
      error: `Format de numéro invalide : "${rawPhone}". Attendu : 6XXXXXXXX ou +2376XXXXXXXX`,
      diagnostics,
    });
  }

  // 4. Appel Meta Cloud API
  const metaUrl = `${apiBaseUrl}/${phoneNumberId}/messages`;
  diagnostics.metaUrl = metaUrl;

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizedPhone,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: "Admin Test" },
            { type: "text", text: "Cameroon Tribune" },
            { type: "text", text: "Édition de test" },
            { type: "text", text: new Date().toLocaleDateString("fr-FR") },
          ],
        },
        {
          type: "button",
          sub_type: "url",
          index: "0",
          parameters: [
            { type: "text", text: "/espace-abonne/kiosque" },
          ],
        },
      ],
    },
  };

  let metaResponse: Record<string, unknown> | null = null;
  let metaStatus = 0;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const metaRes = await fetch(metaUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));

    metaStatus = metaRes.status;
    diagnostics.metaHttpStatus = metaStatus;
    metaResponse = await metaRes.json().catch(() => ({}));
    diagnostics.metaResponse = metaResponse;

    if (!metaRes.ok) {
      const errorMsg =
        (metaResponse as any)?.error?.message ||
        (metaResponse as any)?.error?.error_user_msg ||
        `Erreur HTTP ${metaStatus}`;
      return NextResponse.json({
        ok: false,
        step: "meta_api",
        error: errorMsg,
        diagnostics,
      });
    }

    const messageId = (metaResponse as any)?.messages?.[0]?.id;
    return NextResponse.json({
      ok: true,
      messageId,
      to: normalizedPhone,
      template: templateName,
      diagnostics,
    });
  } catch (e: any) {
    const msg = e?.name === "AbortError" ? "Timeout Meta API (>15s)" : e?.message ?? "Erreur inconnue";
    diagnostics.metaError = msg;
    return NextResponse.json({
      ok: false,
      step: "meta_api",
      error: msg,
      diagnostics,
    });
  }
}

/**
 * GET /api/admin/whatsapp/test
 * Retourne uniquement les diagnostics de configuration (sans envoi).
 */
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ ok: false, error: "Authentification admin requise." }, { status: 401 });
  }

  const diagnostics: Record<string, unknown> = { strapiUrl: strapiBaseUrl };

  try {
    const res = await fetch(`${strapiBaseUrl}/api/platform-setting`, {
      headers: {
        ...strapiHeaders(),
        "X-Account-Id": session.userId,
        "X-Account-Type": session.accountType,
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ ok: false, error: `Strapi HTTP ${res.status}`, diagnostics });
    }
    const json = await res.json();
    const s = json?.data ?? {};
    return NextResponse.json({
      ok: true,
      diagnostics: {
        ...diagnostics,
        whatsappEnabled: s.whatsappNotificationsEnabled ?? false,
        phoneNumberId: s.whatsappPhoneNumberId ? "[PRESENTE]" : "[VIDE]",
        accessToken: s.whatsappAccessToken ? `[PRESENTE len=${String(s.whatsappAccessToken).length}]` : "[VIDE]",
        apiBaseUrl: s.whatsappApiBaseUrl || "https://graph.facebook.com/v20.0",
        templateName: s.whatsappTemplateNewEdition || "new_edition_highlight",
        languageCode: s.whatsappTemplateLanguage || "fr",
        notifNewEdition: s?.notifications?.newEdition ?? s.notifNewEdition ?? null,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message, diagnostics });
  }
}
