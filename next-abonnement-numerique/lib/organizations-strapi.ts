import "server-only";

import { parseStrapiErrorMessage } from "@/lib/admin-strapi-auth";
import { buildStrapiHeaders, strapiBaseUrl } from "@/lib/reader-strapi";
import type { Organization, OrganizationCategory } from "@/lib/data";

const REQUEST_TIMEOUT_MS = 25_000;

async function fetchWithTimeout(input: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function parseOrganizationEmailDomains(raw: unknown): string[] | undefined {
  if (raw == null) return undefined;
  if (Array.isArray(raw)) {
    const domains = raw
      .map((entry) => String(entry).trim().toLowerCase().replace(/^@+/, ""))
      .filter(Boolean);
    return domains.length > 0 ? [...new Set(domains)] : [];
  }
  if (typeof raw === "string" && raw.trim()) {
    const domains = raw
      .split(/[\s,;]+/)
      .map((entry) => entry.trim().toLowerCase().replace(/^@+/, ""))
      .filter(Boolean);
    return domains.length > 0 ? [...new Set(domains)] : [];
  }
  return undefined;
}

function unwrapStrapiOrganization(raw: Record<string, unknown>): Record<string, unknown> {
  if (raw.attributes && typeof raw.attributes === "object" && !Array.isArray(raw.attributes)) {
    return {
      ...(raw.attributes as Record<string, unknown>),
      documentId: raw.documentId ?? (raw.attributes as Record<string, unknown>).documentId ?? raw.id,
      id: raw.id ?? (raw.attributes as Record<string, unknown>).id,
    };
  }
  return raw;
}

function parseOrganizationRecord(raw: Record<string, unknown>): Organization {
  const record = unwrapStrapiOrganization(raw);
  const deviceLimitRaw = record.deviceLimit;
  const deviceLimit =
    deviceLimitRaw == null || deviceLimitRaw === ""
      ? null
      : Number(deviceLimitRaw);
  return {
    id: String(record.documentId ?? record.id ?? ""),
    name: typeof record.name === "string" ? record.name : "",
    legalName: typeof record.legalName === "string" ? record.legalName : undefined,
    category: (typeof record.category === "string"
      ? record.category
      : "entreprise") as OrganizationCategory,
    email: typeof record.email === "string" ? record.email : undefined,
    phone: typeof record.phone === "string" ? record.phone : undefined,
    address: typeof record.address === "string" ? record.address : undefined,
    taxId: typeof record.taxId === "string" ? record.taxId : undefined,
    notes: typeof record.notes === "string" ? record.notes : undefined,
    emailDomains: parseOrganizationEmailDomains(record.emailDomains),
    deviceLimit:
      deviceLimit != null && Number.isFinite(deviceLimit) && deviceLimit > 0
        ? deviceLimit
        : null,
    samlEnabled: record.samlEnabled === true,
    samlMetadataUrl:
      typeof record.samlMetadataUrl === "string" && record.samlMetadataUrl.trim()
        ? record.samlMetadataUrl.trim()
        : undefined,
    isActive: record.isActive !== false,
    deletedAt:
      typeof record.deletedAt === "string" && record.deletedAt.trim().length > 0
        ? record.deletedAt
        : null,
  };
}

function parseListPayload(payload: unknown): Organization[] {
  if (!payload || typeof payload !== "object") return [];
  const data = (payload as { data?: unknown }).data;
  if (!Array.isArray(data)) return [];
  return data
    .map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      return parseOrganizationRecord(entry as Record<string, unknown>);
    })
    .filter((entry): entry is Organization => Boolean(entry?.id && entry.name));
}

export async function fetchOrganizationsFromStrapi(options?: {
  search?: string;
  includeTrashed?: boolean;
  pageSize?: number;
}): Promise<Organization[]> {
  const params = new URLSearchParams();
  params.set("pagination[pageSize]", String(options?.pageSize ?? 500));
  params.set("sort[0]", "name:asc");

  if (!options?.includeTrashed) {
    params.set("filters[deletedAt][$null]", "true");
  }

  const q = options?.search?.trim();
  if (q) {
    params.set("filters[$or][0][name][$containsi]", q);
    params.set("filters[$or][1][legalName][$containsi]", q);
    params.set("filters[$or][2][email][$containsi]", q);
  }

  const response = await fetchWithTimeout(
    `${strapiBaseUrl}/api/organizations?${params.toString()}`,
    { headers: buildStrapiHeaders(), cache: "no-store" }
  );

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(
      parseStrapiErrorMessage(text) || `Liste organisations impossible (${response.status}).`
    );
  }

  const payload = await response.json().catch(() => null);
  let list = parseListPayload(payload);

  // Filtre deletedAt peut échouer silencieusement sur certains schémas : repli sans filtre
  if (list.length === 0 && !options?.includeTrashed) {
    const fallbackParams = new URLSearchParams(params);
    fallbackParams.delete("filters[deletedAt][$null]");
    const fallbackRes = await fetchWithTimeout(
      `${strapiBaseUrl}/api/organizations?${fallbackParams.toString()}`,
      { headers: buildStrapiHeaders(), cache: "no-store" }
    );
    if (fallbackRes.ok) {
      const fallbackPayload = await fallbackRes.json().catch(() => null);
      list = parseListPayload(fallbackPayload).filter((org) => !org.deletedAt);
    }
  }

  return list;
}

export async function fetchOrganizationById(
  organizationId: string
): Promise<Organization | null> {
  const response = await fetchWithTimeout(
    `${strapiBaseUrl}/api/organizations/${encodeURIComponent(organizationId)}`,
    { headers: buildStrapiHeaders(), cache: "no-store" }
  );
  if (!response.ok) return null;
  const payload = await response.json().catch(() => null);
  const raw = (payload as { data?: Record<string, unknown> })?.data;
  if (!raw || typeof raw !== "object") return null;
  return parseOrganizationRecord(raw);
}

function extractInvalidKey(message: string): string | null {
  const match = /invalid key\s+([a-zA-Z0-9_]+)/i.exec(message);
  return match?.[1] ?? null;
}

export async function upsertOrganizationOnStrapi(
  organizationId: string | null,
  data: Record<string, unknown>
): Promise<Organization> {
  const payload: Record<string, unknown> = { ...data };
  const url = organizationId
    ? `${strapiBaseUrl}/api/organizations/${encodeURIComponent(organizationId)}`
    : `${strapiBaseUrl}/api/organizations`;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const response = await fetchWithTimeout(url, {
      method: organizationId ? "PUT" : "POST",
      headers: {
        ...buildStrapiHeaders(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ data: payload }),
      cache: "no-store",
    });

    if (response.ok) {
      const body = await response.json().catch(() => null);
      const raw = (body as { data?: Record<string, unknown> })?.data;
      if (!raw) {
        throw new Error("Réponse Strapi invalide pour l'organisation.");
      }
      const org = parseOrganizationRecord(raw);
      if (!org.id || !org.name) {
        throw new Error("Organisation créée mais identifiant Strapi manquant dans la réponse.");
      }
      return org;
    }

    const text = await response.text().catch(() => "");
    const message =
      parseStrapiErrorMessage(text) || `Échec Strapi organisation (${response.status}).`;
    const invalidKey = extractInvalidKey(message);
    if (invalidKey && invalidKey in payload) {
      delete payload[invalidKey];
      continue;
    }
    throw new Error(message);
  }

  throw new Error("Impossible d'enregistrer l'organisation sur Strapi.");
}
