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

/**
 * POST /api/devices/register
 * Registers or updates the current device for the subscriber.
 * Body: { subscriberId, fingerprint }
 * Auto-extracts IP and User-Agent from the request.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { subscriberId, fingerprint } = body as {
      subscriberId?: string;
      fingerprint?: string;
    };

    if (!subscriberId || !fingerprint) {
      return NextResponse.json(
        { ok: false, error: "subscriberId and fingerprint are required." },
        { status: 400 }
      );
    }

    // Extract real client info
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      request.headers.get("cf-connecting-ip") ||
      "unknown";
    const userAgent = request.headers.get("user-agent") || "";

    // Forward to Strapi's custom device register endpoint
    const strapiRes = await fetch(`${strapiBaseUrl}/api/devices/register`, {
      method: "POST",
      headers: strapiHeaders(),
      body: JSON.stringify({
        subscriberId,
        fingerprint,
        userAgent,
        ip,
      }),
      cache: "no-store",
    });

    const data = await strapiRes.json().catch(() => null);

    return NextResponse.json(data ?? { ok: false, error: "Erreur serveur." }, {
      status: strapiRes.status,
    });
  } catch (error) {
    console.error("[api/devices/register] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Erreur serveur interne." },
      { status: 500 }
    );
  }
}
