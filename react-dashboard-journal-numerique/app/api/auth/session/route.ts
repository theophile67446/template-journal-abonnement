import { NextResponse } from "next/server";

import {
  getValidSession,
  sessionExpiredResponse,
} from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getValidSession();
  if (!session) {
    return sessionExpiredResponse();
  }

  return NextResponse.json(
    {
      ok: true,
      authenticated: true,
      user: {
        id: session.userId,
        email: session.email,
        firstname: session.firstname,
        lastname: session.lastname,
        roles: session.roles,
      },
      rememberMe: session.rememberMe === true,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
