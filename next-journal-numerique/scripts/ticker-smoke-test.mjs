/**
 * Smoke test ticker data layer (PROMPT 6.3) — no browser required.
 */
const STRAPI = process.env.NEXT_PUBLIC_STRAPI_URL || "https://srv1603650.hstgr.cloud:1338";

async function fetchLegacy() {
  const res = await fetch(
    `${STRAPI}/api/breaking-news-items?pagination[limit]=20&filters[isActive][$eq]=true&sort=order:asc`
  );
  if (!res.ok) throw new Error(`legacy ${res.status}`);
  return res.json();
}

async function fetchV2() {
  const res = await fetch(`${STRAPI}/api/breaking-news/active?channel=ticker&limit=20`);
  return { ok: res.ok, status: res.status, body: res.ok ? await res.json() : null };
}

async function fetchBreakingArticles() {
  const res = await fetch(
    `${STRAPI}/api/articles?filters[isBreaking][$eq]=true&filters[isArchived][$ne]=true&pagination[limit]=10&fields[0]=title&fields[1]=slug&sort=publishedDate:desc`
  );
  if (!res.ok) throw new Error(`articles ${res.status}`);
  return res.json();
}

function resolveCtaUrl(item) {
  if (item.ctaUrl) return item.ctaUrl;
  const slug = item.articleSlug ?? item.article?.slug;
  if (slug) return `/article/${slug}`;
  const external = item.externalUrl ?? item.link ?? item.url;
  return external ? String(external).trim() : undefined;
}

function sortItems(items) {
  const LEVEL = { urgent: 4, major: 3, info: 2, minor: 1 };
  const PRI = { critical: 4, elevated: 3, normal: 2 };
  return [...items].sort((a, b) => {
    const aS = a.priority ? PRI[a.priority] ?? 1 : LEVEL[a.level] ?? 0;
    const bS = b.priority ? PRI[b.priority] ?? 1 : LEVEL[b.level] ?? 0;
    if (bS !== aS) return bS - aS;
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

const legacy = await fetchLegacy();
const v2 = await fetchV2();
const articles = await fetchBreakingArticles();

const active = legacy.data || [];
const sorted = sortItems(
  active.map((b) => ({
    text: b.text,
    level: b.level || "info",
    order: b.order ?? 0,
    link: b.link,
  }))
);

console.log(JSON.stringify({
  strapi: STRAPI,
  legacyCount: active.length,
  legacyTopLevel: sorted[0]?.level ?? null,
  legacyFirstText: sorted[0]?.text?.slice(0, 60) ?? null,
  v2ApiStatus: v2.status,
  v2Available: v2.ok,
  breakingArticlesCount: (articles.data || []).length,
  sampleArticleMerge: (articles.data || []).slice(0, 2).map((a) => ({
    text: a.title,
    url: `/article/${a.slug}`,
  })),
}, null, 2));
