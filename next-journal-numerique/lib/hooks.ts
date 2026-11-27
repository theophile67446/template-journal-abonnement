"use client";

/**
 * React hooks browser-safe pour Strapi.
 * Chaque hook map la réponse Strapi v5 vers les interfaces locales
 * (Job, Edition, ArticleData, GovernmentPersonality, etc.) afin
 * que les pages existantes consomment les données dynamisées sans refactor lourd.
 */

import { useEffect, useState } from "react";
import type { Job } from "./jobData";
import { createMediaUrl, mapArticle as mapArticleShared, mapRubric, type RubricConfig as SharedRubricConfig } from "./article";
import { getYoutubeThumbnailUrl } from "./mediaUtils";
import { mapGovPersonality, mapGovFunction, mapGovEvent, mapGovMandate } from "./governmentData";
import type { Tender, TenderStatus } from "./tenderData";
import type { LegalNotice, LegalNoticeType } from "./legalNoticeData";
import type { FactCheckItem } from "./factCheckData";
import { mapFactCheckItem } from "./factCheckData";
import type { Edition, SubscriptionPlan } from "./kiosqueData";
import type { ArticleData } from "./mockArticles";
export type { ArticleData };
import type {
  GovernmentPersonality,
  GovernmentFunction,
  GovernmentMandate,
  GovernmentEvent,
} from "./governmentData";
import {
  Newspaper, FileText, Layers, Users, Star, BookOpen,
} from "lucide-react";
import {
  fetchActiveBreaking,
  sortBreakingTickerItems,
  pickTopBreakingAlert,
  isCriticalHeroAlert,
  BREAKING_LEGACY_ARTICLE_MERGE,
  type BreakingNewsItem,
} from "./breaking-news";
import {
  subscribeBreakingRefresh,
  useBreakingNewsStream,
} from "./breaking-news-stream";

export type { BreakingNewsItem };

const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";

// strapi-abonnement-numerique Strapi for real daily digital editions (kiosque/numérique)
// Set NEXT_PUBLIC_ABONNEMENT_API_URL in .env (e.g. http://localhost:1339 or the public Strapi URL for strapi-abonnement-numerique)
const ABONNEMENT_API_URL =
  process.env.NEXT_PUBLIC_ABONNEMENT_API_URL ||
  process.env.STRAPI_ABONNEMENT_NUMERIQUE_URL ||
  process.env.ABONNEMENT_API_URL ||
  "http://localhost:1337"; // strapi-abonnement-numerique Strapi (public for published editions). Aligns with project convention (port 1337 per docs). strapi-journal-numerique is 1338.

export const ABONNEMENT_BASE_URL =
  (typeof process !== "undefined" &&
    (process.env.NEXT_PUBLIC_ABONNEMENT_URL ||
     process.env.STRAPI_ABONNEMENT_NUMERIQUE_FRONT_URL ||
     process.env.ABONNEMENT_URL)) ||
  "http://localhost:3001"; // abonnement frontend base URL for deep links (e.g. /espace-abonne/lecture/{id} or /espace-abonne/kiosque). Set NEXT_PUBLIC_ABONNEMENT_URL for client bundles.

// ---------- core fetch ----------
async function api<T = any>(path: string): Promise<T> {
  const res = await fetch(`${STRAPI_URL}/api${path}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Strapi ${path} -> ${res.status}`);
  return res.json();
}

// Separate fetcher for strapi-abonnement-numerique (éditions numériques)
// Aligns with project convention: use STRAPI_ABONNEMENT_NUMERIQUE_URL (server/internal) or NEXT_PUBLIC_ABONNEMENT_API_URL (client/public for published content).
// Editions listing for "Édition du jour" etc. is public (no token needed for published).
async function apiAbonnement<T = any>(path: string): Promise<T> {
  const res = await fetch(`${ABONNEMENT_API_URL}/api${path}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Abonnement Strapi ${path} -> ${res.status}`);
  return res.json();
}

const mediaUrl = createMediaUrl(STRAPI_URL);

// ---------- generic hook ----------
function useResource<T>(load: () => Promise<T>, deps: any[] = []): {
  data: T | null;
  loading: boolean;
  error: Error | null;
} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    load()
      .then((d) => {
        if (!cancelled) setData(d);
      })
      .catch((e) => {
        if (!cancelled) setError(e as Error);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading, error };
}

