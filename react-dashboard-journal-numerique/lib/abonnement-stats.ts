const ABONNEMENT_URL = process.env.STRAPI_ABONNEMENT_NUMERIQUE_URL ?? "http://strapi-abonnement-numerique:1337";
const STATS_TOKEN = process.env.ANALYTICS_STATS_TOKEN ?? "";

const HEADERS = {
  "Content-Type": "application/json",
  "x-stats-token": STATS_TOKEN,
};

export interface SubscriberDashboardStats {
  ok: boolean;
  total: number;
  actif: number;
  expire: number;
  suspendu: number;
  newThisMonth: number;
  devices: number;
  subscriptions: Record<string, number>;
}

export interface TopArticle {
  articleSlug: string;
  articleTitle: string;
  reads: number;
}

export async function fetchSubscriberStats(): Promise<SubscriberDashboardStats> {
  try {
    const res = await fetch(`${ABONNEMENT_URL}/api/subscribers/dashboard-stats`, {
      headers: HEADERS,
      next: { revalidate: 0 },
    });
    if (!res.ok) return { ok: false, total: 0, actif: 0, expire: 0, suspendu: 0, newThisMonth: 0, devices: 0, subscriptions: {} };
    return res.json();
  } catch {
    return { ok: false, total: 0, actif: 0, expire: 0, suspendu: 0, newThisMonth: 0, devices: 0, subscriptions: {} };
  }
}

export async function fetchTopReadArticles(limit = 10, sinceDays = 30): Promise<TopArticle[]> {
  try {
    const since = new Date(Date.now() - sinceDays * 86400000).toISOString();
    const url = `${ABONNEMENT_URL}/api/subscriber-reading-histories/top-articles?limit=${limit}&since=${encodeURIComponent(since)}`;
    const res = await fetch(url, {
      headers: HEADERS,
      next: { revalidate: 0 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return json?.items ?? [];
  } catch {
    return [];
  }
}
