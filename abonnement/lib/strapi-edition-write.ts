import "server-only";

import { parseStrapiErrorMessage } from "@/lib/admin-strapi-auth";
import { buildStrapiHeaders, strapiBaseUrl } from "@/lib/reader-strapi";

const STRAPI_PUT_TIMEOUT_MS = 60_000;

function extractInvalidKey(message: string): string | null {
  const match = /invalid key\s+([a-zA-Z0-9_]+)/i.exec(message);
  return match?.[1] ?? null;
}

async function fetchPut(url: string, body: unknown) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), STRAPI_PUT_TIMEOUT_MS);
  try {
    return await fetch(url, {
      method: "PUT",
      headers: {
        ...buildStrapiHeaders(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

/** Met à jour une édition Strapi en retirant progressivement les champs non reconnus. */
export async function updateEditionRecordSafe(
  documentId: string,
  data: Record<string, unknown>
): Promise<void> {
  const payload: Record<string, unknown> = { ...data };

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const response = await fetchPut(
      `${strapiBaseUrl}/api/editions/${encodeURIComponent(documentId)}`,
      { data: payload }
    );

    if (response.ok) {
      return;
    }

    const text = await response.text().catch(() => "");
    const message = parseStrapiErrorMessage(text) || `Échec Strapi (${response.status}).`;
    const invalidKey = extractInvalidKey(message);

    if (invalidKey && invalidKey in payload) {
      delete payload[invalidKey];
      continue;
    }

    throw new Error(message);
  }

  throw new Error("Impossible de mettre à jour l'édition sur Strapi (champs invalides).");
}
