import "server-only";

import type { NextResponse } from "next/server";

import {
  CT_SESSION_COOKIE,
  LEGACY_FRONT_SESSION_COOKIE,
} from "@/lib/auth-cookies";

function clearCookie(response: NextResponse, name: string): void {
  const domain = process.env.COOKIE_DOMAIN?.trim();
  response.cookies.set(name, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
    ...(domain ? { domain } : {}),
  });
}

/** Efface `ct-session` et le legacy `ct_front_session` sur la réponse. */
export function clearAllAuthCookies(response: NextResponse): void {
  clearCookie(response, CT_SESSION_COOKIE);
  clearCookie(response, LEGACY_FRONT_SESSION_COOKIE);
}
