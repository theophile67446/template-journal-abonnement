import { NextRequest, NextResponse } from "next/server";

import { fetchCtArticleMetaBySlugs } from "@/lib/ct-articles";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "subscriber") {
    return NextResponse.json(
      { ok: false, authenticated: false },
      { status: 401, headers: NO_STORE }
    );
  }

  const raw = request.nextUrl.searchParams.get("slugs") ?? "";
  const slugs = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 50);

  const articles = await fetchCtArticleMetaBySlugs(slugs);

  return NextResponse.json(
    { ok: true, articles },
    { headers: NO_STORE }
  );
}
