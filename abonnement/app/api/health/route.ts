import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

async function probe(url: string, headers?: Record<string, string>) {
    const start = Date.now();
    try {
        const res = await fetch(url, { headers, cache: "no-store" });
        const body = await res.text();
        return {
            url,
            status: res.status,
            statusText: res.statusText,
            ms: Date.now() - start,
            bodyPreview: body.slice(0, 500),
            responseHeaders: Object.fromEntries(res.headers.entries()),
        };
    } catch (err) {
        return {
            url,
            error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
            ms: Date.now() - start,
        };
    }
}

export async function GET() {
    const rawUrl = process.env.STRAPI_URL ?? "(not set)";
    const strapiUrl = rawUrl.replace(/\/$/, "");

    const results = {
        env: {
            STRAPI_URL_RAW: rawUrl,
            STRAPI_URL_CLEAN: strapiUrl,
            HAS_TOKEN: !!process.env.STRAPI_API_TOKEN,
            TOKEN_PREFIX: (process.env.STRAPI_API_TOKEN?.slice(0, 8) ?? "none") + "...",
            NODE_ENV: process.env.NODE_ENV,
            VERCEL_REGION: process.env.VERCEL_REGION ?? "(not set)",
        },
        // Test 1: hit Strapi root (should always return HTML)
        root: await probe(strapiUrl),
        // Test 2: hit /api/editions without any special header
        apiNoHeaders: await probe(`${strapiUrl}/api/editions`),
        // Test 3: hit /api/editions with Accept header
        apiWithAccept: await probe(`${strapiUrl}/api/editions`, {
            Accept: "application/json",
        }),
        // Test 4: hit /api/editions with Origin header matching allowed CORS
        apiWithOrigin: await probe(`${strapiUrl}/api/editions`, {
            Accept: "application/json",
            Origin: "https://abonnement-cameroun-tribune-rknl.vercel.app",
        }),
    };

    return NextResponse.json(results);
}
