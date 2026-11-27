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

function getCtBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_CT_URL || "http://localhost:3000")
    .trim()
    .replace(/\/$/, "");
}

function getAbonnementBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_ABONNEMENT_URL?.trim()) {
    return process.env.NEXT_PUBLIC_ABONNEMENT_URL.trim().replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return "http://localhost:3001";
}

function getAllowedOrigins(extra?: string[]): string[] {
  const fromEnv =
    process.env.ALLOWED_RETURN_ORIGINS?.split(",")
      .map((value) => value.trim())
      .filter(Boolean) ?? [];

  const ctBase = getCtBaseUrl();
  const merged = new Set([...DEFAULT_ALLOWED_ORIGINS, ...fromEnv, ...(extra ?? [])]);
  merged.add(ctBase);

  return [...merged];
}

function isAbonnementInternalPath(pathname: string): boolean {
  return ABONNEMENT_INTERNAL_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Valide un `returnUrl` externe (retour vers next-journal-numerique après login).
 * Retourne une URL absolue autorisée ou `null`.
 */
export function validateReturnUrl(
  raw: string | null | undefined,
  options: ValidateReturnUrlOptions = {}
): string | null {
  if (!raw?.trim()) return null;

  if (/%00/i.test(raw) || /%2f%2f/i.test(raw)) {
    console.warn("[returnUrl] rejected encoded bypass:", raw.slice(0, 120));
    return null;
  }

  let normalized = raw.trim();
  try {
    normalized = decodeURIComponent(normalized);
  } catch {
    console.warn("[returnUrl] rejected invalid encoding");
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

  const ctBase = (options.ctBaseUrl || getCtBaseUrl()).replace(/\/$/, "");
  const abonnementBase = (options.abonnementBaseUrl || getAbonnementBaseUrl()).replace(
    /\/$/,
    ""
  );
  const allowedOrigins = getAllowedOrigins(options.allowedOrigins);

  if (normalized.startsWith("/") && !normalized.startsWith("//")) {
    if (isAbonnementInternalPath(normalized.split("?")[0] ?? normalized)) {
      console.warn("[returnUrl] rejected abonnement internal path — use redirect=");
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
      console.warn("[returnUrl] rejected abonnement origin — use redirect=");
      return null;
    }

    return url.toString();
  } catch {
    console.warn("[returnUrl] rejected malformed URL");
    return null;
  }
}

/**
 * Valide le paramètre legacy `redirect` (chemins internes abonnement uniquement).
 */
export function validateInternalRedirect(
  raw: string | null | undefined
): string | null {
  if (!raw?.trim()) return null;

  let path = raw.trim();
  try {
    path = decodeURIComponent(path);
  } catch {
    console.warn("[redirect] rejected invalid encoding");
    return null;
  }

  if (path.includes("://") || path.startsWith("//")) {
    console.warn("[redirect] rejected external URL in redirect param");
    return null;
  }

  if (!path.startsWith("/")) {
    console.warn("[redirect] rejected non-path value");
    return null;
  }

  if (/^(javascript|data|vbscript|blob):/i.test(path)) {
    console.warn("[redirect] rejected dangerous scheme");
    return null;
  }

  return path;
}

export type PostLoginNavigation =
  | { kind: "must-change-password" }
  | { kind: "admin" }
  | { kind: "external"; url: string }
  | { kind: "internal"; path: string }
  | { kind: "default" };

/** Détermine la destination post-login (priorité spec Phase 0.2). */
export function resolvePostLoginNavigation(input: {
  view?: "admin" | "user";
  mustChangePassword?: boolean;
  returnUrlRaw?: string | null;
  redirectRaw?: string | null;
}): PostLoginNavigation {
  if (input.mustChangePassword) {
    return { kind: "must-change-password" };
  }

  if (input.view === "admin") {
    return { kind: "admin" };
  }

  const external = validateReturnUrl(input.returnUrlRaw);
  if (external) {
    return { kind: "external", url: external };
  }

  const internal = validateInternalRedirect(input.redirectRaw);
  if (internal) {
    return { kind: "internal", path: internal };
  }

  if (input.returnUrlRaw?.trim()) {
    console.warn("[returnUrl] invalid returnUrl after login — fallback espace-abonne");
  }

  return { kind: "default" };
}
