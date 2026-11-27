import "server-only";

import type { Edition, SubscriptionOffer } from "@/lib/data";
import { ASSETS, formatCurrency, parseCurrencyAmount } from "@/lib/data";
import { getFallbackAppData } from "@/lib/fallback-app-data";
import {
  fetchCtPremiumArticleTeasers,
  type CtArticleMeta,
} from "@/lib/ct-articles";
import {
  buildStrapiHeaders,
  fetchWithTimeout,
  parseStrapiJson,
  strapiBaseUrl,
  strapiReaderFetch,
} from "@/lib/reader-strapi";

export type LandingEdition = {
  id: string;
  title: string;
  date: string;
  typeLabel: string;
  cover: string;
  pages: number;
};

export type LandingData = {
  offers: SubscriptionOffer[];
  editions: LandingEdition[];
  premiumArticles: CtArticleMeta[];
  featuredEdition: LandingEdition | null;
};

type StrapiList<T> = {
  data?: T[];
};

type StrapiRaw = Record<string, unknown>;

function unwrapStrapiEntity(raw: StrapiRaw): StrapiRaw {
  if (!raw || typeof raw !== "object") return {};
  if (raw.attributes && typeof raw.attributes === "object") {
    return {
      ...(raw.attributes as StrapiRaw),
      documentId: raw.documentId ?? (raw.attributes as StrapiRaw).documentId ?? raw.id,
      id: raw.id ?? (raw.attributes as StrapiRaw).id,
    };
  }
  return raw;
}

function resolveMediaUrl(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  const url = value.trim();
  if (/^(https?:\/\/|data:|blob:)/i.test(url)) return url;
  if (url.startsWith("/uploads")) return `${strapiBaseUrl}${url}`;
  if (url.startsWith("/")) return `${strapiBaseUrl}${url}`;
  return `${strapiBaseUrl}/uploads/${url.replace(/^\/+/, "")}`;
}

function mapOfferRow(row: StrapiRaw): SubscriptionOffer {
  const record = unwrapStrapiEntity(row);
  const priceRaw = record.priceNum ?? record.price;
  const priceNum = parseCurrencyAmount(
    typeof priceRaw === "string" || typeof priceRaw === "number" ? priceRaw : undefined
  );
  return {
    id: String(record.documentId ?? record.id ?? ""),
    name: typeof record.name === "string" ? record.name : "Offre",
    duration: typeof record.duration === "string" ? record.duration : "",
    durationMonths: typeof record.durationMonths === "number" ? record.durationMonths : 0,
    price: typeof record.price === "string" ? record.price : formatCurrency(priceNum),
    priceNum,
    active: record.active !== false,
    description: typeof record.description === "string" ? record.description : "",
    billingType:
      record.billingType === "organization" || record.billingType === "both"
        ? record.billingType
        : "individual",
    defaultSeatCount:
      typeof record.defaultSeatCount === "number" ? record.defaultSeatCount : 1,
    pricePerSeat:
      typeof record.pricePerSeat === "number" ? record.pricePerSeat : undefined,
    maxSeats: typeof record.maxSeats === "number" ? record.maxSeats : undefined,
  };
}

function sortActiveOffers(offers: SubscriptionOffer[]): SubscriptionOffer[] {
  return offers
    .filter((offer) => offer.id && offer.active)
    .sort((a, b) => a.durationMonths - b.durationMonths);
}

async function fetchOffersFromPlatformState(): Promise<SubscriptionOffer[] | null> {
  try {
    const res = await fetchWithTimeout(`${strapiBaseUrl}/api/platform-state/bootstrap`, {
      headers: buildStrapiHeaders(),
      cache: "no-store",
    });
    if (!res.ok) {
      console.warn(`[landing-data] platform-state bootstrap ${res.status}`);
      return null;
    }
    const payload = await parseStrapiJson<{ data?: { offers?: StrapiRaw[] } }>(res);
    const rows = Array.isArray(payload?.data?.offers) ? payload.data.offers : [];
    const offers = rows.map(mapOfferRow);
    return offers.length > 0 ? sortActiveOffers(offers) : null;
  } catch (error) {
    console.warn("[landing-data] platform-state bootstrap failed:", error);
    return null;
  }
}

