import { NextRequest, NextResponse } from "next/server";

const STRAPI       = process.env.STRAPI_URL       ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";

export const dynamic = "force-dynamic";

/**
 * GET /api/strapi-public/newsletter-subscribers
 * Proxy sécurisé vers Strapi pour récupérer le token de désabonnement.
 * Utilisé par la page /newsletter pour le désabonnement par email.
 * Seul le champ `unsubscribeToken` est exposé, pas les autres champs.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const email = searchParams.get("filters[email][$eq]") ?? "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ data: [] });
  }

  const strapiUrl = `${STRAPI}/api/newsletter-subscribers?filters[email][$eq]=${encodeURIComponent(email)}&fields[0]=unsubscribeToken&pagination[limit]=1`;

  try {
    const h: Record<string, string> = {};
    if (STRAPI_TOKEN) h.Authorization = `Bearer ${STRAPI_TOKEN}`;

    const res = await fetch(strapiUrl, { headers: h, cache: "no-store" });
    if (!res.ok) return NextResponse.json({ data: [] });

    const data = await res.json();
    // N'exposer que l'unsubscribeToken — pas d'autres données personnelles
    const filtered = (data?.data ?? []).map((s: any) => ({
      unsubscribeToken: s.unsubscribeToken ?? s.attributes?.unsubscribeToken,
    }));

    return NextResponse.json({ data: filtered });
  } catch {
    return NextResponse.json({ data: [] });
  }
}
