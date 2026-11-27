import "server-only";

import { strapiBaseUrl, strapiApiToken } from "@/lib/reader-strapi";

const MAX_DEMO_LIMIT = 5;
const MIN_DEMO_LIMIT = 1;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

let demoLimitCache: { value: number; fetchedAt: number } | null = null;

export async function getDemoPageLimit(): Promise<number> {
  const now = Date.now();
  if (demoLimitCache && now - demoLimitCache.fetchedAt < CACHE_TTL_MS) {
    return demoLimitCache.value;
  }

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (strapiApiToken) headers["Authorization"] = `Bearer ${strapiApiToken}`;

    const res = await fetch(
      `${strapiBaseUrl}/api/platform-setting?fields[0]=kioskDemoPageLimit`,
      { headers, cache: "no-store" }
    );

    if (!res.ok) throw new Error(`Strapi platform-setting fetch failed: ${res.status}`);

    const json = await res.json();
    const raw = json?.data?.kioskDemoPageLimit;
    const parsed = typeof raw === "number" ? raw : parseInt(String(raw ?? "5"), 10);
    const value = Math.min(MAX_DEMO_LIMIT, Math.max(MIN_DEMO_LIMIT, isNaN(parsed) ? 5 : parsed));

    demoLimitCache = { value, fetchedAt: now };
    return value;
  } catch {
    // Fallback sur cache existant ou valeur par défaut
    return demoLimitCache?.value ?? MAX_DEMO_LIMIT;
  }
}

export function invalidateDemoPageLimitCache(): void {
  demoLimitCache = null;
}

export { MAX_DEMO_LIMIT, MIN_DEMO_LIMIT };
