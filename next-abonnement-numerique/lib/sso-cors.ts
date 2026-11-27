import type { NextRequest } from "next/server";

const DEFAULT_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://srv1603650.hstgr.cloud:444",
  "https://www.cameroon-tribune.cm",
  "https://cameroon-tribune.cm",
];

/** Origines next-journal-numerique autorisées pour CORS credentials sur les routes SSO. */
export function getSsoCorsOrigins(): string[] {
  const fromCsv =
    process.env.SSO_CORS_ORIGINS?.split(",")
      .map((value) => value.trim())
      .filter(Boolean) ?? [];

  const ctBase = process.env.NEXT_PUBLIC_CT_URL?.trim().replace(/\/$/, "");
  const merged = new Set([...DEFAULT_ORIGINS, ...fromCsv]);
  if (ctBase) merged.add(ctBase);

  return [...merged];
}

export function isSsoCorsOriginAllowed(origin: string | null): boolean {
  if (!origin) return false;
  return getSsoCorsOrigins().includes(origin);
}

export function ssoCorsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("Origin");
  if (!origin || !isSsoCorsOriginAllowed(origin)) {
    return {};
  }

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept, X-SSO-Shared-Secret",
    Vary: "Origin",
  };
}

export function mergeHeaders(
  base: Record<string, string>,
  extra: Record<string, string>
): Record<string, string> {
  return { ...base, ...extra };
}