// ============================================================================
// JOBS
// ============================================================================
function mapJob(item: any): Job {
  return {
    id: item.jobCode || String(item.id),
    title: item.title,
    company: item.company,
    companyLogo: mediaUrl(item.companyLogo),
    companyDescription: item.companyDescription || "",
    companyWebsite: item.companyWebsite || "",
    location: item.location || "",
    type: (item.type || "CDI") as Job["type"],
    sector: item.sector || "",
    publishDate: item.publishDate || "",
    deadline: item.deadline || "",
    experience: item.experience || "",
    salary: item.salary,
    description: item.description || "",
    featured: !!item.featured,
    isPremium: !!item.isPremium,
    isRemote: !!item.isRemote,
    tasks: Array.isArray(item.tasks) ? item.tasks : undefined,
    requirements: Array.isArray(item.requirements) ? item.requirements : undefined,
    benefits: Array.isArray(item.benefits) ? item.benefits : undefined,
    email: item.email,
  };
}

export function useJobs() {
  return useResource<Job[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/jobs?filters[isActive][$ne]=false&pagination[limit]=100&populate=companyLogo&sort[0]=featured:desc&sort[1]=publishDate:desc"
    );
    return (r.data || []).map(mapJob);
  });
}

export function useJob(jobCode: string) {
  return useResource<Job | null>(async () => {
    if (!jobCode) return null;
    const r = await api<{ data: any[] }>(
      `/jobs?filters[jobCode][$eq]=${encodeURIComponent(jobCode)}&populate=companyLogo`
    );
    const item = r.data?.[0];
    return item ? mapJob(item) : null;
  }, [jobCode]);
}

// ============================================================================
// KIOSQUE EDITIONS (source : strapi-abonnement-numerique via apiAbonnement)
// ============================================================================

// Résout l'URL de couverture depuis les champs strapi-abonnement-numerique
// coverUrl est déjà une URL absolue (R2 ou Strapi Cloud) — ne pas préfixer
function resolveAbonnementCover(root: any, baseUrl: string): string {
  // 1. coverUrl direct (string) — souvent une URL R2 absolue
  if (typeof root.coverUrl === "string" && root.coverUrl.trim()) {
    const u = root.coverUrl.trim();
    return u.startsWith("http") ? u : `${baseUrl}${u}`;
  }
  // 2. relation media "cover" (Strapi v5 style)
  const c = root.cover;
  if (c) {
    const url = c.url ?? c.data?.attributes?.url ?? c.data?.url;
    if (typeof url === "string" && url.trim()) {
      return url.startsWith("http") ? url : `${baseUrl}${url}`;
    }
  }
  // 3. champ pdf thumbnail via pdfUrl (fallback ultime)
  return "/images/ct.jpeg";
}

/** Formate le numéro d'édition pour affichage.
 * Priorité : 1) champ `num` de Strapi  2) extraction du motif "N" dans le titre  3) fallback titre
 * Retourne toujours un format "N° ..." ou "—" */
function formatEditionNum(root: any): string {
  // Priorité 1 : champ num dédié (nouveau champ Strapi)
  if (typeof root.num === "string" && root.num.trim().length > 0) {
    const raw = root.num.trim();
    // Strapi stocke "12845 / 4064" → affiche "N° 12.845 / 4064"
    return formatEditionNumDisplay(raw);
  }

  // Priorité 2 : titre contenant un numéro (ex: "Cameroon Tribune N12456" → "N° 12456")
  const title = (root.title as string) || "";
  const numMatch = title.match(/N[°º]?\s*(\d[\d.\s\/]*\d)/i);
  if (numMatch) {
    return formatEditionNumDisplay(numMatch[1].replace(/\s+/g, " ").trim());
  }

  // Priorité 3 : date dans le titre
  const dateMatch = title.match(/(\d{2}\/\d{2}\/\d{4})/);
  if (dateMatch) {
    return `N° ${dateMatch[1]}`;
  }

  // Fallback
  return `${root.typeLabel || root.type || "CT"}`;
}

/** Formate un numéro brut "12845 / 4064" en "N° 12.845 / 4.064" */
function formatEditionNumDisplay(raw: string): string {
  // On sépare les deux parties s'il y a un "/"
  const parts = raw.split("/");
  const formatted = parts
    .map((p) => {
      const num = parseInt(p.trim(), 10);
      if (isNaN(num)) return p.trim();
      return num.toLocaleString("fr-FR");
    })
    .join(" / ");
  return `N° ${formatted}`;
}

