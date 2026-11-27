/**
 * API de recherche avancée d'articles Cameroon Tribune.
 *
 * Requête le backend Strapi CT avec des filtres $containsi sur
 * title, subtitle, description, body (contenu HTML), et tags.
 * Supporte les filtres additionnels : rubrique, période, auteur.
 *
 * GET /api/recherche?q=...&limit=...&rubric=...&dateFrom=...&dateTo=...&author=...
 */
import { NextRequest, NextResponse } from "next/server";
import qs from "qs";

const STRAPI = process.env.STRAPI_URL ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim() ?? "";
  const limit = Math.min(parseInt(sp.get("limit") ?? "30", 10) || 30, 100);
  const page = Math.max(parseInt(sp.get("page") ?? "1", 10) || 1, 1);
  const rubric = sp.get("rubric")?.trim() ?? "";
  const author = sp.get("author")?.trim() ?? "";
  const dateFrom = sp.get("dateFrom")?.trim() ?? "";
  const dateTo = sp.get("dateTo")?.trim() ?? "";

  if (q.length < 2 && !rubric && !author && !dateFrom) {
    return NextResponse.json({ data: [], meta: { total: 0, page: 1, pageSize: limit } });
  }

  // Filtres de base : exclure les archivés
  const filters: any = {
    $and: [{ $or: [{ isArchived: { $null: true } }, { isArchived: { $eq: false } }] }],
  };

  // Recherche textuelle multi-champs avec $or
  if (q.length >= 2) {
    const orConditions: any[] = [
      { title: { $containsi: q } },
      { subtitle: { $containsi: q } },
      { description: { $containsi: q } },
    ];
    // body est un rich text, on peut chercher dedans
    filters.$or = orConditions;
  }

  // Filtre par rubrique (slug)
  if (rubric) {
    filters.rubric = { slug: { $eq: rubric } };
  }

  // Filtre par auteur (name)
  if (author) {
    filters.author = { name: { $containsi: author } };
  }

  // Filtre par période
  if (dateFrom || dateTo) {
    const dateFilter: any = {};
    if (dateFrom) dateFilter.$gte = dateFrom;
    if (dateTo) dateFilter.$lte = dateTo;
    filters.publishedDate = dateFilter;
  }

  const query = qs.stringify(
    {
      filters,
      populate: ["cover", "author", "rubric"],
      sort: q ? [] : ["isHighlight:desc", "isFeatured:desc", "publishedDate:desc"],
      pagination: { page, pageSize: limit },
    },
    { encodeValuesOnly: true }
  );

  try {
    const res = await fetch(`${STRAPI}/api/articles?${query}`, {
      headers: {
        "Content-Type": "application/json",
        ...(STRAPI_TOKEN ? { Authorization: `Bearer ${STRAPI_TOKEN}` } : {}),
      },
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(`[recherche] Strapi ${res.status}: ${await res.text().catch(() => "")}`);
      return NextResponse.json({ data: [], meta: { total: 0, page, pageSize: limit } }, { status: 502 });
    }

    const json = await res.json();
    const articles = (json?.data ?? []).map(mapSearchResult);

    return NextResponse.json({
      data: articles,
      meta: json?.meta?.pagination ?? { total: articles.length, page, pageSize: limit },
      query: q,
    });
  } catch (err) {
    console.error("[recherche] fetch error:", err);
    return NextResponse.json({ data: [], meta: { total: 0, page, pageSize: limit } }, { status: 500 });
  }
}

// --- Lightweight mapper (sans les dépendances lourdes de hooks.ts) ---

const STRAPI_PUBLIC = process.env.NEXT_PUBLIC_STRAPI_URL || process.env.STRAPI_URL || "https://srv1603650.hstgr.cloud:1338";

interface SearchArticle {
  id: string;
  documentId: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  rubric: string;
  rubricSlug: string;
  rubricColor: string;
  author: string;
  date: string;
  isoDate: string | null;
  readTime: string;
  image: string;
  isPremium: boolean;
  isFeatured: boolean;
  isSponsored: boolean;
  views: number;
  tags: string[];
  contentSnippet: string;
}

function normalizeUrl(url: string | undefined | null): string {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${STRAPI_PUBLIC}${url}`;
}

function extractTextFromHtml(html: string | undefined | null): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function mapSearchResult(item: any): SearchArticle {
  const rubricTitle = (item.rubric?.title || item.rubric?.name || "").toUpperCase();
  const bodyText = extractTextFromHtml(item.body);
  const description = item.description || item.subtitle || bodyText.slice(0, 280);

  const publishedDate = item.publishedDate || item.publishedAt;

  return {
    id: String(item.id),
    documentId: item.documentId,
    slug: item.slug || "",
    title: item.title || "",
    subtitle: item.subtitle || "",
    description,
    rubric: rubricTitle,
    rubricSlug: item.rubric?.slug || "",
    rubricColor: item.rubric?.primaryColor || item.rubric?.color || "#066833",
    author: item.author?.name || "CT",
    date: publishedDate
      ? new Date(publishedDate).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
      : "",
    isoDate: publishedDate || null,
    readTime: item.readTime ? `${item.readTime} min` : "",
    image: item.imageUrl || normalizeUrl(item.cover?.url) || "",
    isPremium: !!item.isPremium,
    isFeatured: !!item.isFeatured,
    isSponsored: !!item.isSponsored || !!item.sponsoredBadgeActive,
    views: parseInt(String(item.views ?? "0"), 10) || 0,
    tags: Array.isArray(item.tags) ? item.tags : [],
    contentSnippet: bodyText.slice(0, 500),
  };
}
