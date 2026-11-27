import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-organizations-auth";

export const dynamic = "force-dynamic";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;

function strapiHeaders(sessionUserId: string) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-account-type": "admin",
    "x-account-id": sessionUserId,
  };
  if (strapiApiToken) {
    headers.Authorization = `Bearer ${strapiApiToken}`;
  }
  return headers;
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const dryRun = request.nextUrl.searchParams.get("dryRun") === "1";

  try {
    const upstream = await fetch(
      `${strapiBaseUrl}/api/organizations/migrate-companies?dryRun=${dryRun ? "true" : "false"}`,
      {
        method: "POST",
        headers: strapiHeaders(auth.session.userId),
        cache: "no-store",
      }
    );
    const body = await upstream.json().catch(() => null);
    return NextResponse.json(body ?? { ok: false }, { status: upstream.status });
  } catch (error) {
    console.error("[admin/organizations/migrate-companies]", error);
    return NextResponse.json(
      { ok: false, error: "Impossible de contacter Strapi." },
      { status: 502 }
    );
  }
}
