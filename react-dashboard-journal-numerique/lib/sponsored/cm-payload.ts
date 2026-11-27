/**
 * Strapi Content Manager réserve `status` pour draft/published (dimensions).
 * Le champ métier campagne `status` doit être lu/écrit via l’API REST.
 */
export function stripSponsoredCmPublicationStatus(
  payload: Record<string, unknown>
): Record<string, unknown> {
  const { status: _ignored, ...rest } = payload;
  return rest;
}
