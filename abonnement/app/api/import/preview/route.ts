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

function normalizeCategory(value: string | undefined) {
    const normalized = String(value ?? "")
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
    if (!normalized) return "personnel";
    if (normalized === "vip") return "VIP";
    return normalized.replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "personnel";
}

export async function POST(request: NextRequest) {
    const session = await getSessionFromRequest(request);
    if (!session || session.accountType !== "admin") {
        return NextResponse.json(
            { ok: false, error: "unauthorized", message: "Session admin requise." },
            { status: 401 }
        );
    }

    let body: { rows?: ImportRow[]; globalCategory?: string; overrideCategory?: boolean } = {};
    try {
        body = await request.json();
    } catch {
        return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
    }

    const rows = body.rows;
    const globalCategory = normalizeCategory(body.globalCategory);
    if (!rows || !Array.isArray(rows)) {
        return NextResponse.json(
            { ok: false, error: "missing_rows", message: "Champ 'rows' requis (tableau)." },
            { status: 400 }
        );
    }

    // Fetch existing emails from Strapi (paginate all)
    const existingEmails = new Set<string>();
    try {
        let page = 1;
        const pageSize = 100;
        while (true) {
            const url = `${strapiBaseUrl}/api/subscribers?fields[0]=email&pagination[page]=${page}&pagination[pageSize]=${pageSize}`;
            const res = await fetch(url, { headers: strapiHeaders(), cache: "no-store" });
            if (!res.ok) break;
            const data = await res.json().catch(() => null);
            const items: Array<{ email?: string }> = data?.data ?? [];
            for (const item of items) {
                if (item.email) existingEmails.add(item.email.toLowerCase());
            }
            const pageCount: number = data?.meta?.pagination?.pageCount ?? 1;
            if (page >= pageCount) break;
            page++;
        }
    } catch (err) {
        console.error("[import/preview] Failed to fetch existing emails:", err);
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const errorDetails: Array<{ row: number; email: string; reason: string }> = [];
    let valid = 0;
    let duplicates = 0;
    const seenInBatch = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i] || {};
        const name = (row.name || "").trim();
        const email = (row.email || "").trim().toLowerCase();

        if (!name || !email) {
            errorDetails.push({ row: i + 1, email: row.email || "", reason: "Nom ou email manquant" });
            continue;
        }
        if (!emailRegex.test(email)) {
            errorDetails.push({ row: i + 1, email, reason: "Email invalide" });
            continue;
        }
        const category = body.overrideCategory && row.category ? normalizeCategory(row.category) : globalCategory;
        if (!category) {
            errorDetails.push({ row: i + 1, email, reason: "Catégorie invalide" });
            continue;
        }
        if (existingEmails.has(email) || seenInBatch.has(email)) {
            duplicates++;
            continue;
        }
        seenInBatch.add(email);
        valid++;
    }

    return NextResponse.json({
        ok: true,
        total: rows.length,
        valid,
        duplicates,
        errors: errorDetails.length,
        errorDetails,
    });
}
