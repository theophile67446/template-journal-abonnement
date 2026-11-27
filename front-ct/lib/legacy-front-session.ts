import "server-only";

import { createHmac } from "crypto";

import { LEGACY_FRONT_SESSION_COOKIE } from "@/lib/auth-cookies";

const SESSION_SECRET =
  process.env.SESSION_SECRET || "ct-front-dev-secret-change-in-production";
const SESSION_TTL_DAYS = 7;

export interface LegacySessionPayload {
  subscriberId: string;
  email: string;
  name: string;
  accountStatus: string;
  expiresAt: number;
}

/** @deprecated Phase 1.2 — session HMAC `ct_front_session`, remplacée par JWT `ct-session`. */
export function signLegacySession(data: LegacySessionPayload): string {
  const payload = JSON.stringify(data);
  const sig = createHmac("sha256", SESSION_SECRET).update(payload).digest("hex");
  return Buffer.from(JSON.stringify({ payload, sig })).toString("base64url");
}

/** @deprecated Phase 1.2 — lecture legacy `ct_front_session` uniquement. */
export function verifyLegacySession(
  token: string
): LegacySessionPayload | null {
  try {
    const raw = Buffer.from(token, "base64url").toString("utf8");
    const { payload, sig } = JSON.parse(raw);
    const expected = createHmac("sha256", SESSION_SECRET)
      .update(payload)
      .digest("hex");
    if (sig !== expected) return null;
    const data: LegacySessionPayload = JSON.parse(payload);
    if (data.expiresAt < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export {
  LEGACY_FRONT_SESSION_COOKIE,
  SESSION_TTL_DAYS,
};