// Mappe une réponse strapi-abonnement-numerique vers Edition (interface kiosqueData)
function mapEdition(item: any): Edition {
  // strapi-abonnement-numerique fields: documentId, title, date, type, typeLabel,
  // pageCount, pages, coverUrl, cover (media), pdfUrl, pdf, deletedAt
  const root = item.attributes || item;

  // id = documentId Strapi (utilisé pour les liens lecture abonnement)
  const id = root.documentId || item.documentId || String(item.id || "");

  // Numéro d'édition affiché — priorité: champ num Strapi > extraction du titre > fallback
  const num = formatEditionNum(root);

  // Date de parution — strapi-abonnement-numerique retourne "DD/MM/YYYY" ou ISO
  let dateStr = root.date || root.publishDate || root.createdAt || new Date().toISOString();
  // Convertir "DD/MM/YYYY" → "YYYY-MM-DD" pour que new Date() parse correctement
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
    const [d, m, y] = dateStr.split("/");
    dateStr = `${y}-${m}-${d}`;
  }
  const pubRaw = new Date(dateStr);

  // Couverture
  const cover = resolveAbonnementCover(root, ABONNEMENT_API_URL);

  // Type → publication label (strapi-abonnement-numerique retourne "CT", "NYANGA", "CT WEEKEND" etc.)
  const typeMap: Record<string, Edition["publication"]> = {
    "ct": "Cameroon Tribune",
    "cameroon-tribune": "Cameroon Tribune",
    "cameroon tribune": "Cameroon Tribune",
    "ny": "Nyanga",
    "nyanga": "Nyanga",
    "ct-weekend": "CT Weekend",
    "ct weekend": "CT Weekend",
    "weekend": "CT Weekend",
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

export function useEditions(publication?: string) {
  return useResource<Edition[]>(async () => {
    // Filtre optionnel par type (Strapi v5 strapi-abonnement-numerique utilise "type" pas "publication")
    const typeMap: Record<string, string> = {
      "Cameroon Tribune": "ct",
      "Nyanga": "ny",
      "CT Weekend": "ct-weekend",
    };
    let filter = "";
    if (publication && publication !== "Toutes" && typeMap[publication]) {
      filter = `&filters[type][$eq]=${encodeURIComponent(typeMap[publication])}`;
    }
    const r = await apiAbonnement<{ data: any[] }>(
      `/editions?pagination[limit]=50&populate[0]=cover&sort=date:desc${filter}`
    );
    return (r.data || []).map((it: any) => mapEdition(it));
  }, [publication]);
}

export function useEdition(editionId: string) {
  return useResource<Edition | null>(async () => {
    if (!editionId) return null;
    // Cherche par documentId dans strapi-abonnement-numerique
    const r = await apiAbonnement<{ data: any[] }>(
      `/editions?filters[documentId][$eq]=${encodeURIComponent(editionId)}&populate[0]=cover&pagination[limit]=1`
    );
    const item = r.data?.[0];
    return item ? mapEdition(item) : null;
  }, [editionId]);
}

// ============================================================================
// SUBSCRIPTION PLANS
// ============================================================================
const PLAN_ICON: Record<string, any> = {
  "premium-articles": FileText,
  "journal-pdf": Newspaper,
  combine: Layers,
  "team-pack": Users,
  "corporate": Star,
  "default": BookOpen,
};

function mapPlan(item: any): SubscriptionPlan {
  return {
    id: item.code,
    name: item.name,
    tagline: item.tagline || "",
    icon: PLAN_ICON[item.code] || PLAN_ICON.default,
    color: item.color || "#0A8A43",
    bgLight: item.bgLight || "#F0FFF4",
    description: item.description || "",
    highlights: Array.isArray(item.highlights) ? item.highlights : [],
    pricing: {
      unit: item.pricingUnit ?? undefined,
      monthly: item.pricingMonthly ?? undefined,
      semester: item.pricingSemester ?? undefined,
      annual: item.pricingAnnual ?? 0,
    },
    type: (item.type || "individual") as SubscriptionPlan["type"],
    maxUsers: item.maxUsers ?? 1,
    popular: !!item.popular,
  };
}

export function useSubscriptionPlans() {
  return useResource<SubscriptionPlan[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/subscription-plans?pagination[limit]=50&sort=order:asc"
    );
    return (r.data || []).map(mapPlan);
  });
}

// ============================================================================
// PROMO CODES
// ============================================================================
export interface PromoCode {
  code: string;
  discountPercent: number;
  description: string;
  scope: string;
  validUntil?: string;
}

export function usePromoCodes() {
  return useResource<PromoCode[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/promo-codes?pagination[limit]=50&filters[isActive][$eq]=true"
    );
    return (r.data || []).map((p: any) => ({
      code: p.code,
      discountPercent: p.discountPercent ?? 0,
      description: p.description || "",
      scope: p.scope || "all",
      validUntil: p.validUntil,
    }));
  });
}

// ============================================================================
// ARTICLES
// ============================================================================

// Use shared pure mappers (also used server-side for SEO on home)
function mapArticle(item: any): ArticleData {
  return mapArticleShared(item, STRAPI_URL);
}

export function useArticle(slug: string) {
  return useResource<ArticleData | null>(async () => {
    const r = await api<{ data: any[] }>(
      `/articles?filters[slug][$eq]=${encodeURIComponent(slug)}&populate[0]=cover&populate[1]=author&populate[2]=rubric`
    );
    const item = r.data?.[0];
    if (!item?.publishedAt) return null;
    return item ? mapArticle(item) : null;
  }, [slug]);
}

