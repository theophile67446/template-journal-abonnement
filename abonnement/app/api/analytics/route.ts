import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Simple analytics collection endpoint.
 * Logs events server-side for aggregate analysis.
 * No PII is stored — just page paths and event names.
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const events = body?.events;
        if (!Array.isArray(events) || events.length === 0) {
            return NextResponse.json({ ok: true });
        }
        // Log to stdout for collection by Vercel Logs / external log drain
        for (const event of events.slice(0, 50)) {
            const safe = {
                type: String(event.type || "unknown").slice(0, 20),
                page: String(event.page || "").slice(0, 200),
                name: String(event.name || "").slice(0, 100),
                ts: typeof event.props?.ts === "number" ? event.props.ts : Date.now(),
            };
            console.log(`[analytics] ${JSON.stringify(safe)}`);
        }
        return NextResponse.json({ ok: true });
    } catch {
        return NextResponse.json({ ok: true });
    }
}
