const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

export const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");

export const strapiPublicUrl = (
  process.env.NEXT_PUBLIC_STRAPI_URL ?? process.env.STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");

export const strapiApiToken = process.env.STRAPI_API_TOKEN;

const FETCH_TIMEOUT_MS = 15000;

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
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}