export function useArticles(params: { rubric?: string; limit?: number; tag?: string } = {}) {
  return useResource<ArticleData[]>(async () => {
    const filter = params.rubric
      ? `&filters[rubric][slug][$eq]=${encodeURIComponent(params.rubric)}`
      : "";
    const tagFilter = params.tag
      ? `&filters[subRubric][$eq]=${encodeURIComponent(params.tag)}`
      : "";
    const r = await api<{ data: any[] }>(
      `/articles?pagination[limit]=${params.limit ?? 30}&populate[0]=cover&populate[1]=author&populate[2]=rubric&filters[$or][0][isArchived][$null]=true&filters[$or][1][isArchived][$eq]=false&sort[0]=isFeatured:desc&sort[1]=publishedDate:desc${filter}${tagFilter}`
    );
    return (r.data || []).map(mapArticle);
  }, [params.rubric, params.limit, params.tag]);
}

// ============================================================================
// GOVERNMENT
// ============================================================================
// mappers now imported from governmentData.ts (shared with server)

export interface GovernmentBundle {
  personalities: GovernmentPersonality[];
  functions: GovernmentFunction[];
  events: GovernmentEvent[];
  mandates: GovernmentMandate[];
}

export function useGovernment() {
  return useResource<GovernmentBundle>(async () => {
    const [pRes, fRes, eRes, mRes] = await Promise.all([
      api<{ data: any[] }>(
        "/government-personalities?pagination[limit]=200&populate=avatar&filters[isActive][$ne]=false"
      ),
      api<{ data: any[] }>(
        "/government-functions?pagination[limit]=200&sort=order:asc"
      ),
      api<{ data: any[] }>("/government-events?pagination[limit]=100"),
      api<{ data: any[] }>(
        "/government-mandates?pagination[limit]=500&populate[0]=governmentFunction&populate[1]=personality&populate[2]=event"
      ),
    ]);
    return {
      personalities: (pRes.data || []).map(mapGovPersonality),
      functions: (fRes.data || []).map(mapGovFunction),
      events: (eRes.data || []).map(mapGovEvent),
      mandates: (mRes.data || []).map(mapGovMandate),
    };
  });
}

// ============================================================================
// GOVERNMENT - Optimized & Paginated hooks for better UX/perf (progressive load, avoid loading 500+ mandates + 100 events at once)
// ============================================================================

export function useGovernmentCore() {
  // Lightweight reference data: personalities + functions (used for lookups, names, filters). ~200 each is acceptable as static-ish.
  return useResource<{ personalities: GovernmentPersonality[]; functions: GovernmentFunction[] }>(async () => {
    const [pRes, fRes] = await Promise.all([
      api<{ data: any[] }>(
        "/government-personalities?pagination[limit]=150&populate=avatar&filters[isActive][$ne]=false&sort=name:asc"
      ),
      api<{ data: any[] }>(
        "/government-functions?pagination[limit]=150&sort=order:asc"
      ),
    ]);
    return {
      personalities: (pRes.data || []).map(mapGovPersonality),
      functions: (fRes.data || []).map(mapGovFunction),
    };
  });
}

export function useCurrentMandates() {
  // Only current active mandates for the main "Composition actuelle" view. Much lighter initial payload.
  return useResource<GovernmentMandate[]>(async () => {
    const mRes = await api<{ data: any[] }>(
      "/government-mandates?pagination[limit]=100&filters[isCurrent][$eq]=true&populate[0]=governmentFunction&populate[1]=personality&populate[2]=event&sort=startDate:desc"
    );
    return (mRes.data || []).map(mapGovMandate);
  });
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: { page: number; pageSize: number; pageCount: number; total: number } | null;
}

export function usePaginatedGovernmentEvents(page: number = 1, pageSize: number = 8) {
  // Paginated + sorted events for progressive loading of the timeline. Clustering can be done client-side by year.
  return useResource<PaginatedResult<GovernmentEvent>>(async () => {
    const r = await api<{ data: any[]; meta?: any }>(
      `/government-events?pagination[page]=${page}&pagination[pageSize]=${pageSize}&sort=date:desc`
    );
    const items = (r.data || []).map(mapGovEvent);
    const pg = r.meta?.pagination;
    return {
      items,
      pagination: pg ? { page: pg.page, pageSize: pg.pageSize, pageCount: pg.pageCount, total: pg.total } : null,
    };
  }, [page, pageSize]);
}

