import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// URL interne Docker vers abonnement (nextjs:3000)
const ABONNEMENT_INTERNAL_URL =
  process.env.ABONNEMENT_URL ?? process.env.ABONNEMENT_INTERNAL_URL ?? "http://next-abonnement-numerique:3000";

export async function GET() {
  try {
    const res = await fetch(`${ABONNEMENT_INTERNAL_URL}/api/reader/demo/config`, {
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ demoPageLimit: 5, maxDemoPageLimit: 5 });
    }
    const data = await res.json();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, max-age=300" },
    });
  } catch {
    return NextResponse.json({ demoPageLimit: 5, maxDemoPageLimit: 5 });
  }
}
