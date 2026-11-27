import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";
import { ctGet } from "@/lib/ct-strapi";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ error: "Authentification admin requise." }, { status: 401 });
  }

  try {
    const data = await ctGet(
      "/api/newsletter-topics?filters[isActive][$eq]=true&sort=sortOrder:asc&pagination[pageSize]=50"
    );
    return NextResponse.json({ data: data?.data ?? [] });
  } catch (err: any) {
    console.error("[newsletter/topics GET]", err?.message);
    return NextResponse.json({ data: [] });
  }
}
