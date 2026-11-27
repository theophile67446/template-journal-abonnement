import "server-only";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";

export const STRAPI_REFRESH_COOKIE = "strapi_admin_refresh";
export const CT_REFRESH_COOKIE = "ct-strapi-admin-refresh";

export type StrapiAdminLoginResult = {
  token: string;
  refreshToken: string | null;
  user: {
    id: number;
    email: string;
    firstname: string;
    lastname: string;
    roles: { name: string }[];
  };
};

function parseRefreshFromSetCookie(headers: Headers): string | null {
  const cookies =
    typeof headers.getSetCookie === "function"
      ? headers.getSetCookie()
      : [];

  for (const raw of cookies) {
    const match = raw.match(new RegExp(`^${STRAPI_REFRESH_COOKIE}=([^;]+)`));
    if (match?.[1]) return decodeURIComponent(match[1]);
  }

  const legacy = headers.get("set-cookie");
  if (legacy) {
    const match = legacy.match(
      new RegExp(`${STRAPI_REFRESH_COOKIE}=([^;]+)`)
    );
    if (match?.[1]) return decodeURIComponent(match[1]);
  }

  return null;
}

function logCookies(label: string, headers: Headers) {
  try {
    const all = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [headers.get("set-cookie") ?? ""];
    console.log(`[strapi-auth] ${label} set-cookie count=${all.length}`);
    for (const raw of all) {
      const name = raw.split("=")[0];
      console.log(`[strapi-auth] ${label} cookie name="${name}"`);
    }
  } catch {
    // ignore
  }
}

export async function strapiAdminLoginWithSession(
  email: string,
  password: string,
  rememberMe = false
): Promise<StrapiAdminLoginResult> {
  const url = `${STRAPI}/admin/login`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, rememberMe }),
      cache: "no-store",
    });
  } catch (networkErr: unknown) {
    const msg =
      networkErr instanceof Error ? networkErr.message : String(networkErr);
    console.error(`[strapi-auth] Unreachable at ${STRAPI}: ${msg}`);
    throw new Error("SERVICE_UNAVAILABLE");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg =
      body?.error?.message ?? body?.message ?? `HTTP ${res.status}`;
    console.error("[strapi-auth] admin login failed", res.status, msg);
    throw new Error(msg);
  }

  const json = (await res.json()) as {
    data?: {
      token?: string;
      refreshToken?: string;
      user?: StrapiAdminLoginResult["user"];
    };
  };

  const token = json.data?.token;
  const user = json.data?.user;
  if (!token || !user) {
    throw new Error("Réponse Strapi invalide");
  }

  const refreshToken =
    json.data?.refreshToken ?? parseRefreshFromSetCookie(res.headers);

  logCookies("login", res.headers);
  if (!refreshToken) {
    console.warn("[strapi-auth] login OK but no refresh token found");
  }

  return { token, refreshToken, user };
}

import { normalizeApiError } from "./api-error";
export { normalizeApiError };

export type TokenVerifyResult = "valid" | "invalid" | "unreachable";

export async function verifyStrapiAccessToken(
  token: string
): Promise<TokenVerifyResult> {
  try {
    const res = await fetch(`${STRAPI}/admin/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (res.ok) return "valid";
    if (res.status === 401 || res.status === 403) {
      console.warn(`[strapi-auth] access token invalid (HTTP ${res.status})`);
      return "invalid";
    }
    console.warn(`[strapi-auth] /admin/users/me unreachable (HTTP ${res.status})`);
    return "unreachable";
  } catch (err) {
    console.warn("[strapi-auth] /admin/users/me network error", err instanceof Error ? err.message : err);
    return "unreachable";
  }
}

export type RefreshResult =
  | { ok: true; token: string; refreshToken: string | null }
  | { ok: false; reason: "invalid" | "unreachable" };

export async function refreshStrapiAccessToken(
  refreshToken: string,
  rememberMe = false
): Promise<RefreshResult> {
  try {
    const res = await fetch(`${STRAPI}/admin/access-token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `${STRAPI_REFRESH_COOKIE}=${refreshToken}`,
      },
      body: JSON.stringify({ rememberMe }),
      cache: "no-store",
    });

    if (!res.ok) {
      console.warn(`[strapi-auth] refresh failed HTTP ${res.status}`);
      if (res.status === 401 || res.status === 403) return { ok: false, reason: "invalid" };
      return { ok: false, reason: "unreachable" };
    }

    const json = (await res.json()) as {
      data?: { token?: string; refreshToken?: string };
    };
    const token = json.data?.token;
    if (!token) {
      console.warn("[strapi-auth] refresh response missing token");
      return { ok: false, reason: "invalid" };
    }

    const nextRefreshToken =
      json.data?.refreshToken ?? parseRefreshFromSetCookie(res.headers);
    logCookies("refresh", res.headers);

    return {
      ok: true,
      token,
      refreshToken: nextRefreshToken,
    };
  } catch (err) {
    console.error("[strapi-auth] refresh error", err instanceof Error ? err.message : err);
    return { ok: false, reason: "unreachable" };
  }
}

export async function strapiAdminLogout(refreshToken: string | null): Promise<void> {
  if (!refreshToken) return;
  try {
    await fetch(`${STRAPI}/admin/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Cookie: `${STRAPI_REFRESH_COOKIE}=${refreshToken}`,
      },
      cache: "no-store",
    });
  } catch {
    // best effort
  }
}
