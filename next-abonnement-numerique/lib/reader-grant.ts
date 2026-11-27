import "server-only";

import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export type ReaderGrantPayload = {
  subscriberId: string;
  editionId: string;
  editionDate: string;
  exp: number;
  v: 1;
};

export type ReaderGrantInput = Omit<ReaderGrantPayload, "exp" | "v">;

const GRANT_VERSION = 1 as const;
const DEFAULT_TTL_SECONDS = 7200;
const MAX_TOKEN_LENGTH = 512;

/**
 * Cookie Path=/api/reader : le grant n'est envoyé qu'aux routes lecteur
 * (/api/reader/editions/*, /content, /toc, /audio, /grant), pas au reste du site.
 */
const GRANT_COOKIE_PATH = "/api/reader";

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value?.trim()) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Secret dédié de préférence ; sinon SESSION_SECRET (même source que lib/session.ts).
 * Ne pas utiliser de fallback dev implicite — échec explicite si absent.
 */
export function getReaderGrantSecret(): string {
  const secret =
    process.env.READER_GRANT_SECRET?.trim() || process.env.SESSION_SECRET?.trim();
  if (!secret) {
    throw new Error(
      "READER_GRANT_SECRET ou SESSION_SECRET est requis pour les grants lecteur."
    );
  }
  return secret;
}

export function getReaderGrantTtlSeconds(): number {
  return parsePositiveInt(process.env.READER_GRANT_TTL_SECONDS, DEFAULT_TTL_SECONDS);
}

function sanitizeEditionIdForCookie(editionId: string): string {
  const sanitized = editionId
    .trim()
    .replace(/[^a-zA-Z0-9-]/g, "")
    .slice(0, 64);
  return sanitized || "edition";
}

export function buildReaderGrantCookieName(editionId: string): string {
  return `ct-reader-grant-${sanitizeEditionIdForCookie(editionId)}`;
}

function signPayloadBase64(payloadB64: string): string {
  return createHmac("sha256", getReaderGrantSecret())
    .update(payloadB64)
    .digest("base64url");
}

function timingSafeEqualBase64Url(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

function decodeSignedGrantPayload(token: string): ReaderGrantPayload | null {
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    return null;
  }

  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex === token.length - 1) {
    return null;
  }

  const payloadB64 = token.slice(0, dotIndex);
  const signatureB64 = token.slice(dotIndex + 1);
  const expectedSig = signPayloadBase64(payloadB64);

  if (!timingSafeEqualBase64Url(signatureB64, expectedSig)) {
    return null;
  }

  try {
    const json = Buffer.from(payloadB64, "base64url").toString("utf8");
    const parsed = JSON.parse(json) as ReaderGrantPayload;
    if (
      parsed?.v !== GRANT_VERSION ||
      typeof parsed.subscriberId !== "string" ||
      typeof parsed.editionId !== "string" ||
      typeof parsed.editionDate !== "string" ||
      typeof parsed.exp !== "number" ||
      !Number.isFinite(parsed.exp)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function issueReaderGrant(input: ReaderGrantInput): string {
  const ttlSeconds = getReaderGrantTtlSeconds();
  const payload: ReaderGrantPayload = {
    subscriberId: input.subscriberId.trim(),
    editionId: input.editionId.trim(),
    editionDate: input.editionDate.trim(),
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    v: GRANT_VERSION,
  };

  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signatureB64 = signPayloadBase64(payloadB64);
  const token = `${payloadB64}.${signatureB64}`;

  if (token.length > MAX_TOKEN_LENGTH) {
    throw new Error("Reader grant token exceeds maximum length.");
  }

  return token;
}

/**
 * Vérifie un grant pour une édition uniquement (sans contrainte subscriberId).
 * Utilisé par les endpoints mobiles où le subscriberId est déjà dans le payload.
 */
export function verifyReaderGrantForEdition(
  token: string,
  editionId: string
): ReaderGrantPayload | null {
  const payload = decodeSignedGrantPayload(token);
  if (!payload) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.exp < nowSec) return null;
  if (payload.editionId !== editionId.trim()) return null;
  return payload;
}

export function verifyReaderGrant(
  token: string,
  expected: { subscriberId: string; editionId: string }
): ReaderGrantPayload | null {
  const payload = decodeSignedGrantPayload(token);
  if (!payload) {
    return null;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.exp < nowSec) {
    return null;
  }

  if (payload.subscriberId !== expected.subscriberId.trim()) {
    return null;
  }

  if (payload.editionId !== expected.editionId.trim()) {
    return null;
  }

  return payload;
}

export function serializeGrantCookie(token: string, maxAgeSeconds: number): string {
  const payload = decodeSignedGrantPayload(token);
  if (!payload) {
    throw new Error("Jeton grant invalide pour la sérialisation cookie.");
  }

  const name = buildReaderGrantCookieName(payload.editionId);
  const maxAge = Math.max(0, Math.floor(maxAgeSeconds));
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const domain = process.env.COOKIE_DOMAIN?.trim();
  const domainPart = domain ? `; Domain=${domain}` : "";

  return `${name}=${token}; HttpOnly; Path=${GRANT_COOKIE_PATH}; Max-Age=${maxAge}; SameSite=Lax${secure}${domainPart}`;
}

/** Pose le cookie grant via l'API cookies Next (fiable en prod vs headers.append). */
export async function applyReaderGrantCookie(
  token: string,
  maxAgeSeconds?: number
): Promise<void> {
  const payload = decodeSignedGrantPayload(token);
  if (!payload) {
    throw new Error("Jeton grant invalide pour le cookie.");
  }

  const ttl = maxAgeSeconds ?? getReaderGrantTtlSeconds();
  const domain = process.env.COOKIE_DOMAIN?.trim();
  const cookieStore = await cookies();
  cookieStore.set(buildReaderGrantCookieName(payload.editionId), token, {
    httpOnly: true,
    path: GRANT_COOKIE_PATH,
    maxAge: Math.max(0, Math.floor(ttl)),
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    ...(domain ? { domain } : {}),
  });
}
