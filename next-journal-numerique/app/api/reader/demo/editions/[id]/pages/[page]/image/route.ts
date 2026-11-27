import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ABONNEMENT_INTERNAL_URL =
  process.env.ABONNEMENT_URL ?? process.env.ABONNEMENT_INTERNAL_URL ?? "http://next-abonnement-numerique:3000";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; page: string }> }
) {
  const { id, page } = await params;

  try {
    const upstream = `${ABONNEMENT_INTERNAL_URL}/api/reader/demo/editions/${encodeURIComponent(id)}/pages/${encodeURIComponent(page)}/image`;
    const res = await fetch(upstream, { cache: "no-store" });

    if (res.status === 403) {
      return NextResponse.json(
        { error: "demo_limit_exceeded" },
        { status: 403 }
      );
    }
    if (!res.ok) {
      return NextResponse.json({ error: "page_not_ready" }, { status: res.status });
    }

    const buffer = await res.arrayBuffer();
    const contentType = res.headers.get("Content-Type") ?? "image/png";
    const remaining = res.headers.get("X-Demo-Remaining");

    const headers: Record<string, string> = {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
      "X-Demo-Page": "true",
    };
    if (remaining) headers["X-Demo-Remaining"] = remaining;

    return new NextResponse(buffer, { status: 200, headers });
  } catch {
    return NextResponse.json({ error: "upstream_error" }, { status: 502 });
  }
}
