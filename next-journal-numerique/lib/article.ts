import type { ArticleData } from "./mockArticles";
import { articlePlaceholderForRubric } from "./articleImages";
import { excerptFromHtml, prepareArticleBodyHtml } from "./article-body";
import { SPONSORED_ARTICLES_ENABLED } from "./sponsoredFlags";

/**
 * Shared (server + client) pure mappers for Strapi article responses.
 * Used to make home page (and others) able to render articles from server
 * for SEO, while keeping client hooks working.
 */

export function parseHtmlBody(html: string): string[] {
  if (!html?.trim()) return [];
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .split(/<\/?(?:p|h[1-6]|blockquote|li|div)[^>]*>/gi)
    .map((s) =>
      s
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter(Boolean);
}

export function createMediaUrl(strapiBase: string) {
  return function mediaUrl(m: any): string | undefined {
    if (!m) return undefined;
    if (typeof m === "string") {
      const trimmed = m.trim();
      if (!trimmed) return undefined;
      if (trimmed.startsWith("http")) return trimmed;
      return trimmed.startsWith("/") ? `${strapiBase}${trimmed}` : trimmed;
    }
    const url =
      m?.url ||
      m?.attributes?.url ||
      m?.data?.url ||
      m?.data?.attributes?.url;
    if (!url || typeof url !== "string") return undefined;
    if (url.startsWith("http")) return url;
    return `${strapiBase}${url}`;
  };
}

export function mapArticle(item: any, strapiBase: string): ArticleData {
  const mediaUrl = createMediaUrl(strapiBase);
  const authorName = item.author?.name || "Rédaction CT";
  const initials =
    item.author?.initials ||
    authorName
      .split(" ")
      .filter(Boolean)
      .map((s: string) => s[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  return {
    id: String(item.id),
    slug: item.slug,
    rubric: (item.rubric?.title || item.rubric?.name || "").toUpperCase(),
    rubricSlug: item.rubric?.slug || "",
    rubricColor: item.rubric?.primaryColor || item.rubric?.color || "#066833",
    isPremium: !!item.isPremium,
    isSponsored: SPONSORED_ARTICLES_ENABLED
      ? !!item.isSponsored
      : !!item.isSponsored || !!item.sponsoredBadgeActive,
    sponsoredBadgeActive: !!item.sponsoredBadgeActive,
    sponsoredCampaignId: item.sponsoredCampaignDocumentId ?? item.sponsoredCampaign?.documentId ?? undefined,
    sponsoredCampaignStatus: item.sponsoredCampaignStatus ?? item.sponsoredCampaign?.status ?? undefined,
    featuredUntil: item.featuredUntil ?? null,
    outboundLinks: Array.isArray(item.outboundLinks) ? item.outboundLinks : undefined,
    isFeatured:  !!item.isFeatured,
    isHighlight: !!item.isHighlight,
    isBreaking:  !!item.isBreaking,
    isArchived:  !!item.isArchived,
    publishedAt: item.publishedDate ?? item.publishedAt ?? null,
    title: item.title,
    subtitle: item.subtitle || "",
    author: {
      name: authorName,
      bio: item.author?.bio || "Journaliste Cameroon Tribune",
      avatar: initials,
    },
    date: item.publishedDate
      ? new Date(item.publishedDate).toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "",
    readTime: item.readTime ? `${item.readTime} min de lecture` : "",
    views: item.views ? String(item.views) : "0",
    subRubric: item.subRubric || "",
    region: item.region || undefined,
    imageCaption: item.imageCaption || "",
    image:
      (typeof item.imageUrl === "string" && item.imageUrl.trim()
        ? item.imageUrl.trim()
        : mediaUrl(item.cover) || articlePlaceholderForRubric(item.rubric?.slug)),
    bodyHtml:
      typeof item.body === "string" && item.body.trim()
        ? prepareArticleBodyHtml(item.body, strapiBase)
        : undefined,
    content: (() => {
      if (typeof item.body === "string" && item.body.trim()) {
        const excerpt = excerptFromHtml(item.body, 280);
        if (excerpt) return [excerpt];
        const parsed = parseHtmlBody(item.body);
        if (parsed.length > 0) return parsed;
      }
      if (typeof item.description === "string" && item.description.trim()) {
        return [item.description];
      }
      if (Array.isArray(item.content)) {
        if (item.content.every((c: any) => typeof c === "string")) {
          return item.content as string[];
        }
        return (item.content as any[])
          .filter((b: any) => b?.type === "paragraph" || b?.type === "heading")
          .map((b: any) =>
            ((b.children ?? []) as any[])
              .filter((c: any) => c?.type === "text")
              .map((c: any) => (c.text as string) ?? "")
              .join("")
          )
          .filter(Boolean);
      }
      if (typeof item.content === "string" && item.content.trim()) {
        return item.content.split("\n\n").filter(Boolean);
      }
      return [];
    })(),
    tags: Array.isArray(item.tags) ? item.tags : [],
  };
}

// ============================================================================
// RUBRICS (shared mapper for SSR)
// ============================================================================

export interface RubricConfig {
  slug: string;
  title: string;
  description: string;
  color: string;
  colorLight: string;
  subRubrics: string[];
  topArticles: string[];
  newsletterTitle: string;
  newsletterDesc: string;
  isVisible: boolean;
  order: number;
}

export function mapRubric(item: any): RubricConfig {
  return {
    slug: item.slug,
    title: item.title || item.slug,
    description: item.shortDescription || "",
    color: item.primaryColor || "#066833",
    colorLight: item.backgroundColor || "#F0FFF4",
    subRubrics: Array.isArray(item.subRubrics) ? ["Tout", ...item.subRubrics] : ["Tout"],
    topArticles: Array.isArray(item.topArticles) ? item.topArticles : [],
    newsletterTitle: item.newsletterTitle || `Newsletter ${item.title || ""}`,
    newsletterDesc: item.newsletterDescription || "",
    isVisible: item.isVisible !== false,
    order: item.order ?? 0,
  };
}

export function mapPersonality(item: any, strapiBase: string = process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337") {
  const sectorMap: Record<string, string> = {
    politique: "gouvernement",
    economie: "entreprises",
    sports: "sports",
    societe: "culture",
    culture: "culture",
    sciences: "education",
    international: "international",
  };
  const isGov = !!item.function && !!item.institution;
  return {
    id: item.slug || String(item.id || ""),
    name: item.name || "",
    function: item.role || item.function || "",
    institution: item.institution || item.category || "",
    sector: sectorMap[(item.category || "").toLowerCase()] || item.category || "gouvernement",
    photo: item.photo || (item.avatar?.url
      ? item.avatar.url.startsWith("http")
        ? item.avatar.url
        : `${strapiBase}${item.avatar.url}`
      : undefined),
    badge: (item.role || item.function || item.badge || "").split(",")[0].split(" ").slice(0, 2).join(" "),
    badgeColor: item.badgeColor || "#066833",
    trending: (item.views || 0) > 20000,
    views: item.views || 0,
    articlesCount: item.articlesCount || 0,
    lastActivity: Array.isArray(item.bio) ? item.bio[0] || "" : item.bio || "",
    lastActivityDate: "",
    tags: item.tags || [],
  };
}
