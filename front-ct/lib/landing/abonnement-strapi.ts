import "server-only";

const defaultUrl =
  process.env.ABONNEMENT_API_URL ||
  process.env.NEXT_PUBLIC_ABONNEMENT_API_URL ||
  "http://localhost:1337";

export const strapiBaseUrl = defaultUrl.replace(/\/$/, "");
export const strapiApiToken =
  process.env.STRAPI_API_TOKEN || process.env.ABONNEMENT_API_TOKEN;

const FETCH_TIMEOUT_MS = 20_000;

export function buildStrapiHeaders(extra?: Record<string, string>) {
  return {
    Accept: "application/json",
    ...(strapiApiToken ? { Authorization: `Bearer ${strapiApiToken}` } : {}),
    ...extra,
  };
}

export async function fetchWithTimeout(input: string, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

export async function parseStrapiJson<T>(res: Response): Promise<T> {
  return res.json() as Promise<T>;
}

export async function strapiReaderFetch(_token: null, path: string) {
  const url = path.startsWith("http") ? path : `${strapiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  return fetchWithTimeout(url, {
    headers: buildStrapiHeaders(),
    cache: "no-store",
  });
}
