import { NextResponse } from "next/server";
import { getDemoPageLimit, MAX_DEMO_LIMIT } from "@/lib/platform-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const demoPageLimit = await getDemoPageLimit();
  return NextResponse.json(
    { demoPageLimit, maxDemoPageLimit: MAX_DEMO_LIMIT },
    {
      headers: {
        "Cache-Control": "public, max-age=300, stale-while-revalidate=60",
      },
    }
  );
}
