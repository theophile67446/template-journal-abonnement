import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const STRAPI_URL = (
  process.env.STRAPI_CT_URL ?? process.env.STRAPI_JOURNAL_NUMERIQUE_URL ?? "http://strapi-journal-numerique:1337"
).replace(/\/$/, "");

export async function GET() {
  try {
    const res = await fetch(
      `${STRAPI_URL}/api/subscription-plans?pagination[pageSize]=20&sort[0]=order:asc`,
      { cache: "no-store", signal: AbortSignal.timeout(5_000) }
    );
    if (!res.ok) return NextResponse.json({ data: [] });
    const data = await res.json();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, max-age=120" },
    });
  } catch {
    return NextResponse.json({ data: [] });
  }
}
