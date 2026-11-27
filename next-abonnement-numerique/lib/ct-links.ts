/** URL publique du site Cameroon Tribune (next-journal-numerique). */
export function getCtBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_CT_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );
}
/** Lien article sur le site CT. */
export function getCtArticleUrl(slug: string): string {
  const base = getCtBaseUrl();
  const path = slug.startsWith("/") ? slug : `/article/${encodeURIComponent(slug)}`;
  return `${base}${path}`;
}
