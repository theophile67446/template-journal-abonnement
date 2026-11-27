/**
 * URL de flux PDF pour le lecteur démo : same-origin via rewrite /uploads → Strapi.
 * Évite le proxy App Router /api/demo/editions/[id] (plus lent sur chaque Range).
 */
export function toDemoPdfStreamUrl(pdfUrl: string): string {
  const normalized = pdfUrl.trim();
  if (!normalized) return "";

  if (normalized.startsWith("/uploads/")) {
    return normalized;
  }

  if (/^https?:\/\//i.test(normalized)) {
    try {
      const parsed = new URL(normalized);
      if (parsed.pathname.startsWith("/uploads/")) {
        return parsed.pathname;
      }
    } catch {
      // ignore
    }
  }

  return normalized;
}

export function isSameOriginDemoPdfUrl(url: string): boolean {
  return url.startsWith("/uploads/");
}
