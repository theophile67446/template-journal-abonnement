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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subscriberId = searchParams.get("subscriberId") || "";
    const fingerprint = searchParams.get("fingerprint") || "";
    if (!subscriberId) {
      return NextResponse.json(
        { ok: false, error: "subscriberId required" },
        { status: 400 }
      );
    }
    const url = `${strapiBaseUrl}/api/devices/status?subscriberId=${encodeURIComponent(
      subscriberId
    )}&fingerprint=${encodeURIComponent(fingerprint)}`;
    const res = await fetch(url, { headers: strapiHeaders(), cache: "no-store" });
    const data = await res.json().catch(() => null);
    return NextResponse.json(data ?? { ok: false }, { status: res.status });
  } catch (error) {
    console.error("[api/devices/status]", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
