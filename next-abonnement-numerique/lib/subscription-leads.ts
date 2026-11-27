/**
 * Client admin — demandes SOPECAM (subscription-lead).
 * Passe par le proxy existant /api/strapi/api → strapi-abonnement-numerique Strapi.
 * Mêmes patterns que lib/api.ts.
 */

const PROXY = "/api/strapi/api";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export type LeadStatus = "pending" | "contacted" | "converted" | "rejected";

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  pending:   "En attente",
  contacted: "Contacté",
  converted: "Converti",
  rejected:  "Rejeté",
};

export const LEAD_STATUS_COLORS: Record<LeadStatus, string> = {
  pending:   "bg-amber-100 text-amber-800",
  contacted: "bg-blue-100 text-blue-800",
  converted: "bg-green-100 text-green-800",
  rejected:  "bg-gray-100 text-gray-600",
};

export type LeadCategory =
  | "pub_meta"
  | "abonnement"
  | "prestation"
  | "offre_speciale";

export const LEAD_CATEGORY_LABELS: Record<LeadCategory, string> = {
  pub_meta:      "Publicité Meta",
  abonnement:    "Abonnement numérique",
  prestation:    "Prestation",
  offre_speciale: "Offre spéciale",
};

export interface SubscriptionLead {
  documentId: string;
  fullName: string;
  email: string;
  phone: string;
  productCode: string;
  productLabel: string;
  productCategory: LeadCategory;
  priceLabel: string | null;
  status: LeadStatus;
  source: string;
  adminNotes: string | null;
  submittedAt: string;
}

export interface LeadPagination {
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
}

export interface ListSubscriptionLeadsResult {
  data: SubscriptionLead[];
  meta: { pagination: LeadPagination };
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

function mapLead(raw: Record<string, unknown>): SubscriptionLead {
  return {
    documentId:      String(raw.documentId ?? ""),
    fullName:        String(raw.fullName ?? ""),
    email:           String(raw.email ?? ""),
    phone:           String(raw.phone ?? ""),
    productCode:     String(raw.productCode ?? ""),
    productLabel:    String(raw.productLabel ?? ""),
    productCategory: (raw.productCategory ?? "prestation") as LeadCategory,
    priceLabel:      raw.priceLabel ? String(raw.priceLabel) : null,
    status:          (raw.status ?? "pending") as LeadStatus,
    source:          String(raw.source ?? "promote-landing"),
    adminNotes:      raw.adminNotes ? String(raw.adminNotes) : null,
    submittedAt:     String(raw.submittedAt ?? ""),
  };
}

// ─────────────────────────────────────────────────────────────
// API functions
// ─────────────────────────────────────────────────────────────

export interface ListLeadsOptions {
  page?: number;
  pageSize?: number;
  status?: LeadStatus | "";
  search?: string;
}

/**
 * Liste paginée des demandes SOPECAM.
 * Utilise GET /api/strapi/api/subscription-leads
 */
export async function listSubscriptionLeads(
  opts: ListLeadsOptions = {}
): Promise<ListSubscriptionLeadsResult> {
  const { page = 1, pageSize = 20, status, search } = opts;

  const params = new URLSearchParams({
    page:     String(page),
    pageSize: String(pageSize),
  });
  if (status) params.set("status", status);
  if (search?.trim()) params.set("search", search.trim());

  const res = await fetch(`${PROXY}/subscription-leads?${params.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      body?.message ?? `Erreur ${res.status} lors du chargement des demandes.`
    );
  }

  const json = await res.json();

  const rawData: Record<string, unknown>[] = Array.isArray(json?.data)
    ? json.data
    : [];

  const pagination: LeadPagination = {
    page:      json?.meta?.pagination?.page      ?? page,
    pageSize:  json?.meta?.pagination?.pageSize  ?? pageSize,
    total:     json?.meta?.pagination?.total     ?? rawData.length,
    pageCount: json?.meta?.pagination?.pageCount ?? 1,
  };

  return { data: rawData.map(mapLead), meta: { pagination } };
}

/**
 * Charge un lead par documentId.
 * Utilise GET /api/strapi/api/subscription-leads/:documentId
 */
export async function getSubscriptionLead(
  documentId: string
): Promise<SubscriptionLead> {
  const res = await fetch(
    `${PROXY}/subscription-leads/${encodeURIComponent(documentId)}`,
    {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message ?? `Erreur ${res.status} lors du chargement.`);
  }

  const json = await res.json();
  const raw = (json?.data ?? json) as Record<string, unknown>;
  return mapLead(raw);
}

/**
 * Met à jour le statut (et optionnellement les notes admin) d'un lead.
 * Utilise PATCH /api/strapi/api/subscription-leads/:documentId/status
 */
export async function updateSubscriptionLeadStatus(
  documentId: string,
  status: LeadStatus,
  adminNotes?: string | null
): Promise<SubscriptionLead> {
  const body: Record<string, unknown> = { status };
  if (adminNotes !== undefined) body.adminNotes = adminNotes;

  const res = await fetch(
    `${PROXY}/subscription-leads/${encodeURIComponent(documentId)}/status`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err?.message ?? `Erreur ${res.status} lors de la mise à jour.`
    );
  }

  const json = await res.json();
  const raw = (json?.data ?? json) as Record<string, unknown>;
  return mapLead(raw);
}
