const DEFAULT_ALLOWED_ORIGINS = [
  "https://www.cameroon-tribune.cm",
  "https://cameroon-tribune.cm",
  "https://abonnement.cameroon-tribune.cm",
  "https://srv1603650.hstgr.cloud:444",
  "https://srv1603650.hstgr.cloud",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
];

const ABONNEMENT_INTERNAL_PREFIXES = [
  "/espace-abonne",
  "/admin",
  "/connexion",
  "/changer-mot-de-passe",
  "/invitation-organisation",
];

export interface ValidateReturnUrlOptions {
  ctBaseUrl?: string;
  abonnementBaseUrl?: string;
  allowedOrigins?: string[];
}

function getAllowedOrigins(extra?: string[]): string[] {
  const fromEnv =
    process.env.ALLOWED_RETURN_ORIGINS?.split(",")
      .map((value) => value.trim())
      .filter(Boolean) ?? [];

  const ctBase = process.env.NEXT_PUBLIC_CT_URL?.trim().replace(/\/$/, "");
  const merged = new Set([...DEFAULT_ALLOWED_ORIGINS, ...fromEnv, ...(extra ?? [])]);
  if (ctBase) merged.add(ctBase);

  return [...merged];
}

function isAbonnementInternalPath(pathname: string): boolean {
  return ABONNEMENT_INTERNAL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Valide un returnUrl avant redirection post-login (anti open-redirect).
 * Retourne l'URL absolue CT autorisée ou `null`.
 */
export function validateReturnUrl(
  raw: string | null | undefined,
  options: ValidateReturnUrlOptions = {}
): string | null {
  if (!raw?.trim()) return null;

  if (/%00/i.test(raw) || /%2f%2f/i.test(raw)) {
    console.warn("[returnUrl] rejected encoded bypass");
    return null;
  }

  let normalized = raw.trim();
  try {
    normalized = decodeURIComponent(normalized);
  } catch {
    return null;
  }

  if (/^(javascript|data|vbscript|blob):/i.test(normalized)) {
    console.warn("[returnUrl] rejected dangerous scheme");
    return null;
  }

  if (normalized.startsWith("//")) {
    console.warn("[returnUrl] rejected protocol-relative URL");
    return null;
  }

  const ctBase = (options.ctBaseUrl || process.env.NEXT_PUBLIC_CT_URL || "http://localhost:3000")
    .trim()
    .replace(/\/$/, "");
  const abonnementBase = (
    options.abonnementBaseUrl ||
    process.env.NEXT_PUBLIC_ABONNEMENT_URL ||
    "http://localhost:3001"
  )
    .trim()
    .replace(/\/$/, "");
  const allowedOrigins = getAllowedOrigins(options.allowedOrigins);

  if (normalized.startsWith("/") && !normalized.startsWith("//")) {
    if (isAbonnementInternalPath(normalized.split("?")[0] ?? normalized)) {
      console.warn("[returnUrl] rejected abonnement internal path");
      return null;
    }
    return `${ctBase}${normalized}`;
  }

  try {
    const url = new URL(normalized);
    if (url.username || url.password) {
      console.warn("[returnUrl] rejected URL with credentials");
      return null;
    }

    const origin = url.origin;
    if (!allowedOrigins.includes(origin)) {
      console.warn("[returnUrl] rejected origin:", origin);
      return null;
    }

    if (isAbonnementInternalPath(url.pathname)) {
      console.warn("[returnUrl] rejected abonnement internal absolute path");
      return null;
    }

    const abonnementOrigin = new URL(
      abonnementBase.startsWith("http") ? abonnementBase : `https://${abonnementBase}`
    ).origin;
    if (origin === abonnementOrigin) {
      console.warn("[returnUrl] rejected abonnement origin in returnUrl");
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}
