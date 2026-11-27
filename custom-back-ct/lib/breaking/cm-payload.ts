/**
 * Payload Content Manager pour breaking news.
 *
 * Strapi v5 CM intercepte le champ `status` dans le body comme un paramètre
 * de publication système (valeurs attendues : "draft" | "published").
 * Notre champ métier `status` (active/disabled/archived…) doit donc être
 * exclu des payloads CM — on utilise `isActive` pour piloter l'affichage.
 */
export function stripBreakingCmPublicationStatus(
  payload: Record<string, unknown>
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined) continue;
    // "status" conflict : Strapi v5 CM API rejects custom enum values like
    // "active"/"disabled" because it treats "status" as the publish status
    if (key === "status") continue;
    out[key] = value;
  }
  return out;
}
