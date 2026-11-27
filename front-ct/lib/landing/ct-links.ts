import { getCtBaseUrl } from "@/lib/abonnementLinks";

export function getCtArticleUrl(slug: string): string {
  const base = getCtBaseUrl();
  const path = slug.startsWith("/") ? slug : `/article/${encodeURIComponent(slug)}`;
  return `${base}${path}`;
}
