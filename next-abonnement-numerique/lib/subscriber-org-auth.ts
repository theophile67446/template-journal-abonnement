import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest, type SessionPayload } from "@/lib/session";
import {
  canManageOrganizationTeam,
  canViewOrganizationBilling,
  normalizeOrganizationRole,
} from "@/lib/organization-auth";
import type { OrganizationRole } from "@/lib/data";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");

const strapiApiToken = process.env.STRAPI_API_TOKEN;

function strapiHeaders() {
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...(strapiApiToken ? { Authorization: `Bearer ${strapiApiToken}` } : {}),
  };
}

export type SubscriberOrgContext = {
  session: SessionPayload;
  subscriberId: string;
  email: string;
  name: string;
  organizationId: string | null;
  organizationName: string;
  organizationRole: OrganizationRole | null;
};

function extractOrgIdFromRaw(raw: Record<string, unknown>): string | null {
  const org = raw.organization;
  if (typeof org === "string" && org.trim()) return org.trim();
  if (org && typeof org === "object" && !Array.isArray(org)) {
    const record = org as Record<string, unknown>;
    const docId = record.documentId ?? record.id;
    if (docId != null && String(docId).trim()) return String(docId).trim();
  }
  if (typeof raw.organizationId === "string" && raw.organizationId.trim()) {
    return raw.organizationId.trim();
  }
  return null;
}

export async function loadSubscriberOrgContext(
  subscriberId: string
): Promise<SubscriberOrgContext | null> {
  const response = await fetch(
    `${strapiBaseUrl}/api/subscribers/${encodeURIComponent(subscriberId)}?populate[0]=organization`,
    { headers: strapiHeaders(), cache: "no-store" }
  );
  if (!response.ok) return null;
  const payload = (await response.json()) as { data?: Record<string, unknown> };
  const raw = payload.data;
  if (!raw) return null;

  const organizationId = extractOrgIdFromRaw(raw);
  const orgRecord =
    raw.organization && typeof raw.organization === "object" && !Array.isArray(raw.organization)
      ? (raw.organization as Record<string, unknown>)
      : null;
  const organizationName =
    typeof orgRecord?.name === "string" ? orgRecord.name : "";

  const organizationRole = organizationId
    ? normalizeOrganizationRole(raw.organizationRole)
    : null;

  return {
    session: {
      userId: subscriberId,
      email: String(raw.email ?? ""),
      accountType: "subscriber",
    },
    subscriberId,
    email: String(raw.email ?? ""),
    name: String(raw.name ?? ""),
    organizationId,
    organizationName,
    organizationRole,
  };
}

export async function requireSubscriberSession(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "subscriber") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: "Authentification abonné requise." },
        { status: 401 }
      ),
    };
  }
  return { ok: true as const, session };
}

export async function requireSubscriberOrgContext(request: NextRequest) {
  const auth = await requireSubscriberSession(request);
  if (!auth.ok) return auth;

  const context = await loadSubscriberOrgContext(auth.session.userId);
  if (!context?.organizationId) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: "Aucune organisation associée à ce compte." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, context };
}

export async function requireOrgTeamManager(request: NextRequest) {
  const auth = await requireSubscriberOrgContext(request);
  if (!auth.ok) return auth;
  if (!canManageOrganizationTeam(auth.context.organizationRole)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: "Droits administrateur organisation requis." },
        { status: 403 }
      ),
    };
  }
  return auth;
}

export async function requireOrgBillingAccess(request: NextRequest) {
  const auth = await requireSubscriberOrgContext(request);
  if (!auth.ok) return auth;
  if (!canViewOrganizationBilling(auth.context.organizationRole)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { ok: false, error: "Accès facturation organisation non autorisé." },
        { status: 403 }
      ),
    };
  }
  return auth;
}

export { strapiBaseUrl, strapiHeaders };
