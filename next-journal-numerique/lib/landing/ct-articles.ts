import "server-only";

export type CtArticleMeta = {
  slug: string;
  title: string;
  imageUrl?: string;
  rubric?: string;
  rubricSlug?: string;
  isPremium?: boolean;
};

function ctStrapiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_STRAPI_URL ||
    process.env.STRAPI_JOURNAL_NUMERIQUE_URL ||
    "http://localhost:1338"
  ).replace(/\/$/, "");
}

function resolveMediaUrl(base: string, media: unknown): string | undefined {
  if (!media || typeof media !== "object") return undefined;
  const record = media as Record<string, unknown>;
  const nested =
    record.url ??
    (record.attributes as Record<string, unknown> | undefined)?.url ??
    (record.data as Record<string, unknown> | undefined)?.url;
  const url = typeof nested === "string" ? nested : undefined;
  if (!url) return undefined;
  if (url.startsWith("http")) return url;
  return `${base}${url.startsWith("/") ? url : `/${url}`}`;
}

function mapArticleRow(base: string, item: Record<string, unknown>): CtArticleMeta | null {
  const slug = typeof item.slug === "string" ? item.slug : "";
  if (!slug) return null;

  const rubric =
    item.rubric && typeof item.rubric === "object"
      ? (item.rubric as Record<string, unknown>)
      : null;

  return {
    slug,
    title: typeof item.title === "string" ? item.title : slug,
    imageUrl: resolveMediaUrl(base, item.cover),
    rubric:
      typeof rubric?.title === "string"
        ? rubric.title
        : typeof rubric?.name === "string"
          ? rubric.name
          : undefined,
    rubricSlug: typeof rubric?.slug === "string" ? rubric.slug : undefined,
    isPremium: !!item.isPremium,
  };
}

/**
 * Métadonnées articles strapi-journal-numerique par slugs (titre, image, rubrique).
 * Retourne un map slug → meta ; vide si strapi-journal-numerique indisponible.
 */
/** Teasers articles premium pour la landing abonnement (server-side). */
export async function fetchCtPremiumArticleTeasers(
  limit = 6
): Promise<CtArticleMeta[]> {
  const base = ctStrapiBaseUrl();
  const token = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN?.trim();
  const params = new URLSearchParams({
    "filters[isPremium][$eq]": "true",
    "filters[isArchived][$ne]": "true",
    "populate[0]": "cover",
    "populate[1]": "rubric",
    "sort[0]": "publishedDate:desc",
    "pagination[limit]": String(Math.min(Math.max(limit, 1), 12)),
  });

  try {
    const res = await fetch(`${base}/api/articles?${params.toString()}`, {
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) return [];

    const payload = (await res.json()) as { data?: unknown[] };
    const rows = Array.isArray(payload.data) ? payload.data : [];
    const result: CtArticleMeta[] = [];

    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const meta = mapArticleRow(base, row as Record<string, unknown>);
      if (meta) result.push(meta);
    }

    return result;
  } catch {
    return [];
  }
}

export async function fetchCtArticleMetaBySlugs(
  slugs: string[]
): Promise<Record<string, CtArticleMeta>> {
  const unique = [...new Set(slugs.map((s) => s.trim()).filter(Boolean))];
  if (unique.length === 0) return {};

  const base = ctStrapiBaseUrl();
  const token = process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN?.trim();
  const params = new URLSearchParams();

  unique.forEach((slug, index) => {
    params.set(`filters[slug][$in][${index}]`, slug);
  });
  params.set("populate[0]", "cover");
  params.set("populate[1]", "rubric");
  params.set("pagination[limit]", String(Math.min(unique.length, 50)));
  params.set("filters[isArchived][$ne]", "true");

  try {
    const res = await fetch(`${base}/api/articles?${params.toString()}`, {
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) return {};

    const payload = (await res.json()) as { data?: unknown[] };
    const rows = Array.isArray(payload.data) ? payload.data : [];
    const result: Record<string, CtArticleMeta> = {};

    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const meta = mapArticleRow(base, row as Record<string, unknown>);
      if (meta) result[meta.slug] = meta;
    }

    return result;
  } catch {
    return {};
  }
}
