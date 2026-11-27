import "server-only";

import { jwtVerify, type JWTPayload } from "jose";

import { CT_SESSION_COOKIE } from "@/lib/auth-cookies";

const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

/** Same candidates as abonnement `lib/session.ts` — try all when verifying. */
function getSessionSecrets(): Uint8Array[] {
  const seen = new Set<string>();
  const secrets: Uint8Array[] = [];

  for (const candidate of [
    process.env.SESSION_SECRET,
    process.env.ABONNEMENT_STRAPI_API_TOKEN,
    process.env.STRAPI_API_TOKEN,
    "ct-dev-secret-change-me",
  ]) {
    const raw = candidate?.trim();
    if (!raw || seen.has(raw)) continue;
    seen.add(raw);
    secrets.push(new TextEncoder().encode(raw.slice(0, 64)));
  }

  return secrets;
}

export interface CtSessionPayload extends JWTPayload {
  userId: string;
  email: string;
  accountType: "admin" | "subscriber";
  role?: string;
  mustChangePassword?: boolean;
  organizationId?: string | null;
  organizationRole?: "member" | "org_admin" | "billing" | null;
}

export async function verifyCtSession(
  token: string
): Promise<CtSessionPayload | null> {
  for (const secret of getSessionSecrets()) {
    try {
      const { payload } = await jwtVerify(token, secret);
      return payload as CtSessionPayload;
    } catch {
      // try next secret (abonnement may sign with STRAPI_API_TOKEN when SESSION_SECRET is unset)
    }
  }
  return null;
}

export { CT_SESSION_COOKIE, SESSION_MAX_AGE };
