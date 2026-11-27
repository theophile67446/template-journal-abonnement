import "server-only";

import { cookies } from "next/headers";
import { CT_SESSION_COOKIE } from "@/lib/auth-cookies";
import { verifyCtSession } from "@/lib/ct-session";

const NO_STORE = { "Cache-Control": "no-store" };

function abonnementApiUrl(): string {
  return (
    process.env.STRAPI_ABONNEMENT_NUMERIQUE_URL ||
    process.env.ABONNEMENT_API_URL ||
    process.env.NEXT_PUBLIC_ABONNEMENT_API_URL ||
    "http://localhost:1339"
  ).replace(/\/$/, "");
}

function abonnementApiToken(): string {
  return (
    process.env.STRAPI_ABONNEMENT_NUMERIQUE_API_TOKEN ||
    process.env.ABONNEMENT_API_TOKEN ||
    process.env.STRAPI_API_TOKEN ||
    ""
  );
}

export interface AuthenticatedSubscriber {
  id: string;
  email: string;
}

export async function getAuthenticatedSubscriber(): Promise<AuthenticatedSubscriber | null> {
  const jar = await cookies();
  const token = jar.get(CT_SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifyCtSession(token);
  if (!session?.userId || session.accountType !== "subscriber") return null;
  return { id: session.userId, email: session.email };
}

function abonnementHeaders(subscriber?: AuthenticatedSubscriber | null): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const token = abonnementApiToken();
  if (token) h.Authorization = `Bearer ${token}`;
  if (subscriber) {
    h["X-Account-Id"] = subscriber.id;
    h["X-Account-Type"] = "subscriber";
    h["X-Account-Email"] = subscriber.email;
  }
  return h;
}

function normalizePath(path: string): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `/api${p}`;
}

export async function abonnementGet<T = unknown>(
  path: string,
  subscriber?: AuthenticatedSubscriber | null
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const res = await fetch(`${abonnementApiUrl()}${normalizePath(path)}`, {
    headers: abonnementHeaders(subscriber),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "Erreur strapi-abonnement-numerique");
    return { ok: false, status: res.status, error: text };
  }

  const data = await res.json().catch(() => null) as T;
  return { ok: true, data };
}

export async function abonnementPut<T = unknown>(
  path: string,
  body: Record<string, unknown>,
  subscriber?: AuthenticatedSubscriber | null
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const res = await fetch(`${abonnementApiUrl()}${normalizePath(path)}`, {
    method: "PUT",
    headers: abonnementHeaders(subscriber),
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "Erreur strapi-abonnement-numerique");
    return { ok: false, status: res.status, error: text };
  }

  const data = await res.json().catch(() => null) as T;
  return { ok: true, data };
}

export async function abonnementPost<T = unknown>(
  path: string,
  body: Record<string, unknown>,
  subscriber?: AuthenticatedSubscriber | null
): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  const res = await fetch(`${abonnementApiUrl()}${normalizePath(path)}`, {
    method: "POST",
    headers: abonnementHeaders(subscriber),
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "Erreur strapi-abonnement-numerique");
    return { ok: false, status: res.status, error: text };
  }

  const data = await res.json().catch(() => null) as T;
  return { ok: true, data };
}

export { NO_STORE };