export function useAllMandatesForTools(enabled = true) {
  // Heavy: full history mandates. Only call this when user opens advanced tools (comparison, full history explorer).
  // Prevents loading 500 records on every page visit.
  return useResource<GovernmentMandate[]>(async () => {
    if (!enabled) return [];
    const mRes = await api<{ data: any[] }>(
      "/government-mandates?pagination[limit]=500&populate[0]=governmentFunction&populate[1]=personality&populate[2]=event&sort=startDate:desc"
    );
    return (mRes.data || []).map(mapGovMandate);
  }, [enabled]);
}

// ============================================================================
// BREAKING NEWS
// ============================================================================

export function useBreakingNews() {
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => subscribeBreakingRefresh(() => setRefreshKey((k) => k + 1)), []);
  useBreakingNewsStream();

  return useResource<BreakingNewsItem[]>(async () => {
    const items = await fetchActiveBreaking("ticker");
    return sortBreakingTickerItems(items) as BreakingNewsItem[];
  }, [refreshKey]);
}

export function useBreakingBanner() {
  return useResource<BreakingNewsItem | null>(async () => {
    const items = await fetchActiveBreaking("banner");
    return pickTopBreakingAlert(items);
  });
}

export function useBreakingHero() {
  return useResource<BreakingNewsItem | null>(async () => {
    const items = await fetchActiveBreaking("hero");
    const top = pickTopBreakingAlert(items);
    if (!top || !isCriticalHeroAlert(top)) return null;
    return top;
  });
}

export function useBreakingPopup() {
  return useResource<BreakingNewsItem | null>(async () => {
    const items = await fetchActiveBreaking("popup");
    return pickTopBreakingAlert(items);
  });
}

export function useBreakingArticles() {
  return useResource<{ text: string; url: string }[]>(async () => {
    if (!BREAKING_LEGACY_ARTICLE_MERGE) return [];
    const r = await api<{ data: any[] }>(
      "/articles?filters[isBreaking][$eq]=true&filters[$or][0][isArchived][$null]=true&filters[$or][1][isArchived][$eq]=false&pagination[limit]=10&fields[0]=title&fields[1]=slug&sort=publishedDate:desc"
    );
    return (r.data || []).map((item: any) => ({
      text: item.title || "",
      url: `/article/${item.slug}`,
    }));
  });
}

// ============================================================================
// FACT-CHECKS / TENDERS / MULTIMEDIA / AD PACKAGES / PERSONALITIES
// ============================================================================
export function useFactChecks() {
  return useResource<FactCheckItem[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/fact-checks?filters[$or][0][isArchived][$null]=true&filters[$or][1][isArchived][$eq]=false&pagination[limit]=100&populate=image&sort=publishedDate:desc"
    );
    return (r.data || []).map((item) => mapFactCheckItem(item));
  });
}

export function useFactCheck(slug: string) {
  return useResource<FactCheckItem | null>(async () => {
    if (!slug) return null;
    const r = await api<{ data: any[] }>(
      `/fact-checks?filters[slug][$eq]=${encodeURIComponent(slug)}&filters[$or][0][isArchived][$null]=true&filters[$or][1][isArchived][$eq]=false&populate=image`
    );
    const item = r.data?.[0];
    return item ? mapFactCheckItem(item) : null;
  }, [slug]);
}

const TENDER_STATUS_LABELS: Record<string, TenderStatus> = {
  ouvert: "Ouvert",
  "en-evaluation": "En évaluation",
  attribue: "Attribué",
  clos: "Clos",
};

function deriveTenderStatus(item: any): TenderStatus {
  if (item.status && TENDER_STATUS_LABELS[item.status]) {
    return TENDER_STATUS_LABELS[item.status];
  }
  if (item.deadline) {
    const end = new Date(item.deadline);
    end.setHours(23, 59, 59, 999);
    if (end < new Date()) return "Clos";
  }
  return "Ouvert";
}

function mapTender(item: any): Tender {
  return {
    id: item.reference || String(item.id || ""),
    reference: item.reference || "",
    title: item.title || "",
    slug: item.slug || item.reference || "",
    organization: item.issuer || "",
    sector: item.sector || "",
    publishDate: item.publishDate || "",
    deadline: item.deadline || "",
    location: item.location || "",
    status: deriveTenderStatus(item),
    description: item.description || "",
    estimatedAmount: item.estimatedAmount || "",
    documentsUrl: item.documentsUrl || undefined,
    contactEmail: item.contactEmail || undefined,
    documentUrl: mediaUrl(item.document),
  };
}

export function useTenders() {
  return useResource<Tender[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/tenders?filters[isActive][$ne]=false&pagination[limit]=100&populate=document&sort=publishDate:desc"
    );
    return (r.data || []).map(mapTender);
  });
}

export function useTender(reference: string) {
  return useResource<Tender | null>(async () => {
    if (!reference) return null;
    const r = await api<{ data: any[] }>(
      `/tenders?filters[reference][$eq]=${encodeURIComponent(reference)}&filters[isActive][$ne]=false&populate=document`
    );
    const item = r.data?.[0];
    return item ? mapTender(item) : null;
  }, [reference]);
}

