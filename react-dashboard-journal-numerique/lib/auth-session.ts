import "server-only";

import { NextResponse } from "next/server";

import {
  refreshStrapiAccessToken,
  verifyStrapiAccessToken,
} from "@/lib/strapi-auth";
import {
  createSession,
  deleteSession,
  getRefreshToken,
  getSession,
  type AdminSession,
} from "@/lib/session";

export const SESSION_EXPIRED_CODE = "SESSION_EXPIRED";

export function sessionExpiredResponse(): NextResponse {
  return NextResponse.json(
    {
      error: "Votre session a expiré. Veuillez vous reconnecter.",
      code: SESSION_EXPIRED_CODE,
      redirect: "/connexion?expired=1",
    },
    { status: 401, headers: { "Cache-Control": "no-store" } }
  );
}

/**
 * Session admin valide, avec renouvellement silencieux du token Strapi si besoin.
 * À utiliser uniquement dans les Route Handlers (modification des cookies interdite ailleurs).
 */
export async function getValidSession(): Promise<AdminSession | null> {
  const session = await getSession();
  if (!session) {
    console.warn("[auth-session] no ct-admin-session cookie");
    return null;
  }

  const tokenStatus = await verifyStrapiAccessToken(session.strapiToken);
  if (tokenStatus === "valid") return session;
  if (tokenStatus === "unreachable") return session;

  console.warn("[auth-session] access token invalid, trying refresh");
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    console.warn("[auth-session] no refresh token, deleting session");
    await deleteSession();
    return null;
  }

  const refreshed = await refreshStrapiAccessToken(
    refreshToken,
    session.rememberMe === true
  );
  if (!refreshed.ok) {
    if (refreshed.reason === "unreachable") return session;
    console.warn(`[auth-session] refresh ${refreshed.reason}, deleting session`);
    await deleteSession();
    return null;
  }

  const nextSession: AdminSession = {
    ...session,
    strapiToken: refreshed.token,
  };

  await createSession(nextSession, session.rememberMe === true, {
    refreshToken: refreshed.refreshToken ?? refreshToken,
  });
  console.log("[auth-session] token refreshed successfully");

  return nextSession;
}

export async function requireAdminSession(): Promise<AdminSession | null> {
  return getValidSession();
}
