import { NextRequest, NextResponse } from "next/server";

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

export async function POST(request: NextRequest) {
    let body = "";
    try {
        body = await request.text();
    } catch {
        body = "";
    }
    try {
        const upstream = await fetch(`${strapiBaseUrl}/api/auth/signup/request-otp`, {
            method: "POST",
            headers: strapiHeaders(),
            body,
            cache: "no-store",
        });
        const text = await upstream.text();
        let payload: unknown = null;
        try {
            payload = text ? JSON.parse(text) : null;
        } catch {
            payload = { raw: text };
        }
        return NextResponse.json(payload ?? { ok: false }, { status: upstream.status });
    } catch (error) {
        console.error("[auth/signup/request-otp] proxy failed:", error);
        return NextResponse.json(
            { ok: false, error: "network_error", message: "Erreur réseau, réessayez." },
            { status: 502 }
        );
    }
}
