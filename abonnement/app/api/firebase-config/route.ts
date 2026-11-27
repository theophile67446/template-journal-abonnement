import { NextResponse } from "next/server";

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
 * Returns the public Firebase Web config consumed by:
 *  - the firebase-messaging-sw.js service worker (background push)
 *  - the foreground push hook
 *
 * Only public web SDK fields are exposed — never the service-account private key.
 */
export async function GET() {
    try {
        const headers: Record<string, string> = {};
        if (strapiApiToken) headers.Authorization = `Bearer ${strapiApiToken}`;

        const res = await fetch(`${strapiBaseUrl}/api/platform-setting`, {
            headers,
            cache: "no-store",
        });
        if (!res.ok) return NextResponse.json({}, { status: 200 });

        const json = await res.json();
        const s = json?.data?.attributes ?? json?.data ?? {};

        return NextResponse.json(
            {
                apiKey: s.firebaseWebApiKey ?? "",
                authDomain: s.firebaseAuthDomain ?? "",
                projectId: s.firebaseProjectId ?? "",
                storageBucket: s.firebaseStorageBucket ?? "",
                messagingSenderId: s.firebaseMessagingSenderId ?? "",
                appId: s.firebaseAppId ?? "",
                vapidKey: s.firebaseVapidKey ?? "",
                pushEnabled: Boolean(s.pushNotificationsEnabled),
            },
            {
                headers: {
                    "Cache-Control": "public, max-age=60, s-maxage=60",
                },
            }
        );
    } catch {
        return NextResponse.json({}, { status: 200 });
    }
}
