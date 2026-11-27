/**
 * Strapi API client for Cameroon Tribune next-journal-numerique (Next.js).
 *
 * - Server-side fetches use STRAPI_API_TOKEN (read-only token).
 * - Client-side fetches rely on public role permissions.
 * - All endpoints respect Strapi 5 Document API: /api/<plural-name>?populate=...
 */

import qs from "qs";
import type { ArticleData } from "./hooks";
import type { Edition } from "./kiosqueData";
import { articlePlaceholderForRubric } from "./articleImages";
import { mapArticle as mapArticleShared, mapRubric, type RubricConfig, createMediaUrl } from "./article";
import { mapGovPersonality, mapGovFunction, mapGovEvent, mapGovMandate } from "./governmentData";

// STRAPI_URL is a runtime server-side override (e.g. http://strapi-journal-numerique:1337 in Docker).
// NEXT_PUBLIC_STRAPI_URL is baked at build time for browser use.
const STRAPI_URL =
  process.env.STRAPI_URL ||
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  "http://localhost:1337";
// Tokens are read lazily (inside functions) so Turbopack doesn't freeze them
// to the build-time value (which is empty when the token isn't passed as a build ARG).
const getStrapIToken = () => process.env.STRAPI_API_TOKEN ?? "";

// URL interne pour les fetch serveur (API calls)
const ABONNEMENT_API_URL =
  process.env.STRAPI_ABONNEMENT_NUMERIQUE_URL ||
  process.env.ABONNEMENT_API_URL ||
  process.env.NEXT_PUBLIC_ABONNEMENT_API_URL ||
  "http://localhost:1337";

// URL publique pour les assets affichés côté client (images, covers)
// Doit être accessible depuis le navigateur — pas l'URL interne Docker
const ABONNEMENT_PUBLIC_ASSET_URL =
  process.env.NEXT_PUBLIC_ABONNEMENT_API_URL ||
  process.env.ABONNEMENT_API_URL ||
  "http://localhost:1337";
const getAbonnementToken = () => process.env.STRAPI_ABONNEMENT_NUMERIQUE_API_TOKEN || process.env.ABONNEMENT_API_TOKEN || "";

type FetchOptions = {
  query?: Record<string, unknown>;
  revalidate?: number | false;
  tags?: string[];
};

async function fetchAPI<T = unknown>(
  path: string,
  options: FetchOptions = {}
): Promise<T> {
  const { query, revalidate = 0, tags } = options;
  const qString = query ? `?${qs.stringify(query, { encodeValuesOnly: true })}` : "";
  const url = `${STRAPI_URL}/api${path}${qString}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const token = getStrapIToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, {
    headers,
    next: revalidate === false ? { tags } : { revalidate, tags },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Strapi fetch failed: ${res.status} ${res.statusText} for ${url}\n${body}`
    );
  }
  return (await res.json()) as T;
}

async function fetchAbonnementAPI<T = unknown>(
  path: string,
  options: FetchOptions = {}
): Promise<T> {
  const { query, revalidate = 0, tags } = options;
  const qString = query ? `?${qs.stringify(query, { encodeValuesOnly: true })}` : "";
  const url = `${ABONNEMENT_API_URL}/api${path}${qString}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const abonnementToken = getAbonnementToken();
  if (abonnementToken) headers.Authorization = `Bearer ${abonnementToken}`;

  const res = await fetch(url, {
    headers,
    next: revalidate === false ? { tags } : { revalidate, tags },
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Abonnement Strapi fetch failed: ${res.status} ${res.statusText} for ${url}\n${body}`
    );
  }
  return (await res.json()) as T;
}

