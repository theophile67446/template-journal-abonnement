import { NextRequest, NextResponse } from "next/server";
import { getAiProvidersRuntimeSummary, invalidatePlatformSettingCache } from "@/lib/ai-keys";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const refresh = request.nextUrl.searchParams.get("refresh") === "1";
  if (refresh) {
    invalidatePlatformSettingCache();
  }

  const summary = await getAiProvidersRuntimeSummary({ force: refresh });
  return NextResponse.json(summary);
}