function mapLegalNoticeType(item: any): LegalNoticeType {
  return {
    code: item.code || "",
    label: item.label || "",
    description: item.description || "",
    priceFcf: item.priceFcf ?? 0,
    order: item.order ?? 0,
  };
}

function mapLegalNotice(item: any, typeLabels: Record<string, string>): LegalNotice {
  const noticeType = item.noticeType || "";
  return {
    id: item.reference || String(item.id || ""),
    reference: item.reference || "",
    title: item.title || "",
    slug: item.slug || item.reference || "",
    noticeType,
    noticeTypeLabel: typeLabels[noticeType] || noticeType,
    companyName: item.companyName || "",
    publishDate: item.publishDate || "",
    summary: item.summary || "",
    body: item.body || item.summary || "",
  };
}

export function useLegalNoticeTypes() {
  return useResource<LegalNoticeType[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/legal-notice-types?pagination[limit]=50&sort=order:asc"
    );
    return (r.data || []).map(mapLegalNoticeType);
  });
}

export function useLegalNotices() {
  return useResource<LegalNotice[]>(async () => {
    const [noticesRes, typesRes] = await Promise.all([
      api<{ data: any[] }>(
        "/legal-notices?filters[isPublished][$eq]=true&pagination[limit]=100&sort=publishDate:desc"
      ),
      api<{ data: any[] }>("/legal-notice-types?pagination[limit]=50"),
    ]);
    const typeLabels: Record<string, string> = {};
    for (const t of typesRes.data || []) {
      if (t.code) typeLabels[t.code] = t.label || t.code;
    }
    return (noticesRes.data || []).map((n) => mapLegalNotice(n, typeLabels));
  });
}

function mapMultimediaItem(item: any) {
  let thumbnail =
    (typeof item.thumbnail === "string" && item.thumbnail.trim()
      ? item.thumbnail.trim()
      : mediaUrl(item.thumbnailMedia)) || "";

  // Auto-generer le poster YouTube si aucune miniature n'est disponible
  if (!thumbnail && item.type === "video" && typeof item.mediaUrl === "string") {
    const ytThumb = getYoutubeThumbnailUrl(item.mediaUrl);
    if (ytThumb) thumbnail = ytThumb;
  }

  return {
    id: String(item.id),
    documentId: item.documentId || "",
    slug: item.slug || String(item.id),
    title: item.title || "",
    type: (["video", "podcast", "gallery", "live"] as const).includes(item.type)
      ? (item.type as "video" | "podcast" | "gallery" | "live")
      : "video",
    category: item.category || item.tags?.[0] || "",
    description: item.description || "",
    duration: item.duration || "",
    date: item.publishedDate
      ? new Date(item.publishedDate).toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      : "",
    publishedDate: item.publishedDate || "",
    thumbnail,
    mediaUrl: item.mediaUrl || "",
    views: item.views ?? 0,
    isFeatured: !!item.isFeatured,
    isPremium: !!item.isPremium,
    sourceLabel: item.sourceLabel || "Cameroon Tribune",
    tags: Array.isArray(item.tags) ? item.tags : [],
    galleryImages: Array.isArray(item.galleryImages)
      ? item.galleryImages.map((img: any) => ({
          id: img.id,
          url: mediaUrl(img) || img.url || "",
          caption: img.caption || img.alternativeText || "",
        }))
      : [],
  };
}

export function useMultimedia() {
  return useResource<any[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/multimedia-items?pagination[limit]=100&populate[0]=thumbnailMedia&populate[1]=galleryImages&sort[0]=isFeatured:desc&sort[1]=publishedDate:desc"
    );
    return (r.data || []).map(mapMultimediaItem);
  });
}

export function useMultimediaItem(documentId: string) {
  return useResource<any | null>(async () => {
    if (!documentId) return null;
    // Strapi v5 : cherche par documentId puis par id numérique en fallback
    const r = await api<{ data: any[] }>(
      `/multimedia-items?filters[documentId][$eq]=${encodeURIComponent(documentId)}&populate=thumbnailMedia&pagination[limit]=1`
    );
    const item = r.data?.[0];
    if (item) return mapMultimediaItem(item);
    // Fallback : id numérique
    if (/^\d+$/.test(documentId)) {
      const r2 = await api<{ data: any }>(`/multimedia-items/${documentId}?populate=thumbnailMedia`);
      if (r2.data) return mapMultimediaItem(r2.data);
    }
    return null;
  }, [documentId]);
}

