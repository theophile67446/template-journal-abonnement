import "server-only";

import { fetchCampaignForAdmin } from "@/lib/sponsored/fetch-campaign";
import { strapiRestFetch } from "@/lib/sponsored/rest";

export interface ActivateCampaignResult {
  documentId: string;
  status: string;
  activated: boolean;
  message: string;
}

// La route activate/cancel utilise auth:false + vérification du token API strapi-journal-numerique
const API_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN ?? process.env.STRAPI_API_TOKEN ?? "";

export async function activateCampaignForAdmin(
  token: string,
  documentId: string,
  _options: { immediate?: boolean } = {}
): Promise<ActivateCampaignResult> {
  const existing = await fetchCampaignForAdmin(token, documentId);
  if (!existing) {
    throw new Error("Campagne introuvable");
  }

  const res = await strapiRestFetch(
    API_TOKEN,
    `/api/sponsored-campaigns/${encodeURIComponent(documentId)}/activate`,
    { method: "POST" }
  );

  const json = (await res.json().catch(() => ({}))) as ActivateCampaignResult & {
    error?: unknown;
  };

  if (!res.ok) {
    // Extraire un message lisible, même si error est un objet
    const errMsg = extractErrorMessage(json.error) ?? "Échec activation campagne";
    throw new Error(errMsg);
  }

  return {
    documentId: json.documentId ?? documentId,
    status: json.status ?? existing.status,
    activated: Boolean(json.activated),
    message: json.message ?? "Campagne activée.",
  };
}

/** Extrait un message d'erreur lisible depuis une réponse Strapi (error peut être string ou objet). */
function extractErrorMessage(error: unknown): string | null {
  if (!error) return null;
  if (typeof error === "string") return error.length > 0 ? error : null;
  if (typeof error === "object") {
    const e = error as Record<string, unknown>;
    if (typeof e.message === "string" && e.message.length > 0) return e.message;
    if (typeof e.name === "string" && e.name.length > 0) return e.name;
    // Strapi v5: error.details.errors[0].message
    const details = e.details;
    if (details && typeof details === "object") {
      const d = details as Record<string, unknown>;
      const errors = Array.isArray(d.errors) ? d.errors : [];
      for (const item of errors) {
        if (item && typeof item === "object" && typeof (item as any).message === "string") {
          return (item as any).message;
        }
      }
    }
  }
  return null;
}
