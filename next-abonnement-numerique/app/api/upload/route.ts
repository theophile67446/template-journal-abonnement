import { NextRequest, NextResponse } from "next/server";

const defaultStrapiUrl =
    process.env.NODE_ENV === "production"
        ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
        : "http://localhost:1337";

const strapiBaseUrl = (
    process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;

export const dynamic = "force-dynamic";
export const maxDuration = 120;

function buildHeaders() {
    const headers: Record<string, string> = {};
    if (strapiApiToken) {
        headers.Authorization = `Bearer ${strapiApiToken}`;
    }
    return headers;
}

async function parseResponsePayload(response: Response) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
        return response.json();
    }

    const text = await response.text();
    return text ? { error: text } : {};
}

export async function POST(request: NextRequest) {
    try {
        const contentType = request.headers.get("content-type") ?? undefined;

        // Stream the body directly to Strapi instead of buffering with arrayBuffer()
        // This bypasses Next.js 10MB body size limit for route handlers.
        const response = await fetch(`${strapiBaseUrl}/api/upload`, {
            method: "POST",
            headers: {
                ...buildHeaders(),
                ...(contentType ? { "Content-Type": contentType } : {}),
            },
            body: request.body,
            // @ts-expect-error - duplex required for request body streaming
            duplex: "half",
        });

        const payload = await parseResponsePayload(response);

        if (!response.ok) {
            return NextResponse.json(payload, { status: response.status });
        }

        return NextResponse.json(payload, { status: 200 });
    } catch (error) {
        return NextResponse.json(
            {
                error:
                    error instanceof Error
                        ? error.message
                        : "Erreur lors de l'upload.",
            },
            { status: 500 }
        );
    }
}
