import { NextRequest, NextResponse } from "next/server";
import { LOCALES, DEFAULT_LOCALE, LOCALE_COOKIE, type Locale } from "@/i18n/config";

const SKIP_PATTERNS = [
  /^\/_next\//,
  /\/favicon\.ico$/,
  /\.(png|jpg|jpeg|gif|svg|ico|webp|css|js|map|woff|woff2|ttf|eot)$/i,
];

// ── Rate limiter (in-memory, par IP) ─────────────────────────────────────────
// Fenêtre glissante de 60s, max 120 requêtes API par IP.
// Fonctionne par processus Node — suffit pour déploiement Docker single-instance.

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_API = 120;   // 120 req/min sur /api/
const RATE_LIMIT_PAGE = 300;  // 300 req/min sur les pages

// Nettoyage périodique pour éviter la fuite mémoire
let lastCleanup = Date.now();
function cleanupBuckets() {
  const now = Date.now();
  if (now - lastCleanup < 120_000) return;
  lastCleanup = now;
  for (const [key, bucket] of rateBuckets) {
    if (bucket.resetAt < now) rateBuckets.delete(key);
  }
}

function checkRateLimit(ip: string, limit: number): boolean {
  cleanupBuckets();
  const now = Date.now();
  const bucket = rateBuckets.get(ip);

  if (!bucket || bucket.resetAt < now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }

  bucket.count++;
  if (bucket.count > limit) return false;
  return true;
}

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

// ── Middleware ────────────────────────────────────────────────────────────────

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Ignorer les assets et fichiers statiques
  if (SKIP_PATTERNS.some((p) => p.test(pathname))) {
    return NextResponse.next();
  }

  const ip = getClientIp(req);
  const isApi = pathname.startsWith("/api/");

  // Rate limiting
  const limit = isApi ? RATE_LIMIT_API : RATE_LIMIT_PAGE;
  if (!checkRateLimit(`${ip}:${isApi ? "api" : "page"}`, limit)) {
    return new NextResponse(
      JSON.stringify({ error: "Trop de requêtes. Réessayez dans une minute." }),
      {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": "60",
          "X-RateLimit-Limit": String(limit),
        },
      }
    );
  }

  // Skip locale detection for API routes
  if (isApi) return NextResponse.next();

  // 1. Priorité : cookie ct-locale
  const cookieLocale = req.cookies.get(LOCALE_COOKIE)?.value as Locale | undefined;
  // 2. Fallback : langue du navigateur (Accept-Language)
  const browserLang  = req.headers
    .get("accept-language")
    ?.split(",")[0]
    ?.split("-")[0]
    ?.toLowerCase() as Locale | undefined;

  const locale: Locale =
    cookieLocale && LOCALES.includes(cookieLocale)
      ? cookieLocale
      : browserLang && LOCALES.includes(browserLang)
      ? browserLang
      : DEFAULT_LOCALE;

  // Passer la locale aux Server Components via header de REQUÊTE
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-locale", locale);

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon).*)",
  ],
};
