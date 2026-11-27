import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE = "ct-session";
const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days
const SESSION_REFRESH_THRESHOLD = 7 * 24 * 60 * 60; // refresh if less than 7 days remain

function getSecretKeyMaterial(): string[] {
  const seen = new Set<string>();
  const keys: string[] = [];
  for (const candidate of [
    process.env.SESSION_SECRET,
    process.env.STRAPI_API_TOKEN,
    "ct-dev-secret-change-me",
  ]) {
    const trimmed = candidate?.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    keys.push(trimmed);
  }
  return keys;
}

function encodeSecret(raw: string): Uint8Array {
  return new TextEncoder().encode(raw.slice(0, 64));
}

function getSigningSecret(): Uint8Array {
  return encodeSecret(getSecretKeyMaterial()[0] ?? "ct-dev-secret-change-me");
}

export interface SessionPayload extends JWTPayload {
  userId: string;
  email: string;
  accountType: "admin" | "subscriber";
  role?: string;
  mustChangePassword?: boolean;
  organizationId?: string | null;
  organizationRole?: "member" | "org_admin" | "billing" | null;
}

export async function createSession(payload: Omit<SessionPayload, "iat" | "exp">): Promise<string> {
  const token = await new SignJWT(payload as JWTPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSigningSecret());
  return token;
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  for (const raw of getSecretKeyMaterial()) {
    try {
      const { payload } = await jwtVerify(token, encodeSecret(raw));
      return payload as SessionPayload;
    } catch {
      // Essayer le secret legacy (sessions émises avant SESSION_SECRET Docker).
    }
  }
  return null;
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

function sessionCookieOptions(maxAge: number): Parameters<NextResponse["cookies"]["set"]>[2] {
  const domain = process.env.COOKIE_DOMAIN?.trim();
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge,
    path: "/",
    ...(domain ? { domain } : {}),
  };
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(SESSION_MAX_AGE));
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
}

export function getSessionFromRequest(request: NextRequest): Promise<SessionPayload | null> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return Promise.resolve(null);
  return verifySession(token);
}

/**
 * If the session is close to expiry, regenerate a fresh JWT and update the cookie.
 * Returns true when the cookie was refreshed.
 */
export async function maybeRefreshSession(
  session: SessionPayload | null,
  response: NextResponse
): Promise<boolean> {
  if (!session?.exp) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  const remaining = session.exp - nowSec;
  if (remaining > SESSION_REFRESH_THRESHOLD) return false;

  const { iat: _iat, exp: _exp, ...rest } = session;
  const fresh = await createSession(rest as Omit<SessionPayload, "iat" | "exp">);
  setSessionCookie(response, fresh);
  return true;
}
