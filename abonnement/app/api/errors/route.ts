import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const errors = body?.errors;
        if (!Array.isArray(errors) || errors.length === 0) {
            return NextResponse.json({ ok: true });
        }
        for (const err of errors.slice(0, 20)) {
            const safe = {
                message: String(err.message || "unknown").slice(0, 300),
                source: String(err.source || "").slice(0, 100),
                ts: typeof err.ts === "number" ? err.ts : Date.now(),
            };
            console.error(`[client-error] ${JSON.stringify(safe)}`);
        }
        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json({ ok: true });
    }
}
