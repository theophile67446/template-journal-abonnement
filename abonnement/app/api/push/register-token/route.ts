import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const defaultStrapiUrl =
    process.env.NODE_ENV === "production"
        ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
        : "http://localhost:1337";

const strapiBaseUrl = (
    process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;

/**
 * Registers an FCM device token with the backend so it can be targeted by
 * push messages. Used by both web (PWA) and React Native clients.
 *
 * Body: { token: string; platform: "web" | "android" | "ios"; subscriberId?: string; userAgent?: string }
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { token, platform, subscriberId, userAgent } = body as {
            token?: string;
            platform?: "web" | "android" | "ios";
            subscriberId?: string;
            userAgent?: string;
        };

        if (!token || !platform) {
            return NextResponse.json(
                { ok: false, error: "token and platform are required." },
                { status: 400 }
            );
        }

        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (strapiApiToken) headers.Authorization = `Bearer ${strapiApiToken}`;

        const res = await fetch(`${strapiBaseUrl}/api/push/register-token`, {
            method: "POST",
            headers,
            body: JSON.stringify({ token, platform, subscriberId, userAgent }),
        });

        const data = await res.json().catch(() => ({}));
        return NextResponse.json(data, { status: res.status });
    } catch (err: any) {
        return NextResponse.json(
            { ok: false, error: err?.message ?? "Internal error" },
            { status: 500 }
        );
    }
}
