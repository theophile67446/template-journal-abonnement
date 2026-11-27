import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";

export async function requireAdminSession(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: "Authentification admin requise." },
        { status: 401 }
      ),
    };
  }
  return { ok: true as const, session };
}
