/**
 * Normalise une URL d'image/media Strapi pour qu'elle soit toujours accessible
 * depuis le navigateur (HTTPS public) et non via localhost:1337 (interne).
 *
 * - Remplace http://localhost:1337 par NEXT_PUBLIC_STRAPI_URL
 * - Préfixe les URLs relatives par NEXT_PUBLIC_STRAPI_URL
 * - Laisse passer les URLs externes déjà en HTTPS
 */
export function normalizeStrapiUrl(
  url: string | undefined | null,
): string {
  if (!url) return "";

  const publicUrl =
    process.env.NEXT_PUBLIC_STRAPI_URL ?? "https://srv1603650.hstgr.cloud:1338";

  // URL absolue Strapi interne → réécrire en public
  if (
    url.startsWith("http://localhost:1337") ||
    url.startsWith("http://127.0.0.1:1337") ||
    url.startsWith("http://strapi-journal-numerique:1337")
  ) {
    const path = url.replace(/^https?:\/\/[^/]+/, "");
    return `${publicUrl}${path}`;
  }

  // URL relative → préfixer avec l'URL publique
  if (url.startsWith("/")) {
    return `${publicUrl}${url}`;
  }

  // URL déjà publique (https://...) → retournée telle quelle
  return url;
}
