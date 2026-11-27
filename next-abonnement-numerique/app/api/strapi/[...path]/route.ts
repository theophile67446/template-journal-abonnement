import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, clearSessionCookie, maybeRefreshSession } from "@/lib/session";

const defaultStrapiUrl =
    process.env.NODE_ENV === "production"
        ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
        : "http://localhost:1337";

const strapiBaseUrl = (
    process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;

export const dynamic = "force-dynamic";

function pickResponseHeaders(response: Response) {
    const headers: Record<string, string> = {
        "Content-Type": response.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": response.headers.get("Cache-Control") ?? "no-store",
    };

    const contentLength = response.headers.get("Content-Length");
    const acceptRanges = response.headers.get("Accept-Ranges");
    const contentRange = response.headers.get("Content-Range");

    if (contentLength) {
        headers["Content-Length"] = contentLength;
    }
    if (acceptRanges) {
        headers["Accept-Ranges"] = acceptRanges;
    }
    if (contentRange) {
        headers["Content-Range"] = contentRange;
    }

    return headers;
}

function buildHeaders(request: NextRequest, contentType?: string, accountId?: string, accountType?: string, accountEmail?: string) {
    const headers: Record<string, string> = {};
    if (contentType) {
        headers["Content-Type"] = contentType;
    }
    const accept = request.headers.get("accept");
    if (accept) {
        headers.Accept = accept;
    }
    const range = request.headers.get("range");
    if (range) {
        headers.Range = range;
    }
    if (strapiApiToken) {
        headers.Authorization = `Bearer ${strapiApiToken}`;
    }
    if (accountId) {
        headers["X-Account-Id"] = accountId;
    }
    if (accountType) {
        headers["X-Account-Type"] = accountType;
    }
    if (accountEmail) {
        headers["X-Account-Email"] = accountEmail;
    }
    return headers;
}

async function proxyToStrapi(
    request: NextRequest,
    pathSegments: string[]
): Promise<NextResponse> {
    const strapiPath = "/" + pathSegments.join("/");
    const url = new URL(strapiPath, strapiBaseUrl);
    url.search = request.nextUrl.search;

    // --- Session management ---
    const session = await getSessionFromRequest(request);

    // Public paths that don't require a session
    const isPublicPath =
        strapiPath.includes("/auth/") ||
        strapiPath.includes("/platform-state") ||
        // Password reset flow (forgot password + first-login token-based reset)
        strapiPath.includes("/email/password-reset") ||
        strapiPath.includes("/email/reset-password") ||
        strapiPath.includes("/password-resets/complete-email") ||
        strapiPath.includes("/subscribers/verify-default-password") ||
        // Push token registration (mobile/web devices register before login too)
        strapiPath.includes("/push/register-token") ||
        strapiPath.includes("/push/unregister-token") ||
        (strapiPath.includes("/editions") && request.method === "GET") ||
        (strapiPath.includes("/organizations") && request.method === "GET");

    if (!session && !isPublicPath) {
        const response = NextResponse.json(
            { ok: false, error: "session_expired", message: "Votre session a expiré, veuillez vous reconnecter." },
            { status: 401 }
        );
        clearSessionCookie(response);
        return response;
    }

    if (!strapiBaseUrl || strapiBaseUrl === "http://localhost:1337") {
        console.error("[strapi-proxy] STRAPI_URL not set or still localhost. Current value:", strapiBaseUrl);
    }

    try {
        const fetchOptions: RequestInit = {
            method: request.method,
            headers: buildHeaders(
                request,
                request.headers.get("content-type") ?? undefined,
                session?.userId,
                session?.accountType,
                session?.email
            ),
            cache: "no-store",
        };

        if (request.method !== "GET" && request.method !== "HEAD" && request.method !== "DELETE") {
            fetchOptions.body = await request.arrayBuffer();
        }

        const response = await fetch(url.toString(), fetchOptions);

        if (!response.ok) {
            console.error(`[strapi-proxy] ${request.method} ${url.toString()} -> ${response.status} ${response.statusText}`);

            // If the account was disabled/suspended/blacklisted, clear session
            if (response.status === 403 && session) {
                const data = await response.clone().json().catch(() => null);
                if (data?.error?.startsWith("account_")) {
                    const nextResponse = new NextResponse(await response.arrayBuffer(), {
                        status: response.status,
                        headers: pickResponseHeaders(response),
                    });
                    clearSessionCookie(nextResponse);
                    return nextResponse;
                }
            }
        }

        if (response.status === 204 || response.headers.get("content-length") === "0") {
            const nextResponse = new NextResponse(null, { status: response.status });
            await maybeRefreshSession(session, nextResponse);
            return nextResponse;
        }

        const data = await response.arrayBuffer();

        const nextResponse = new NextResponse(data, {
            status: response.status,
            headers: pickResponseHeaders(response),
        });
        await maybeRefreshSession(session, nextResponse);
        return nextResponse;
    } catch (error) {
        console.error(`[strapi-proxy] FETCH ERROR for ${url.toString()}:`, error);
        return NextResponse.json(
            {
                error:
                    error instanceof Error
                        ? error.message
                        : "Erreur proxy vers Strapi.",
                strapiUrl: strapiBaseUrl,
                targetUrl: url.toString(),
            },
            { status: 502 }
        );
    }
}

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path } = await params;
    return proxyToStrapi(request, path);
}

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path } = await params;
    return proxyToStrapi(request, path);
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path } = await params;
    return proxyToStrapi(request, path);
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ path: string[] }> }
) {
    const { path } = await params;
    return proxyToStrapi(request, path);
}