export function useAdPackages() {
  return useResource<any[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/ad-packages?pagination[limit]=50&sort=order:asc"
    );
    return (r.data || []).map((ad: any) => ({
      id: String(ad.id),
      code: ad.code || "",
      name: ad.name || "",
      placement: ad.placement || "",
      placementKey: mapPlacementKey(ad.placementKey || ad.placement || ""),
      format: ad.format || "",
      description: ad.description || "",
      pricingMonthly: ad.pricingMonthly ?? null,
      pricingWeekly: ad.pricingWeekly ?? null,
      cpm: ad.cpm ?? null,
      audience: ad.audience || "",
      isPremium: !!ad.isPremium,
      order: ad.order ?? 0,
      isActive: !!ad.isActive,
      advertiser: ad.advertiser || "",
      headline: ad.headline || ad.name || "",
      body: ad.body || ad.description || "",
      ctaLabel: ad.ctaLabel || "En savoir plus",
      ctaUrl: ad.ctaUrl || "/publicite",
      imageUrl: ad.imageUrl || "",
      backgroundColor: ad.backgroundColor || "#0A8A43",
      textColor: ad.textColor || "#FFFFFF",
      startsAt: ad.startsAt || null,
      endsAt: ad.endsAt || null,
      impressions: ad.impressions ?? 0,
      isSimpleImage: false,
    }));
  });
}

function mapPlacementKey(strapiPlacement: string): string {
  // Map pour supporter:
  // - les nouvelles clés strictes impeccables (header-leaderboard etc.)
  // - les anciennes valeurs humaines ou génériques (migration / données legacy)
  // Toujours retourner la clé stricte finale utilisée par le front et pickCampaign.
  if (!strapiPlacement) return "";
  const p = strapiPlacement.toLowerCase().trim().replace(/[_ ]/g, "-");
  const MAP: Record<string, string> = {
    // legacy / humain -> strict
    "banniere-haute": "header-leaderboard",
    "rectangle-milieu": "home-mrec",
    "sidebar": "sidebar-skyscraper",
    "in-article": "article-incontent",
    "article-sponsorise": "article-incontent",
    "mobile-banner": "header-leaderboard",
    "leaderboard": "header-leaderboard",
    "mrec": "home-mrec",
    "content-leaderboard": "home-leaderboard",
    "header-leaderboard": "header-leaderboard",
    "home-leaderboard": "home-leaderboard",
    "home-mrec": "home-mrec",
    "rubrique-mrec": "rubrique-mrec",
    "article-incontent": "article-incontent",
    "article-sidebar": "article-sidebar",
    "sidebar-skyscraper": "sidebar-skyscraper",
    "newsletter": "newsletter",
  };
  return MAP[p] || p; // si déjà une nouvelle clé non listée, la garder telle quelle
}

export function useActiveReservations() {
  return useResource<any[]>(async () => {
    const today = new Date().toISOString().split("T")[0];
    try {
      const r = await api<{ data: any[] }>(
        `/ad-reservations?filters[booking_status][$in][0]=pending&filters[booking_status][$in][1]=confirmed&filters[booking_status][$in][2]=active&pagination[limit]=50&populate[0]=ad_space&populate[1]=advertiser`
      );
      return (r.data || [])
        .filter((res: any) => {
          const start = res.start_date ? res.start_date : null;
          const end = res.end_date ? res.end_date : null;
          return (!start || start <= today) && (!end || end >= today);
        })
        .map((res: any) => ({
          id:            String(res.id),
          documentId:    res.documentId,
          placement:     res.ad_space?.placement  || "",
          placementKey:  mapPlacementKey( res.ad_space?.placementKey || res.ad_space?.placement || "" ),
          format:        res.ad_space?.format     || "",
          isActive:      true,
          advertiser:    res.advertiser?.company_name || "",
          headline:      res.headline              || "",
          body:          res.body                  || "",
          ctaLabel:      res.cta_label             || "En savoir plus",
          ctaUrl:        res.link_url              || "/publicite",
          imageUrl:      res.image_url             || "",
          isSimpleImage: !!res.is_simple_image,
          backgroundColor: res.background_color   || "#0A8A43",
          textColor:     res.text_color            || "#FFFFFF",
          startsAt:      res.start_date ? `${res.start_date}T00:00:00.000Z` : null,
          endsAt:        res.end_date   ? `${res.end_date}T23:59:59.000Z`   : null,
        }));
    } catch {
      return [];
    }
  });
}

export function usePersonalitiesCT() {
  return useResource<any[]>(async () => {
    const [pRes, gRes] = await Promise.all([
      api<{ data: any[] }>(
        "/personalities?filters[isActive][$ne]=false&pagination[limit]=50&populate=avatar&sort=views:desc"
      ),
      api<{ data: any[] }>(
        "/government-personalities?filters[isActive][$ne]=false&pagination[limit]=200&populate=avatar&sort=views:desc"
      ),
    ]);

    const personalities = pRes.data || [];
    const govPersonalities = gRes.data || [];

    // Fusionner : government-personalities remplacent les personalities du même slug
    const merged = [...personalities];
    for (const govP of govPersonalities) {
      const idx = merged.findIndex((p: any) => p.slug === govP.slug);
      if (idx >= 0) {
        merged[idx] = govP;
      } else {
        merged.push(govP);
      }
    }

    return merged;
  });
}

