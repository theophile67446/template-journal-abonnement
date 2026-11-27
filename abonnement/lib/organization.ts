import type { Subscriber } from "@/lib/data";

/** Catégories abonné nécessitant une organisation liée. */
export const INSTITUTIONAL_SUBSCRIBER_CATEGORIES = [
  "entreprise",
  "institution",
  "organisation_internationale",
] as const;

export type InstitutionalSubscriberCategory =
  (typeof INSTITUTIONAL_SUBSCRIBER_CATEGORIES)[number];

export type OrganizationCategory = InstitutionalSubscriberCategory;

export function isInstitutionalSubscriberCategory(
  category: string | undefined | null
): boolean {
  if (!category) return false;
  return (INSTITUTIONAL_SUBSCRIBER_CATEGORIES as readonly string[]).includes(
    category
  );
}

/** Champ texte hors référentiel B2B (facture / affichage uniquement). */
export const PERSONAL_EMPLOYER_FIELD_LABEL = "Employeur (affichage, optionnel)";
export const PERSONAL_EMPLOYER_FIELD_HINT =
  "Texte libre pour les factures. Non lié au contrat organisation ni aux sièges.";
export const PERSONAL_EMPLOYER_FIELD_PLACEHOLDER = "Ex. société d'accueil…";

export const INSTITUTIONAL_ORG_FIELD_LABEL = "Organisation";
export const INSTITUTIONAL_ORG_FIELD_HINT =
  "Référentiel entreprises et institutions : contrat, sièges et facturation groupe.";

export function getOrganizationCategoryLabel(category: OrganizationCategory): string {
  switch (category) {
    case "entreprise":
      return "Entreprise";
    case "institution":
      return "Institution";
    case "organisation_internationale":
      return "Organisation internationale";
    default:
      return category;
  }
}

export function parseEmailDomainsInput(value: string): string[] {
  return [
    ...new Set(
      value
        .split(/[\s,;]+/)
        .map((entry) => entry.trim().toLowerCase().replace(/^@+/, ""))
        .filter(Boolean)
    ),
  ];
}

export function formatEmailDomainsForInput(domains?: string[] | null): string {
  if (!domains?.length) return "";
  return domains.join("\n");
}

export function extractEmailDomain(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at <= 0 || at === normalized.length - 1) return null;
  return normalized.slice(at + 1);
}

export function findOrganizationByEmailDomain(
  email: string,
  organizations: Array<{ id: string; emailDomains?: string[] | null }>
): { id: string } | null {
  const domain = extractEmailDomain(email);
  if (!domain) return null;
  for (const org of organizations) {
    const domains = org.emailDomains ?? [];
    if (domains.map((d) => d.toLowerCase()).includes(domain)) {
      return { id: org.id };
    }
  }
  return null;
}

export function resolveSubscriberCompanyDisplay(
  subscriber: Pick<Subscriber, "company" | "organizationId">,
  organizations: Array<{ id: string; name: string }>
): string {
  if (subscriber.organizationId) {
    const org = organizations.find((entry) => entry.id === subscriber.organizationId);
    if (org?.name) return org.name;
  }
  return subscriber.company?.trim() ?? "";
}
