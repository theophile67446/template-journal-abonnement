import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;

function strapiHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (strapiApiToken) h.Authorization = `Bearer ${strapiApiToken}`;
  return h;
}

export async function DELETE(_request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await ctx.params;
    if (!id) {
      return NextResponse.json({ ok: false, error: "id required" }, { status: 400 });
    }
    const res = await fetch(`${strapiBaseUrl}/api/devices/admin/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: strapiHeaders(),
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    return NextResponse.json(data ?? { ok: false }, { status: res.status });
  } catch (error) {
    console.error("[api/devices/admin/:id]", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
