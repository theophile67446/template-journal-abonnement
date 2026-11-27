import type { NextRequest } from "next/server";

import {
  getSessionFromRequest,
  type SessionPayload,
} from "@/lib/session";

/**
 * Session abonné pour les routes `/api/reader/*` :
 * cookie `ct-session` ou proxy CT de confiance (SSO_SHARED_SECRET + X-Account-*).
 */
export async function resolveReaderSubscriberSession(
  request: NextRequest
): Promise<SessionPayload | null> {
  const session = await getSessionFromRequest(request);
  if (session?.accountType === "subscriber") {
    return session;
  }

  const expectedSecret = process.env.SSO_SHARED_SECRET?.trim();
  const providedSecret = request.headers.get("x-sso-shared-secret")?.trim();
  if (!expectedSecret || providedSecret !== expectedSecret) {
    return null;
  }

  const userId = request.headers.get("x-account-id")?.trim();
  const accountType = request.headers.get("x-account-type")?.trim();
  const email = request.headers.get("x-account-email")?.trim() ?? "";

  if (!userId || accountType !== "subscriber") {
    return null;
  }

  return {
    userId,
    email,
    accountType: "subscriber",
  };
}
