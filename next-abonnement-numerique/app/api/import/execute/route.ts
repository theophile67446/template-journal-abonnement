import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";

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

interface ImportRow {
    name?: string;
    email?: string;
    phone?: string;
    category?: string;
    company?: string;
    password?: string;
}

interface ImportSubscriptionPayload {
    offerId: string;
    offer: string;
    durationMonths: number;
    amount: string;
    startDate: string;
    paymentMethod?: string;
}

export async function POST(request: NextRequest) {
    const session = await getSessionFromRequest(request);
    if (!session || session.accountType !== "admin") {
        return NextResponse.json(
            { ok: false, error: "unauthorized", message: "Session admin requise." },
            { status: 401 }
        );
    }

    let body: {
        rows?: ImportRow[];
        globalCategory?: string;
        overrideCategory?: boolean;
        subscription?: ImportSubscriptionPayload;
    } = {};
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
    }

    const rows = body.rows;
    if (!rows || !Array.isArray(rows)) {
        return NextResponse.json(
            { ok: false, error: "missing_rows", message: "Champ 'rows' requis (tableau)." },
            { status: 400 }
        );
    }

    // Proxy to the Strapi import endpoint, which uses the Strapi document service.
    try {
        const strapiRes = await fetch(`${strapiBaseUrl}/api/import/execute`, {
            method: "POST",
            headers: strapiHeaders(),
            body: JSON.stringify({
                rows,
                globalCategory: body.globalCategory,
                overrideCategory: body.overrideCategory,
                subscription: body.subscription,
            }),
            cache: "no-store",
        });

        const text = await strapiRes.text();
        let payload: unknown = null;
        try {
            payload = text ? JSON.parse(text) : null;
        } catch {
            payload = null;
        }

        if (!strapiRes.ok) {
            console.error("[import/execute] Strapi error:", strapiRes.status, text);
            return NextResponse.json(
                {
                    ok: false,
                    error: "strapi_error",
                    status: strapiRes.status,
                    message:
                        (payload as { error?: { message?: string } } | null)?.error?.message ||
                        `Erreur Strapi (${strapiRes.status}).`,
                },
                { status: 502 }
            );
        }

        return NextResponse.json(payload ?? { ok: true });
    } catch (error) {
        console.error("[import/execute] Network error:", error);
        return NextResponse.json(
            {
                ok: false,
                error: "network_error",
                message: error instanceof Error ? error.message : "Erreur réseau.",
            },
            { status: 502 }
        );
    }
}
