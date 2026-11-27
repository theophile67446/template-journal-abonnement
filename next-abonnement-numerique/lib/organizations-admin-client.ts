import type { Organization, OrganizationCategory } from "@/lib/data";

export async function fetchAdminOrganizations(search?: string): Promise<Organization[]> {
  const params = new URLSearchParams();
  if (search?.trim()) {
    params.set("q", search.trim());
  }
  const query = params.toString();
  const response = await fetch(
    `/api/admin/organizations${query ? `?${query}` : ""}`,
    { credentials: "include", cache: "no-store" }
  );
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.ok) {
    throw new Error(body?.error || "Impossible de charger les organisations.");
  }
  return Array.isArray(body.organizations) ? body.organizations : [];
}

export type OrganizationAdminPayload = {
  name: string;
  legalName?: string;
  category: OrganizationCategory;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  notes?: string;
  emailDomains?: string[];
  deviceLimit?: number | null;
  samlEnabled?: boolean;
  samlMetadataUrl?: string;
  isActive?: boolean;
};

export async function saveAdminOrganization(
  payload: OrganizationAdminPayload,
  id?: string
): Promise<Organization> {
  const response = await fetch(
    id
      ? `/api/admin/organizations/${encodeURIComponent(id)}`
      : "/api/admin/organizations",
    {
      method: id ? "PUT" : "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.ok || !body.organization) {
    throw new Error(body?.error || "Enregistrement organisation impossible.");
  }
  return body.organization as Organization;
}
