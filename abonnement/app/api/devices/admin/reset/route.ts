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

async function forward(body: unknown) {
  const res = await fetch(`${strapiBaseUrl}/api/devices/admin/reset`, {
    method: "POST",
    headers: strapiHeaders(),
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  return { res, data };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { res, data } = await forward(body);
    return NextResponse.json(data ?? { ok: false }, { status: res.status });
  } catch (error) {
    console.error("[api/devices/admin]", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
