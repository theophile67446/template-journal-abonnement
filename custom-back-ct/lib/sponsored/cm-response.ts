/** Helpers réponse Content Manager (client + serveur). */

export function unwrapCmEntry(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (obj.data && typeof obj.data === "object") {
    return obj.data as Record<string, unknown>;
  }
  return obj;
}

export function documentIdFromCmResponse(raw: unknown): string | null {
  const entry = unwrapCmEntry(raw);
  const id = entry?.documentId;
  return id ? String(id) : null;
}
