import "server-only";

import bcrypt from "bcryptjs";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

export const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");

export const strapiApiToken = process.env.STRAPI_API_TOKEN;

export function strapiHeaders() {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (strapiApiToken) h.Authorization = `Bearer ${strapiApiToken}`;
  return h;
}

function isHashed(value: string) {
  return /^\$2[aby]\$/.test(value);
}

export async function strapiGet(
  path: string,
  account?: { id: string; type: "subscriber" | "admin" }
) {
  const headers = strapiHeaders();
  if (account) {
    headers["X-Account-Id"] = account.id;
    headers["X-Account-Type"] = account.type;
  }
  const res = await fetch(`${strapiBaseUrl}${path}`, {
    headers,
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

export async function verifyAdminPassword(
  adminDocumentId: string,
  adminEmail: string,
  password: string
): Promise<boolean> {
  const byId = await strapiGet(
    `/api/admin-accounts/${encodeURIComponent(adminDocumentId)}?fields[0]=password&fields[1]=email`
  );
  let storedPassword =
    typeof byId?.data?.password === "string" ? byId.data.password : "";

  if (!storedPassword) {
    const byEmail = await strapiGet(
      `/api/admin-accounts?filters[email][$eqi]=${encodeURIComponent(adminEmail)}&pagination[pageSize]=1&fields[0]=password`
    );
    storedPassword =
      typeof byEmail?.data?.[0]?.password === "string"
        ? byEmail.data[0].password
        : "";
  }

  if (!storedPassword) return false;

  if (isHashed(storedPassword)) {
    return bcrypt.compare(password, storedPassword);
  }

  return storedPassword === password;
}

export function parseStrapiErrorMessage(text: string): string {
  try {
    const parsed = JSON.parse(text) as { error?: { message?: string } };
    return parsed?.error?.message ?? text;
  } catch {
    return text;
  }
}

export function isInvalidStrapiKey(message: string, key: string): boolean {
  const lower = message.toLowerCase();
  return lower.includes("invalid key") && lower.includes(key.toLowerCase());
}

export async function strapiPutEdition(
  editionId: string,
  data: Record<string, unknown>
): Promise<{ ok: boolean; status: number; message: string }> {
  const response = await fetch(
    `${strapiBaseUrl}/api/editions/${encodeURIComponent(editionId)}`,
    {
      method: "PUT",
      headers: strapiHeaders(),
      body: JSON.stringify({ data }),
      cache: "no-store",
    }
  );

  const text = await response.text().catch(() => "");
  if (response.ok) {
    return { ok: true, status: response.status, message: "" };
  }

  return {
    ok: false,
    status: response.status,
    message: parseStrapiErrorMessage(text) || `Échec Strapi (${response.status}).`,
  };
}
