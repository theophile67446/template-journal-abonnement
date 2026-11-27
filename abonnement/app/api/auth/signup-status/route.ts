import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const defaultStrapiUrl =
    process.env.NODE_ENV === "production"
        ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
        : "http://localhost:1337";

const strapiBaseUrl = (
    process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;

function strapiHeaders() {
    const h: Record<string, string> = { "Content-Type": "application/json" };
    if (strapiApiToken) h.Authorization = `Bearer ${strapiApiToken}`;
    return h;
}

/**
 * Public endpoint: returns ONLY whether self-service subscriber registration
 * is enabled. Used by the unauthenticated /connexion and /inscription pages
 * to decide whether to expose the signup option.
 */
export async function GET() {
    try {
        const res = await fetch(`${strapiBaseUrl}/api/auth/signup/status`, {
            headers: strapiHeaders(),
            cache: "no-store",
        });
        if (!res.ok) {
            return NextResponse.json({ ok: true, enabled: false });
        }
        const data = await res.json().catch(() => null);
        return NextResponse.json({
            ok: true,
            enabled: !!data?.enabled,
        });
    } catch (error) {
        console.error("[auth/signup-status]", error);
        return NextResponse.json({ ok: true, enabled: false });
    }
}
