import "server-only";

import { strapiRestFetch } from "@/lib/sponsored/rest";

const API_TOKEN = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN ?? process.env.STRAPI_API_TOKEN ?? "";

export async function cancelCampaignForAdmin(
  token: string,
  documentId: string
): Promise<{ documentId: string; status: string; message: string }> {
  const res = await strapiRestFetch(
    API_TOKEN,
    `/api/sponsored-campaigns/${encodeURIComponent(documentId)}/cancel`,
    { method: "POST" }
  );

  const json = (await res.json().catch(() => ({}))) as {
    error?: unknown;
    documentId?: string;
    status?: string;
    message?: string;
  };

  if (!res.ok) {
    // Extraire un message lisible, même si error est un objet
    const errMsg = extractCancelError(json.error) ?? "Échec annulation campagne";
    throw new Error(errMsg);
  }

  return {
    documentId: json.documentId ?? documentId,
    status: json.status ?? "cancelled",
    message: json.message ?? "Campagne annulée.",
  };
}

function extractCancelError(error: unknown): string | null {
  if (!error) return null;
  if (typeof error === "string") return error.length > 0 ? error : null;
  if (typeof error === "object") {
    const e = error as Record<string, unknown>;
    if (typeof e.message === "string" && e.message.length > 0) return e.message;
    if (typeof e.name === "string" && e.name.length > 0) return e.name;
  }
  return null;
}
