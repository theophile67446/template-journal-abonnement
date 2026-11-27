import { getEntry, listEntries, UID } from "@/lib/strapi";
import { unwrapEntry } from "@/lib/breaking-news-admin";
import {
  hasLinkedArticle,
  normalizeBreakingNewsEntry,
  type NormalizedBreakingEntry,
} from "./normalize-entry";
import { BREAKING_CM_POPULATE, breakingRestPopulateQuery } from "./cm-populate";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";
const STRAPI_PUBLIC =
  process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

async function fetchBreakingViaRest(
  documentId: string
): Promise<Record<string, unknown> | null> {
  const res = await fetch(
    `${STRAPI}/api/breaking-news-items/${documentId}?${breakingRestPopulateQuery()}`,
    { cache: "no-store" }
  );
  if (!res.ok) return null;
  const json = (await res.json().catch(() => ({}))) as { data?: Record<string, unknown> };
  return json.data ?? null;
}

async function fetchBreakingListViaRest(
  opts?: { pageSize?: number; sort?: string }
): Promise<Record<string, unknown>[]> {
  const pageSize = opts?.pageSize ?? 100;
  const sort = opts?.sort ?? "updatedAt:desc";
  const params = new URLSearchParams(breakingRestPopulateQuery());
  params.set("pagination[limit]", String(pageSize));
  params.set("sort[0]", sort);

  const res = await fetch(`${STRAPI}/api/breaking-news-items?${params}`, {
    cache: "no-store",
  });
  if (!res.ok) return [];

  const json = (await res.json().catch(() => ({}))) as {
    data?: Array<Record<string, unknown>>;
  };
  return json.data ?? [];
}

/**
 * Charge une alerte breaking pour l’admin avec article/image peuplés de façon fiable.
 * CM seul omet parfois la relation article → fallback REST puis lookup article.
 */
export async function fetchBreakingNewsForAdmin(
  token: string,
  documentId: string
): Promise<NormalizedBreakingEntry | null> {
  const normalizeOpts = { strapiPublicUrl: STRAPI_PUBLIC };

  let raw: Record<string, unknown> | null = null;

  try {
    const cm = await getEntry(token, UID.breakingNews, documentId, BREAKING_CM_POPULATE);
    raw = unwrapEntry(cm);
  } catch {
    raw = null;
  }

  let entry = normalizeBreakingNewsEntry(raw, normalizeOpts);

  if (!entry || !hasLinkedArticle(entry.article)) {
    const restRaw = await fetchBreakingViaRest(documentId);
    if (restRaw) {
      entry = normalizeBreakingNewsEntry(restRaw, normalizeOpts) ?? entry;
    }
  }

  if (!entry) return null;

  if (hasLinkedArticle(entry.article)) return entry;

  const articleRef = entry.article;
  const articleIdOnly =
    articleRef?.id != null && !articleRef.documentId?.trim()
      ? articleRef.id
      : null;

  if (articleIdOnly != null) {
    const listed = await fetch(
      `${STRAPI}/api/articles?filters[id][$eq]=${articleIdOnly}&fields[0]=documentId&fields[1]=title&fields[2]=slug&pagination[limit]=1`,
      { cache: "no-store" }
    );
    if (listed.ok) {
      const json = (await listed.json()) as { data?: Array<Record<string, unknown>> };
      const art = json.data?.[0];
      if (art?.documentId) {
        entry = {
          ...entry,
          article: {
            documentId: String(art.documentId),
            title: typeof art.title === "string" ? art.title : undefined,
            slug: typeof art.slug === "string" ? art.slug : undefined,
            id: articleIdOnly,
          },
        };
      }
    }
  }

  return entry;
}

/** Liste admin — CM (JWT admin) puis repli REST public si besoin. */
export async function fetchBreakingListForAdmin(
  token: string,
  opts?: { pageSize?: number; sort?: string }
): Promise<NormalizedBreakingEntry[]> {
  const pageSize = opts?.pageSize ?? 100;
  const sort = opts?.sort ?? "updatedAt:desc";
  const normalizeOpts = { strapiPublicUrl: STRAPI_PUBLIC };

  let rows: Record<string, unknown>[] = [];

  try {
    const cm = await listEntries(token, UID.breakingNews, {
      pageSize,
      sort,
      ...BREAKING_CM_POPULATE,
    });
    rows = (cm?.results ?? []) as Record<string, unknown>[];
  } catch {
    rows = [];
  }

  // Le JWT admin provoque 401 sur /api — REST public en repli ou enrichissement article
  if (rows.length === 0) {
    rows = await fetchBreakingListViaRest({ pageSize, sort });
  } else {
    const restRows = await fetchBreakingListViaRest({ pageSize, sort });
    const restById = new Map(
      restRows
        .filter((r) => typeof r.documentId === "string")
        .map((r) => [r.documentId as string, r])
    );
    rows = rows.map((row) => {
      const id = typeof row.documentId === "string" ? row.documentId : "";
      const rest = id ? restById.get(id) : undefined;
      if (!rest?.article) return row;
      return { ...row, article: rest.article, image: row.image ?? rest.image };
    });
  }

  return rows
    .map((row) => normalizeBreakingNewsEntry(row, normalizeOpts))
    .filter((row): row is NormalizedBreakingEntry => row != null);
}

export function mergeArticlesForPicker<
  T extends { documentId: string; title?: string; slug?: string }
>(articles: T[], linked?: { documentId?: string; title?: string; slug?: string } | null): T[] {
  if (!linked?.documentId) return articles;
  if (articles.some((a) => a.documentId === linked.documentId)) return articles;
  return [
    {
      documentId: linked.documentId,
      title: linked.title?.trim() || "Article lié",
      slug: linked.slug,
    } as T,
    ...articles,
  ];
}

export function toArticleOptions(
  articles: Array<{ documentId: string; title?: string; slug?: string }>,
  linked?: { documentId?: string; title?: string; slug?: string } | null
): Array<{ documentId: string; title: string; slug?: string }> {
  return mergeArticlesForPicker(articles, linked).map((a) => ({
    documentId: a.documentId,
    title: a.title?.trim() || "Sans titre",
    slug: a.slug,
  }));
}