function mapEditionRow(row: StrapiRaw): LandingEdition {
  const coverField = row.cover;
  let coverRaw: unknown = row.coverUrl;
  if (coverField && typeof coverField === "object") {
    const coverObj = coverField as StrapiRaw;
    coverRaw = coverObj.url ?? coverObj.coverUrl;
  } else if (typeof coverField === "string") {
    coverRaw = coverField;
  }
  const cover = resolveMediaUrl(coverRaw) || ASSETS.ctCover1;

  return {
    id: String(row.documentId ?? row.id ?? ""),
    title: typeof row.title === "string" ? row.title : "Édition",
    date: typeof row.date === "string" ? row.date : "",
    typeLabel:
      typeof row.typeLabel === "string"
        ? row.typeLabel
        : typeof row.type === "string"
          ? row.type
          : "Cameroon Tribune",
    cover,
    pages:
      typeof row.pageCount === "number"
        ? row.pageCount
        : typeof row.pages === "number"
          ? row.pages
          : 24,
  };
}

async function fetchActiveOffers(): Promise<SubscriptionOffer[]> {
  const params = new URLSearchParams({
    "filters[active][$eq]": "true",
    "sort[0]": "durationMonths:asc",
    "pagination[limit]": "20",
  });

  try {
    const res = await strapiReaderFetch(
      null,
      `/api/subscription-offers?${params.toString()}`
    );
    if (!res.ok) {
      throw new Error(`subscription-offers ${res.status}`);
    }
    const payload = await parseStrapiJson<StrapiList<StrapiRaw>>(res);
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    const offers = sortActiveOffers(rows.map(mapOfferRow));
    if (offers.length > 0) {
      return offers;
    }
    throw new Error("subscription-offers empty");
  } catch (error) {
    console.warn("[landing-data] subscription-offers API failed:", error);
  }

  const platformOffers = await fetchOffersFromPlatformState();
  if (platformOffers && platformOffers.length > 0) {
    return platformOffers;
  }

  console.warn("[landing-data] Using local fallback offers (Strapi unavailable).");
  return sortActiveOffers(getFallbackAppData().offers);
}

async function fetchPublishedEditions(limit = 8): Promise<LandingEdition[]> {
  try {
    const params = new URLSearchParams({
      "filters[publicationStatus][$eq]": "published",
      "populate[0]": "cover",
      "sort[0]": "date:desc",
      "pagination[limit]": String(limit),
    });
    const res = await strapiReaderFetch(null, `/api/editions?${params.toString()}`);
    if (!res.ok) throw new Error(`editions ${res.status}`);
    const payload = await parseStrapiJson<StrapiList<StrapiRaw>>(res);
    const rows = Array.isArray(payload?.data) ? payload.data : [];
    return rows.map(mapEditionRow).filter((e) => e.id);
  } catch {
    return getFallbackAppData()
      .editions.filter((e: Edition) => e.status === "published")
      .slice(0, limit)
      .map((e) => ({
        id: e.id,
        title: e.title,
        date: e.date,
        typeLabel: e.typeLabel || e.type || "Cameroon Tribune",
        cover: e.cover || ASSETS.ctCover1,
        pages: e.pages,
      }));
  }
}

export async function fetchLandingData(): Promise<LandingData> {
  const [offers, editions, premiumArticles] = await Promise.all([
    fetchActiveOffers(),
    fetchPublishedEditions(8),
    fetchCtPremiumArticleTeasers(6),
  ]);

  return {
    offers,
    editions,
    premiumArticles,
    featuredEdition: editions[0] ?? null,
  };
}
