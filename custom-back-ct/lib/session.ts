import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

import { CT_REFRESH_COOKIE } from "@/lib/strapi-auth";

export interface AdminSession {
  strapiToken: string;
  userId: number;
  email: string;
  firstname: string;
  lastname: string;
  roles: string[];
  rememberMe?: boolean;
}

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET ?? "changeme-session-secret-32-chars!!"
);

const COOKIE = "ct-admin-session";

/** Session standard : 12 h. Remember me : 30 jours. */
const DEFAULT_MAX_AGE = 60 * 60 * 12;
const REMEMBER_MAX_AGE = 60 * 60 * 24 * 30;

type SessionCookieOptions = {
  refreshToken?: string | null;
};

function sessionCookieOpts(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    maxAge,
    path: "/",
  };
}

export async function createSession(
  payload: AdminSession,
  rememberMe = false,
  options: SessionCookieOptions = {}
): Promise<void> {
  const maxAge = rememberMe ? REMEMBER_MAX_AGE : DEFAULT_MAX_AGE;
  const exp = rememberMe ? "30d" : "12h";

  const token = await new SignJWT({ ...payload, rememberMe })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(exp)
    .sign(SECRET);

  const cookieStore = await cookies();
  cookieStore.set(COOKIE, token, sessionCookieOpts(maxAge));

  if (options.refreshToken) {
    cookieStore.set(
      CT_REFRESH_COOKIE,
      options.refreshToken,
      sessionCookieOpts(maxAge)
    );
  }
}

export async function getSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as AdminSession;
  } catch {
    return null;
  }
}

export async function getRefreshToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(CT_REFRESH_COOKIE)?.value ?? null;
}

export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE);
  cookieStore.delete(CT_REFRESH_COOKIE);
}
