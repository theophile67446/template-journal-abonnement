import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionFromRequest } from "@/lib/session";

const PUBLIC_PATHS = [
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/csrf",
  "/api/auth/session",
  "/api/health",
  "/api/client-ip",
  "/api/platform-state",
  "/api/analytics",
  "/api/errors",
];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(p => pathname.startsWith(p));
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only apply to API routes
  if (!pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  // Allow public API paths
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Allow GET/HEAD/OPTIONS (read-only) through the proxy without CSRF
  const method = request.method.toUpperCase();
  const isMutating = !["GET", "HEAD", "OPTIONS"].includes(method);

  // For the Strapi proxy, GET requests don't need session (data is loaded before login)
  if (pathname.startsWith("/api/strapi/") && !isMutating) {
    return NextResponse.next();
  }

  // Validate CSRF on mutating requests (POST/PUT/DELETE)
  if (isMutating && !pathname.startsWith("/api/strapi/")) {
    const csrfHeader = request.headers.get("x-csrf-token");
    if (csrfHeader) {
      const session = await getSessionFromRequest(request);
      if (session) {
        const encoder = new TextEncoder();
        const data = encoder.encode(`${session.userId}-${session.iat}-csrf`);
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const expected = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
        if (csrfHeader !== expected) {
          return NextResponse.json({ error: "Invalid CSRF token" }, { status: 403 });
        }
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
