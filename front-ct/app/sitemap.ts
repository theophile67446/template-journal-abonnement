import type { MetadataRoute } from "next";

const BASE = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.cameroon-tribune.cm"
).replace(/\/$/, "");

const STRAPI =
  process.env.STRAPI_URL ||
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  "http://localhost:1337";

const TOKEN = process.env.STRAPI_API_TOKEN;

async function strapiGet<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${STRAPI}${path}`, {
      headers: TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {},
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    return res.json() as Promise<T>;
  } catch {
    return null;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();

  // ── Pages statiques ────────────────────────────────────────────────────────
  const statics: MetadataRoute.Sitemap = [
    { url: BASE, lastModified: now, changeFrequency: "hourly", priority: 1.0 },
    { url: `${BASE}/politique`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${BASE}/economie`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${BASE}/societe`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${BASE}/sports`, lastModified: now, changeFrequency: "hourly", priority: 0.9 },
    { url: `${BASE}/culture`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE}/international`, lastModified: now, changeFrequency: "hourly", priority: 0.8 },
    { url: `${BASE}/regions`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE}/presidentiel`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE}/fact-check`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${BASE}/gouvernement`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${BASE}/personnalites`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
    { url: `${BASE}/kiosque`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE}/multimedia`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${BASE}/emplois`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${BASE}/appels-offres`, lastModified: now, changeFrequency: "daily", priority: 0.5 },
    { url: `${BASE}/en-continu`, lastModified: now, changeFrequency: "always", priority: 0.8 },
    { url: `${BASE}/recherche`, lastModified: now, changeFrequency: "never", priority: 0.3 },
    { url: `${BASE}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  // ── Articles (max 5000, triés par date desc) ───────────────────────────────
  type StrapiResp = { data: { slug: string; updatedAt: string; publishedAt?: string | null }[]; meta: { pagination: { total: number; pageCount: number } } };

  const PAGE_SIZE = 100;
  const articleEntries: MetadataRoute.Sitemap = [];

  const first = await strapiGet<StrapiResp>(
    `/api/articles?fields[0]=slug&fields[1]=updatedAt&fields[2]=publishedAt` +
    `&filters[$or][0][isArchived][$null]=true&filters[$or][1][isArchived][$eq]=false&sort=publishedDate:desc` +
    `&pagination[page]=1&pagination[pageSize]=${PAGE_SIZE}`
  );

  if (first?.data) {
    const totalPages = Math.min(first.meta.pagination.pageCount, 50);

    const pages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) =>
        strapiGet<StrapiResp>(
          `/api/articles?fields[0]=slug&fields[1]=updatedAt` +
          `&filters[$or][0][isArchived][$null]=true&filters[$or][1][isArchived][$eq]=false&sort=publishedDate:desc` +
          `&pagination[page]=${i + 2}&pagination[pageSize]=${PAGE_SIZE}`
        )
      )
    );

    const allArticles = [first, ...pages].flatMap((p) => p?.data ?? []);
    for (const a of allArticles) {
      if (!a.slug) continue;
      articleEntries.push({
        url: `${BASE}/article/${a.slug}`,
        lastModified: a.updatedAt ?? now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return [...statics, ...articleEntries];
}
