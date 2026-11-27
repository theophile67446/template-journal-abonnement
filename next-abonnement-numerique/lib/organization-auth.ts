import type { OrganizationRole } from "@/lib/data";

export const ORGANIZATION_ROLES: OrganizationRole[] = ["member", "org_admin", "billing"];

export function normalizeOrganizationRole(value: unknown): OrganizationRole {
  if (value === "org_admin" || value === "billing" || value === "member") {
    return value;
  }
  return "member";
}

export function canManageOrganizationTeam(role: OrganizationRole | null | undefined): boolean {
  return role === "org_admin";
}

export function canViewOrganizationBilling(role: OrganizationRole | null | undefined): boolean {
  return role === "org_admin" || role === "billing";
}

export function canPayForOrganization(role: OrganizationRole | null | undefined): boolean {
  return role === "org_admin" || role === "billing";
}

export function organizationRoleLabel(role: OrganizationRole): string {
  switch (role) {
    case "org_admin":
      return "Administrateur";
    case "billing":
      return "Facturation";
    default:
      return "Membre";
  }
}
