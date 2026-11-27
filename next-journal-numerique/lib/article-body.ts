/** Prépare le HTML TipTap/CKEditor pour l'affichage public (URLs médias, nettoyage léger). */
export function prepareArticleBodyHtml(
  html: string,
  strapiBase = ""
): string {
  if (!html?.trim()) return "";

  let result = html.trim();
  const base = strapiBase.replace(/\/$/, "");

  if (base) {
    result = result.replace(
      /\bsrc="(\/uploads\/[^"]+)"/gi,
      (_, path: string) => `src="${base}${path}"`
    );
    result = result.replace(
      /\bsrc="(uploads\/[^"]+)"/gi,
      (_, path: string) => `src="${base}/${path}"`
    );
    result = result.replace(
      /\bhref="(\/uploads\/[^"]+)"/gi,
      (_, path: string) => `href="${base}${path}"`
    );
  }

  return result;
}

/** Extrait un extrait texte brut depuis le HTML (partage, favoris, SEO). */
export function excerptFromHtml(html: string, maxLength = 200): string {
  const plain = html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trim()}…`;
}

/** Limite le HTML aux N premiers blocs de contenu (aperçu paywall).
 *  Gère <p>, <div>, <blockquote>, <h1-h6>, <ul>, <ol>, <figure>, etc.
 *  Fallback sur la troncature par caractères si aucun bloc trouvé.
 */
export function truncateHtmlParagraphs(
  html: string,
  maxParagraphs: number
): { html: string; truncated: boolean } {
  if (!html?.trim() || maxParagraphs <= 0) {
    return { html: "", truncated: !!html?.trim() };
  }

  // Matches top-level block elements (non-greedy, handles nesting via tag name capture)
  const blockRegex = /<(p|div|blockquote|h[1-6]|ul|ol|figure|section|article)[^>]*>[\s\S]*?<\/\1>/gi;
  const matches = [...html.matchAll(blockRegex)];

  if (matches.length === 0) {
    // Fallback: pas de balises bloc — tronque au caractère ~500 pour 1er extrait
    const CHAR_LIMIT = 500;
    if (html.length <= CHAR_LIMIT) return { html, truncated: false };
    const cut = html.slice(0, CHAR_LIMIT);
    return { html: `<p>${cut}…</p>`, truncated: true };
  }

  if (matches.length <= maxParagraphs) {
    return { html, truncated: false };
  }

  const visible = matches
    .slice(0, maxParagraphs)
    .map((m) => m[0])
    .join("");
  return { html: visible, truncated: true };
}
