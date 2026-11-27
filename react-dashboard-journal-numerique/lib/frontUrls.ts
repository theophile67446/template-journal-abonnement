export type MediaType = "video" | "podcast" | "gallery" | "live";

const FRONT_URL = process.env.NEXT_PUBLIC_FRONT_URL ?? "https://ct.cm";

const ROUTE_MAP: Record<MediaType, string | null> = {
  video:   "multimedia",
  podcast: "multimedia",
  gallery: "multimedia",
  live:    "multimedia",
};

/**
 * Retourne l'URL next-journal-numerique complète pour un item multimédia.
 * Utilise la route type-spécifique si elle existe, sinon fallback /multimedia?id=xxx.
 */
export function getMultimediaUrl(type: MediaType, documentId: string): string {
  const segment = ROUTE_MAP[type];
  if (segment) {
    return `${FRONT_URL}/${segment}/${documentId}`;
  }
  return `${FRONT_URL}/multimedia?id=${documentId}`;
}

/**
 * Retourne l'URL de la page liste multimédia du front, avec filtre type optionnel.
 */
export function getMultimediaListUrl(type?: MediaType): string {
  if (type) return `${FRONT_URL}/multimedia?type=${type}`;
  return `${FRONT_URL}/multimedia`;
}