/** Personnalités gouvernement uniquement (pour la section d'accueil). */
export function useGovPersonalitiesHome() {
  return useResource<GovernmentPersonality[]>(async () => {
    const res = await api<{ data: any[] }>(
      "/government-personalities?filters[isActive][$ne]=false&pagination[limit]=20&populate=avatar&sort=views:desc"
    );
    return (res.data || []).map(mapGovPersonality);
  });
}

export function usePersonality(slug: string) {
  return useResource<any | null>(async () => {
    if (!slug) return null;
    const r = await api<{ data: any[] }>(
      `/personalities?filters[slug][$eq]=${encodeURIComponent(slug)}&populate=avatar`
    );
    return r.data?.[0] || null;
  }, [slug]);
}

export function useInstitutionalPage(slug: string) {
  return useResource<any | null>(async () => {
    const r = await api<{ data: any[] }>(
      `/institutional-pages?filters[slug][$eq]=${encodeURIComponent(slug)}`
    );
    return r.data?.[0] || null;
  }, [slug]);
}

// ============================================================================
// RUBRICS
// ============================================================================
// Use shared mapper
export type RubricConfig = SharedRubricConfig;

export function useRubrics() {
  return useResource<RubricConfig[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/rubrics?pagination[limit]=50&sort=order:asc"
    );
    return (r.data || []).map(mapRubric);
  });
}

export function useRubric(slug: string) {
  return useResource<RubricConfig | null>(async () => {
    if (!slug) return null;
    const r = await api<{ data: any[] }>(
      `/rubrics?filters[slug][$eq]=${encodeURIComponent(slug)}`
    );
    const item = r.data?.[0];
    return item ? mapRubric(item) : null;
  }, [slug]);
}

interface SearchResults {
  articles: any[];
  jobs: any[];
  personalities: any[];
  editions: any[];
  query: string;
}

export function useConsolidatedSearch(query: string) {
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults(null);
      return;
    }

    setLoading(true);
    setError(null);

    api<SearchResults>(`/search?q=${encodeURIComponent(query)}&limit=30`)
      .then((data) => {
        setResults(data);
      })
      .catch((err) => {
        setError(err.message);
        setResults(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [query]);

  return { results, loading, error };
}

// ─── Contact & Aide ───────────────────────────────────────────────────────────

export function useContactServices() {
  return useResource<any[]>(async () => {
    const res = await fetch("/api/contact-services");
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  });
}

export function useFaqs() {
  return useResource<any[]>(async () => {
    const res = await fetch("/api/faqs");
    if (!res.ok) return [];
    const json = await res.json();
    return json.data || [];
  });
}

// ─── Archives ────────────────────────────────────────────────────────────────

export function useArchiveCollections(category?: string) {
  return useResource<any[]>(async () => {
    const catFilter = category ? `&filters[category][$eq]=${encodeURIComponent(category)}` : "";
    const r = await api<{ data: any[] }>(
      `/archive-collections?filters[isPublished][$eq]=true&sort=sortOrder:asc&populate=coverImage&pagination[limit]=20${catFilter}`
    );
    return r.data || [];
  }, [category ?? ""]);
}

export function useArchiveItems(collectionDocumentId?: string) {
  return useResource<any[]>(async () => {
    const colFilter = collectionDocumentId
      ? `&filters[collection][documentId][$eq]=${encodeURIComponent(collectionDocumentId)}`
      : "";
    const r = await api<{ data: any[] }>(
      `/archive-items?filters[isPublished][$eq]=true&sort=sortOrder:asc&populate=image&pagination[limit]=50${colFilter}`
    );
    return r.data || [];
  }, [collectionDocumentId ?? ""]);
}

// ─── Newsletter topics (public) ───────────────────────────────────────────────

export function useNewsletterTopics() {
  return useResource<any[]>(async () => {
    const r = await api<{ data: any[] }>(
      "/newsletter-topics?filters[isActive][$eq]=true&sort=sortOrder:asc&pagination[limit]=20"
    );
    return r.data || [];
  });
}

export function useNewsletterStats() {
  return useResource<{ activeCount: number }>(async () => {
    const r = await api<{ meta: { pagination: { total: number } } }>(
      "/newsletter-subscribers?filters[isActive][$eq]=true&filters[isConfirmed][$eq]=true&pagination[limit]=1"
    );
    return { activeCount: r.meta?.pagination?.total ?? 0 };
  });
}
