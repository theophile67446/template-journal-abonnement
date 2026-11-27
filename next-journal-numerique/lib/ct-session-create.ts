import "server-only";

import { SignJWT } from "jose";
import type { NextResponse } from "next/server";

import { CT_SESSION_COOKIE } from "@/lib/auth-cookies";

export type { CtSessionPayload } from "@/lib/ct-session";

const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 jours

function getSigningSecret(): Uint8Array {
  const raw =
    process.env.SESSION_SECRET?.trim() ||
    process.env.STRAPI_API_TOKEN?.trim() ||
    "ct-dev-secret-change-me";
  return new TextEncoder().encode(raw.slice(0, 64));
}

export interface CtSessionInput {
  userId: string;
  email: string;
  accountType: "subscriber" | "admin";
  mustChangePassword?: boolean;
  organizationId?: string | null;
  organizationRole?: "member" | "org_admin" | "billing" | null;
}

/** Crée un JWT ct-session signé avec le même secret que abonnement/lib/session.ts */
export async function createCtSession(payload: CtSessionInput): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getSigningSecret());
}

/** Pose le cookie ct-session sur la NextResponse (HttpOnly, SameSite=lax). */
export function setCtSessionCookie(response: NextResponse, token: string): void {
  const domain = process.env.COOKIE_DOMAIN?.trim();
  response.cookies.set(CT_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
    ...(domain ? { domain } : {}),
  });
}
