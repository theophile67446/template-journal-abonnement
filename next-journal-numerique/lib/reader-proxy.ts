import "server-only";

import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { CT_SESSION_COOKIE } from "@/lib/auth-cookies";
import { resolveSsoAuth } from "@/lib/sso-resolve";

const NO_STORE = { "Cache-Control": "no-store" };

function abonnementBaseUrl(): string {
  return (
    process.env.ABONNEMENT_URL ||
    process.env.NEXT_PUBLIC_ABONNEMENT_URL ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
}

/** Proxy server-to-server vers abonnement `/api/reader/*` avec cookie `ct-session`. */
export async function proxyReaderToAbonnement(
  request: NextRequest,
  readerPath: string
): Promise<NextResponse> {
  const jar = await cookies();
  const token = jar.get(CT_SESSION_COOKIE)?.value;
  const resolved = await resolveSsoAuth(jar);

  const url = `${abonnementBaseUrl()}/api/reader${readerPath}`;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers["Content-Type"] = contentType;
  }
  if (token) {
    headers.Cookie = `${CT_SESSION_COOKIE}=${token}`;
  }

  if (resolved.authenticated && resolved.subscriber.id) {
    headers["X-Account-Id"] = resolved.subscriber.id;
    headers["X-Account-Type"] = "subscriber";
    if (resolved.subscriber.email) {
      headers["X-Account-Email"] = resolved.subscriber.email;
    }
    const sharedSecret = process.env.SSO_SHARED_SECRET?.trim();
    if (sharedSecret) {
      headers["X-SSO-Shared-Secret"] = sharedSecret;
    }
  }

  const init: RequestInit = {
    method: request.method,
    headers,
    cache: "no-store",
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.text();
  }

  try {
    const res = await fetch(url, init);
    const text = await res.text();
    return new NextResponse(text || null, {
      status: res.status,
      headers: {
        ...NO_STORE,
        "Content-Type": res.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "proxy_error" },
      { status: 502, headers: NO_STORE }
    );
  }
}