export function getStrapiMediaUrl(
  media: { url?: string } | string | null | undefined
): string | null {
  if (!media) return null;
  const url = typeof media === "string" ? media : media.url;
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${STRAPI_URL}${url}`;
}

const PUBLIC_STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || STRAPI_URL || "http://localhost:1337";

// ============================================================================
// Generic types
// ============================================================================

export type StrapiList<T> = {
  data: T[];
  meta: {
    pagination?: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
};

export type StrapiSingle<T> = { data: T };

// ============================================================================
// ARTICLES
// ============================================================================

const ARTICLE_POPULATE = {
  cover: true,
  author: { populate: ['avatar'] },
  rubric: true,
};

export async function getArticles(params: {
  rubric?: string;
  limit?: number;
  page?: number;
  featured?: boolean;
  highlight?: boolean;
  premium?: boolean;
  search?: string;
  tag?: string;
} = {}) {
  const filters: Record<string, unknown> = {
    $or: [{ isArchived: { $null: true } }, { isArchived: { $eq: false } }],
  };
  if (params.rubric) filters.rubric = { slug: { $eq: params.rubric } };
  if (typeof params.featured === "boolean")
    filters.isFeatured = { $eq: params.featured };
  if (typeof params.highlight === "boolean")
    filters.isHighlight = { $eq: params.highlight };
  if (typeof params.premium === "boolean")
    filters.isPremium = { $eq: params.premium };
  if (params.search)
    filters.$or = [
      { title: { $containsi: params.search } },
      { subtitle: { $containsi: params.search } },
      { description: { $containsi: params.search } },
    ];
  if (params.tag)
    filters.subRubric = { $eq: params.tag };

  return fetchAPI<StrapiList<unknown>>("/articles", {
    query: {
      filters,
      populate: ARTICLE_POPULATE,
      sort: ["isHighlight:desc", "isFeatured:desc", "publishedDate:desc"],
      pagination: {
        page: params.page || 1,
        pageSize: params.limit || 20,
      },
    },
    tags: ["articles"],
  });
}

/**
 * Server-mapped articles (general purpose for SSR pages).
 */
export async function getMappedArticles(params: { rubric?: string; limit?: number; page?: number; search?: string; featured?: boolean; highlight?: boolean; premium?: boolean; tag?: string } = {}): Promise<ArticleData[]> {
  try {
    const raw = await getArticles(params);
    const items = (raw as any)?.data || [];
    return items.map((item: any) => mapArticleShared(item, PUBLIC_STRAPI_URL));
  } catch (e) {
    console.error("[strapi] getMappedArticles failed", e);
    return [];
  }
}

/**
 * Convenience: server-mapped articles for home page SSR/SEO.
 */
export async function getArticlesForHome(limit = 50): Promise<ArticleData[]> {
  return getMappedArticles({ limit });
}

export async function getFeaturedArticles(limit = 12): Promise<ArticleData[]> {
  const { isCurrentlyFeatured } = await import('./sponsored-display');
  const articles = await getMappedArticles({ featured: true, limit: limit * 2 });
  return articles.filter(isCurrentlyFeatured).slice(0, limit);
}

export async function getHighlightArticles(limit = 10): Promise<ArticleData[]> {
  return getMappedArticles({ highlight: true, limit });
}

/**
 * Retourne un article représentatif par sous-rubrique régionale (subRubric).
 * Sélectionne les `maxRegions` régions ayant l'article le plus récent.
 */
export async function getRegionArticles(maxRegions = 5): Promise<ArticleData[]> {
  try {
    // Récupère les 100 articles les plus récents de la rubrique régions
    const raw = await getMappedArticles({ rubric: "regions", limit: 100 });

    // Groupe par subRubric — conserve uniquement le plus récent (déjà trié desc)
    const byRegion = new Map<string, ArticleData>();
    for (const a of raw) {
      const key = (a.subRubric || "").trim();
      if (!key) continue;
      if (!byRegion.has(key)) byRegion.set(key, a);
    }

    // Trie les régions par date du dernier article, prend les maxRegions premières
    return Array.from(byRegion.values())
      .sort((a, b) => {
        const tA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
        const tB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
        return tB - tA;
      })
      .slice(0, maxRegions);
  } catch (e) {
    console.error("[strapi] getRegionArticles failed", e);
    return [];
  }
}

export async function getArticleBySlug(slug: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/articles", {
    query: {
      filters: { slug: { $eq: slug } },
      populate: ARTICLE_POPULATE,
      pagination: { limit: 1 },
    },
    tags: [`article-${slug}`],
  });
  return res.data?.[0] || null;
}

export async function getMappedArticleBySlug(slug: string): Promise<ArticleData | null> {
  try {
    const raw = await getArticleBySlug(slug);
    if (!raw) return null;
    const item = raw as { publishedAt?: string | null };
    if (!item.publishedAt) return null;
    return mapArticleShared(raw, PUBLIC_STRAPI_URL);
  } catch (e) {
    console.error(`[strapi] getMappedArticleBySlug(${slug}) failed`, e);
    return null;
  }
}

// ============================================================================
// RUBRICS
// ============================================================================

export async function getRubrics() {
  return fetchAPI<StrapiList<unknown>>("/rubrics", {
    query: { sort: ["order:asc"], pagination: { limit: 100 } },
    tags: ["rubrics"],
  });
}

export async function getRubricBySlug(slug: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/rubrics", {
    query: { filters: { slug: { $eq: slug } }, pagination: { limit: 1 } },
    tags: [`rubric-${slug}`],
  });
  return res.data?.[0] || null;
}

export async function getMappedRubric(slug: string): Promise<RubricConfig | null> {
  try {
    const raw = await getRubricBySlug(slug);
    if (!raw) return null;
    return mapRubric(raw);
  } catch (e) {
    console.error(`[strapi] getMappedRubric(${slug}) failed`, e);
    return null;
  }
}

export async function getMappedRubrics(): Promise<RubricConfig[]> {
  try {
    const raw = await getRubrics();
    const items = (raw as any)?.data || [];
    return items.map((item: any) => mapRubric(item));
  } catch (e) {
    console.error("[strapi] getMappedRubrics failed", e);
    return [];
  }
}

// ============================================================================
// AUTHORS
// ============================================================================

export async function getAuthors() {
  return fetchAPI<StrapiList<unknown>>("/authors", {
    query: { populate: ["avatar"], pagination: { limit: 100 } },
    tags: ["authors"],
  });
}

export async function getAuthorBySlug(slug: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/authors", {
    query: {
      filters: { slug: { $eq: slug } },
      populate: ["avatar", "articles"],
      pagination: { limit: 1 },
    },
    tags: [`author-${slug}`],
  });
  return res.data?.[0] || null;
}

// ============================================================================
// KIOSQUE EDITIONS
// ============================================================================

export async function getKiosqueEditions(params: { publication?: string; limit?: number } = {}) {
  // Now sources REAL editions directly from strapi-abonnement-numerique via its public Strapi API
  const filters: Record<string, unknown> = { publicationStatus: { $eq: "published" } };
  if (params.publication) {
    // flexible filter on type or title for "publication"
    filters.$or = [
      { type: { $eq: params.publication } },
      { title: { $containsi: params.publication } },
    ];
  }
  return fetchAbonnementAPI<StrapiList<unknown>>("/editions", {
    query: {
      filters,
      populate: ["cover", "pdfFile"],
      sort: ["date:desc"],
      pagination: { limit: params.limit || 50 },
    },
    tags: ["kiosque", "abonnement-editions"],
  });
}

export async function getKiosqueEditionById(editionId: string) {
  // Fetch from strapi-abonnement-numerique
  const res = await fetchAbonnementAPI<StrapiList<unknown>>("/editions", {
    query: {
      filters: {
        $or: [
          { id: { $eq: editionId } },
          { documentId: { $eq: editionId } },
        ],
      },
      populate: ["cover", "pdfFile"],
      pagination: { limit: 1 },
    },
    tags: [`kiosque-${editionId}`, "abonnement-editions"],
  });
  return res.data?.[0] || null;
}

/** Mappe un objet édition brute (strapi-abonnement-numerique) vers l'interface Edition. */
function mapEditionServer(item: any): Edition {
  const root = item.attributes || item;
  const id = root.documentId || item.documentId || String(item.id || "");

  let num = "N° —";
  if (typeof root.num === "string" && root.num.trim()) {
    const raw = root.num.trim();
    const parts = raw.split("/");
    const formatted = parts.map((p: string) => {
      const n = parseInt(p.trim(), 10);
      return isNaN(n) ? p.trim() : n.toLocaleString("fr-FR");
    }).join(" / ");
    num = `N° ${formatted}`;
  } else {
    const title = (root.title as string) || "";
    const match = title.match(/N[°º]?\s*(\d[\d.\s\/]*\d)/i);
    if (match) {
      const parts = match[1].replace(/\s+/g, " ").trim().split("/");
      const formatted = parts.map((p: string) => {
        const n = parseInt(p.trim(), 10);
        return isNaN(n) ? p.trim() : n.toLocaleString("fr-FR");
      }).join(" / ");
      num = `N° ${formatted}`;
    } else {
      const dm = title.match(/(\d{2}\/\d{2}\/\d{4})/);
      if (dm) num = `N° ${dm[1]}`;
    }
  }

  let dateStr = root.date || root.publishDate || root.createdAt || new Date().toISOString();
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [d, m, y] = dateStr.split("/");
    dateStr = `${y}-${m}-${d}`;
  }
  const pubRaw = new Date(dateStr);

  let cover = "/images/ct.jpeg";
  if (typeof root.coverUrl === "string" && root.coverUrl.trim()) {
    const u = root.coverUrl.trim();
    cover = u.startsWith("http") ? u : `${ABONNEMENT_PUBLIC_ASSET_URL}${u}`;
  } else {
    const c = root.cover;
    if (c) {
      const url = c.url ?? c.data?.attributes?.url ?? c.data?.url;
      if (typeof url === "string" && url.trim()) {
        cover = url.startsWith("http") ? url : `${ABONNEMENT_PUBLIC_ASSET_URL}${url}`;
      }
    }
  }

  const typeMap: Record<string, Edition["publication"]> = {
    "ct": "Cameroon Tribune",
    "ny": "Nyanga",
    "ct-weekend": "CT Weekend",
  };
  const typeKey = (root.type || "CT").toLowerCase().replace(/[-_]/g, " ").trim();
  const pub: Edition["publication"] = typeMap[typeKey] ?? "Cameroon Tribune";

  return {
    id,
    num,
    date: pubRaw.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }),
    fullDate: pubRaw,
    pages: root.pageCount ?? root.pages ?? 0,
    price: root.price ?? 400,
    coverUrl: cover,
    previewUrl: cover,
    publication: pub,
    isPremium: true,
    fileSize: "—",
  };
}

export async function getKiosqueEditionsMapped(
  params: { publication?: string; limit?: number } = {}
): Promise<Edition[]> {
  try {
    const raw = await getKiosqueEditions(params);
    const items = (raw as any)?.data || [];
    return items.map((it: any) => mapEditionServer(it));
  } catch (e) {
    console.error("[strapi] getKiosqueEditionsMapped failed", e);
    return [];
  }
}

// ============================================================================
// SUBSCRIPTION PLANS
// ============================================================================

export async function getSubscriptionPlans() {
  return fetchAPI<StrapiList<unknown>>("/subscription-plans", {
    query: { sort: ["order:asc"], pagination: { limit: 50 } },
    tags: ["subscription-plans"],
  });
}

// ============================================================================
// PROMO CODES
// ============================================================================

export async function getPromoCodes() {
  return fetchAPI<StrapiList<unknown>>("/promo-codes", {
    query: { filters: { isActive: { $eq: true } }, pagination: { limit: 50 } },
    tags: ["promo-codes"],
  });
}

export async function validatePromoCode(code: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/promo-codes", {
    query: {
      filters: { code: { $eq: code.toUpperCase() }, isActive: { $eq: true } },
      pagination: { limit: 1 },
    },
    revalidate: false,
  });
  return res.data?.[0] || null;
}

// ============================================================================
// JOBS
// ============================================================================

export async function getJobs(params: { limit?: number; sector?: string; featured?: boolean } = {}) {
  const filters: Record<string, unknown> = {};
  if (params.sector) filters.sector = { $containsi: params.sector };
  if (typeof params.featured === "boolean")
    filters.featured = { $eq: params.featured };
  return fetchAPI<StrapiList<unknown>>("/jobs", {
    query: {
      filters,
      populate: ["companyLogo"],
      sort: ["publishDate:desc"],
      pagination: { limit: params.limit || 50 },
    },
    tags: ["jobs"],
  });
}

export async function getJobByCode(jobCode: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/jobs", {
    query: {
      filters: { jobCode: { $eq: jobCode } },
      populate: ["companyLogo"],
      pagination: { limit: 1 },
    },
    tags: [`job-${jobCode}`],
  });
  return res.data?.[0] || null;
}

// ============================================================================
// PERSONALITIES (general)
// ============================================================================

export async function getPersonalities(params: { category?: string; limit?: number } = {}) {
  const filters: Record<string, unknown> = {};
  if (params.category) filters.category = { $eq: params.category };
  return fetchAPI<StrapiList<unknown>>("/personalities", {
    query: {
      filters,
      populate: ["avatar"],
      sort: ["views:desc"],
      pagination: { limit: params.limit || 50 },
    },
    tags: ["personalities"],
  });
}

/**
 * Server equivalent of usePersonalitiesCT for SSR (merged personalities + gov-personalities)
 */
export async function getPersonalitiesCT(): Promise<any[]> {
  try {
    const [pRes, gRes] = await Promise.all([
      fetchAPI<StrapiList<unknown>>("/personalities", {
        query: {
          "filters[isActive][$ne]": false,
          "pagination[limit]": 50,
          populate: "avatar",
          sort: "views:desc",
        },
      }),
      fetchAPI<StrapiList<unknown>>("/government-personalities", {
        query: {
          "filters[isActive][$ne]": false,
          "pagination[limit]": 200,
          sort: "views:desc",
        },
      }),
    ]);
    const personalities = pRes.data || [];
    const govPersonalities = gRes.data || [];
    const merged = [...personalities];
    for (const govP of govPersonalities as any[]) {
      const idx = merged.findIndex((p: any) => p.slug === govP.slug);
      if (idx >= 0) {
        merged[idx] = govP;
      } else {
        merged.push(govP);
      }
    }
    return merged;
  } catch (e) {
    console.error("[strapi] getPersonalitiesCT failed", e);
    return [];
  }
}

// Government mappers now shared via governmentData.ts (imported above)

export async function getGovernmentCoreMapped() {
  try {
    const [pRes, fRes] = await Promise.all([
      fetchAPI<StrapiList<unknown>>("/government-personalities", {
        query: {
          "pagination[limit]": 150,
          populate: "avatar",
          "filters[isActive][$ne]": false,
          sort: "name:asc",
        },
      }),
      fetchAPI<StrapiList<unknown>>("/government-functions", {
        query: { "pagination[limit]": 150, sort: "order:asc" },
      }),
    ]);
    return {
      personalities: (pRes.data || []).map(mapGovPersonality),
      functions: (fRes.data || []).map(mapGovFunction),
    };
  } catch (e) {
    console.error("[strapi] getGovernmentCoreMapped failed", e);
    return { personalities: [], functions: [] };
  }
}

export async function getCurrentMandatesMapped() {
  try {
    const mRes = await fetchAPI<StrapiList<unknown>>("/government-mandates", {
      query: {
        "pagination[limit]": 100,
        "filters[isCurrent][$eq]": true,
        populate: ["governmentFunction", "personality", "event"],
        sort: "startDate:desc",
      },
    });
    return (mRes.data || []).map(mapGovMandate);
  } catch (e) {
    console.error("[strapi] getCurrentMandatesMapped failed", e);
    return [];
  }
}

export async function getPaginatedGovernmentEventsMapped(page: number = 1, pageSize: number = 8) {
  try {
    const r = await fetchAPI<any>("/government-events", {
      query: {
        "pagination[page]": page,
        "pagination[pageSize]": pageSize,
        sort: "date:desc",
      },
    });
    const items = (r.data || []).map(mapGovEvent);
    const pg = r.meta?.pagination;
    return {
      items,
      pagination: pg ? { page: pg.page, pageSize: pg.pageSize, pageCount: pg.pageCount, total: pg.total } : null,
    };
  } catch (e) {
    console.error("[strapi] getPaginatedGovernmentEventsMapped failed", e);
    return { items: [], pagination: null };
  }
}

export async function getPersonalityBySlug(slug: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/personalities", {
    query: {
      filters: { slug: { $eq: slug } },
      populate: ["avatar"],
      pagination: { limit: 1 },
    },
    tags: [`personality-${slug}`],
  });
  return res.data?.[0] || null;
}

export async function getGovernmentEventsMapped() {
  try {
    const r = await fetchAPI<any>("/government-events", {
      query: {
        "pagination[limit]": 200,
        sort: "date:desc",
      },
    });
    return (r.data || []).map(mapGovEvent);
  } catch (e) {
    console.error("[strapi] getGovernmentEventsMapped failed", e);
    return [];
  }
}

export async function getMandatesForPersonalityMapped(slug: string) {
  if (!slug) return [];
  try {
    const r = await fetchAPI<any>("/government-mandates", {
      query: {
        "pagination[limit]": 100,
        "filters[personality][slug][$eq]": slug,
        populate: ["governmentFunction", "personality", "event"],
        sort: "startDate:desc",
      },
    });
    return (r.data || []).map(mapGovMandate);
  } catch (e) {
    console.error("[strapi] getMandatesForPersonalityMapped failed", e);
    return [];
  }
}

export async function getPersonalityDetailInitial(slug: string) {
  if (!slug) {
    return {
      ctPersonality: null,
      govCore: { personalities: [], functions: [] },
      personalityMandates: [],
      events: [],
      articles: [],
    };
  }
  try {
    const [ctPersonality, govCore, personalityMandates, events, articles] = await Promise.all([
      getPersonalityBySlug(slug),
      getGovernmentCoreMapped(),
      getMandatesForPersonalityMapped(slug),
      getGovernmentEventsMapped(),
      getMappedArticles({ limit: 8 }),
    ]);
    return {
      ctPersonality,
      govCore,
      personalityMandates,
      events,
      articles,
    };
  } catch (e) {
    console.error("[strapi] getPersonalityDetailInitial failed for", slug, e);
    return {
      ctPersonality: null,
      govCore: { personalities: [], functions: [] },
      personalityMandates: [],
      events: [],
      articles: [],
    };
  }
}

// ============================================================================
// GOVERNMENT (functions / personalities / events / mandates)
// ============================================================================

export async function getGovernmentFunctions() {
  return fetchAPI<StrapiList<unknown>>("/government-functions", {
    query: { sort: ["branch:asc", "order:asc"], pagination: { limit: 200 } },
    tags: ["gov-functions"],
  });
}

export async function getGovernmentPersonalities() {
  return fetchAPI<StrapiList<unknown>>("/government-personalities", {
    query: {
      populate: ["avatar"],
      sort: ["views:desc"],
      pagination: { limit: 200 },
    },
    tags: ["gov-personalities"],
  });
}

export async function getGovernmentPersonalityBySlug(slug: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/government-personalities", {
    query: {
      filters: { slug: { $eq: slug } },
      populate: ["avatar"],
      pagination: { limit: 1 },
    },
    tags: [`gov-personality-${slug}`],
  });
  return res.data?.[0] || null;
}

export async function getGovernmentEvents() {
  return fetchAPI<StrapiList<unknown>>("/government-events", {
    query: { sort: ["date:desc"], pagination: { limit: 100 } },
    tags: ["gov-events"],
  });
}

export async function getGovernmentMandates() {
  return fetchAPI<StrapiList<unknown>>("/government-mandates", {
    query: {
      populate: ["governmentFunction", "personality", "event"],
      sort: ["startDate:desc"],
      pagination: { limit: 500 },
    },
    tags: ["gov-mandates"],
  });
}

// ============================================================================
// FACT-CHECKS
// ============================================================================

export async function getFactChecks(params: { limit?: number } = {}) {
  return fetchAPI<StrapiList<unknown>>("/fact-checks", {
    query: {
      populate: ["image"],
      sort: ["publishedDate:desc"],
      pagination: { limit: params.limit || 50 },
    },
    tags: ["fact-checks"],
  });
}

export async function getFactCheckBySlug(slug: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/fact-checks", {
    query: {
      filters: { slug: { $eq: slug } },
      populate: ["image"],
      pagination: { limit: 1 },
    },
    tags: [`fact-check-${slug}`],
  });
  return res.data?.[0] || null;
}

// ============================================================================
// TENDERS
// ============================================================================

export async function getTenders(params: { limit?: number; sector?: string } = {}) {
  const filters: Record<string, unknown> = {};
  if (params.sector) filters.sector = { $containsi: params.sector };
  return fetchAPI<StrapiList<unknown>>("/tenders", {
    query: {
      filters,
      populate: ["document"],
      sort: ["publishDate:desc"],
      pagination: { limit: params.limit || 50 },
    },
    tags: ["tenders"],
  });
}

export async function getTenderByReference(reference: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/tenders", {
    query: {
      filters: { reference: { $eq: reference }, isActive: { $ne: false } },
      populate: ["document"],
      pagination: { limit: 1 },
    },
    tags: [`tender-${reference}`],
  });
  return res.data?.[0] || null;
}

export async function getLegalNotices(params: { limit?: number } = {}) {
  return fetchAPI<StrapiList<unknown>>("/legal-notices", {
    query: {
      filters: { isPublished: { $eq: true } },
      sort: ["publishDate:desc"],
      pagination: { limit: params.limit || 100 },
    },
    tags: ["legal-notices"],
  });
}

export async function getLegalNoticeTypes() {
  return fetchAPI<StrapiList<unknown>>("/legal-notice-types", {
    query: {
      sort: ["order:asc"],
      pagination: { limit: 50 },
    },
    tags: ["legal-notice-types"],
  });
}

// ============================================================================
// MULTIMEDIA
// ============================================================================

export async function getMultimediaItems(params: { type?: string; limit?: number } = {}) {
  const filters: Record<string, unknown> = {};
  if (params.type) filters.type = { $eq: params.type };
  return fetchAPI<StrapiList<unknown>>("/multimedia-items", {
    query: {
      filters,
      populate: ["thumbnailMedia"],
      sort: ["publishedDate:desc"],
      pagination: { limit: params.limit || 50 },
    },
    tags: ["multimedia"],
  });
}

// ============================================================================
// AD PACKAGES
// ============================================================================

export async function getAdPackages() {
  return fetchAPI<StrapiList<unknown>>("/ad-packages", {
    query: { sort: ["order:asc"], pagination: { limit: 50 } },
    tags: ["ad-packages"],
  });
}

// ============================================================================
// INSTITUTIONAL PAGES
// ============================================================================

export async function getInstitutionalPage(slug: string) {
  const res = await fetchAPI<StrapiList<unknown>>("/institutional-pages", {
    query: {
      filters: { slug: { $eq: slug } },
      pagination: { limit: 1 },
    },
    tags: [`institutional-${slug}`],
  });
  return res.data?.[0] || null;
}

export async function getInstitutionalPages() {
  return fetchAPI<StrapiList<unknown>>("/institutional-pages", {
    query: { pagination: { limit: 100 } },
    tags: ["institutional-pages"],
  });
}

// ============================================================================
// GLOBAL (single-type)
// ============================================================================

export async function getGlobal() {
  return fetchAPI<StrapiSingle<unknown>>("/global", {
    query: { populate: ["favicon"] },
    tags: ["global"],
  });
}
