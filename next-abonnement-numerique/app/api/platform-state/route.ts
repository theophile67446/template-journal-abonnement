import { NextResponse } from "next/server";
import { getFallbackAppData } from "@/lib/fallback-app-data";

const defaultStrapiUrl =
    process.env.NODE_ENV === "production"
        ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
        : "http://localhost:1337";

const strapiBaseUrl = (
    process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;
const strapiPlatformStateEndpoint = `${strapiBaseUrl}/api/platform-state/bootstrap`;

export const dynamic = "force-dynamic";

function createFallbackResponse(status = 200) {
    return NextResponse.json(
        {
            data: getFallbackAppData(),
            source: "local-seed-fallback",
        },
        { status }
    );
}

function buildHeaders(includeJson = false) {
    return {
        ...(includeJson ? { "Content-Type": "application/json" } : {}),
        ...(strapiApiToken
            ? { Authorization: `Bearer ${strapiApiToken}` }
            : {}),
    };
}

export async function GET() {
    try {
        const response = await fetch(strapiPlatformStateEndpoint, {
            method: "GET",
            headers: buildHeaders(),
            cache: "no-store",
        });

        const payload = await response.json();

        if (!response.ok) {
            return createFallbackResponse(200);
        }

        if (payload?.data) {
            return NextResponse.json(payload, { status: 200 });
        }

        return createFallbackResponse(200);
    } catch (error) {
        console.warn("[platform-state] Falling back to local seed data.", error);
        return createFallbackResponse(200);
    }
}

export async function PUT(request: Request) {
    try {
        const body = await request.text();
        const response = await fetch(strapiPlatformStateEndpoint, {
            method: "PUT",
            headers: buildHeaders(true),
            body,
            cache: "no-store",
        });

        const payload = await response.json();

        if (!response.ok) {
            return NextResponse.json(payload, { status: response.status });
        }

        return NextResponse.json(payload, { status: 200 });
    } catch (error) {
        return NextResponse.json(
            {
                error: error instanceof Error ? error.message : "Erreur inconnue lors de la sauvegarde Strapi.",
            },
            { status: 500 }
        );
    }
}
