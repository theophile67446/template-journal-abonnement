import "server-only";

import { resolveOpenAiKey, resolveXaiKey } from "@/lib/ai-keys";
import { buildStrapiHeaders, strapiBaseUrl } from "@/lib/reader-strapi";

export type AiRuntimeStatus = {
  /** Interrupteur admin (recherche sémantique). */
  searchEnabled: boolean;
  /** Clé API détectée sur le serveur Next.js. */
  apiKeyConfigured: boolean;
  provider: "openai" | "xai" | null;
  /** Peut tenter un reclassement IA (enabled + clé). */
  searchActive: boolean;
  /** Message lisible pour l'interface. */
  message: string;
  /** Code machine pour l'UI. */
  code:
    | "ok"
    | "disabled"
    | "not_configured"
    | "inactive";
};

async function detectProvider(): Promise<"openai" | "xai" | null> {
  if (await resolveXaiKey()) return "xai";
  if (await resolveOpenAiKey()) return "openai";
  return null;
}

async function fetchEditionAiSearchEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${strapiBaseUrl}/api/platform-setting`, {
      headers: buildStrapiHeaders(),
      cache: "no-store",
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { data?: Record<string, unknown> };
    const data = json?.data;
    if (!data) return false;
    if (data.editionAiSearchEnabled === true) return true;
    if (data.editionAiSearchEnabled === false) return false;
    return false;
  } catch {
    return false;
  }
}

export async function getAiSearchRuntimeStatus(): Promise<AiRuntimeStatus> {
  const searchEnabled = await fetchEditionAiSearchEnabled();
  const provider = await detectProvider();
  const apiKeyConfigured = provider !== null;

  if (!searchEnabled) {
    return {
      searchEnabled: false,
      apiKeyConfigured,
      provider,
      searchActive: false,
      code: "disabled",
      message:
        "La recherche IA est désactivée dans les paramètres plateforme (administration). La recherche par mots-clés reste disponible.",
    };
  }

  if (!apiKeyConfigured) {
    return {
      searchEnabled: true,
      apiKeyConfigured: false,
      provider: null,
      searchActive: false,
      code: "not_configured",
      message:
        "Recherche IA activée mais aucune clé API OpenAI/xAI. Enregistrez-la dans Administration → Paramètres → API (onglet API), ou définissez OPENAI_API_KEY / XAI_API_KEY sur le serveur.",
    };
  }

  return {
    searchEnabled: true,
    apiKeyConfigured: true,
    provider,
    searchActive: true,
    code: "ok",
    message:
      provider === "xai"
        ? "Recherche IA active (xAI)."
        : "Recherche IA active (OpenAI).",
  };
}

/** Interprète une erreur HTTP IA (quota, clé invalide, etc.). */
export function mapAiHttpError(status: number, bodyText?: string): string {
  const lower = (bodyText ?? "").toLowerCase();
  if (status === 401 || lower.includes("invalid api key") || lower.includes("incorrect api key")) {
    return "Clé API IA invalide. Vérifiez la clé dans Administration → Paramètres → API ou les variables OPENAI_API_KEY / XAI_API_KEY sur le serveur.";
  }
  if (status === 402 || status === 429 || lower.includes("insufficient") || lower.includes("quota") || lower.includes("billing")) {
    return "Solde ou quota API IA épuisé. Rechargez le compte OpenAI/xAI.";
  }
  if (status >= 500) {
    return "Service IA temporairement indisponible. Réessayez plus tard.";
  }
  return `Erreur IA (${status}).`;
}
