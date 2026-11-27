import type { Core } from '@strapi/strapi';
import { findOrganizationByEmailDomain } from './organization-email-domain';

const ORG_UID = 'api::organization.organization' as any;

export const INSTITUTIONAL_SUBSCRIBER_CATEGORIES = [
  'entreprise',
  'institution',
  'organisation_internationale',
] as const;

export function isInstitutionalSubscriberCategory(category: unknown): boolean {
  return (
    typeof category === 'string' &&
    (INSTITUTIONAL_SUBSCRIBER_CATEGORIES as readonly string[]).includes(category)
  );
}

export function extractOrganizationDocumentId(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }
  if (typeof value === 'object' && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const docId = record.documentId ?? record.id;
    if (docId != null && String(docId).trim()) {
      return String(docId).trim();
    }
  }
  return null;
}

/**
 * Normalise la relation organization et synchronise company avec le nom de l'org.
 */
export async function normalizeSubscriberOrganizationData(
  strapi: Core.Strapi,
  data: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (!('organization' in data)) {
    return data;
  }

  const organizationDocumentId = extractOrganizationDocumentId(data.organization);
  if (!organizationDocumentId) {
    data.organization = null;
    return data;
  }

  try {
    const organization = await (strapi.documents(ORG_UID) as any).findOne({
      documentId: organizationDocumentId,
    });

    if (!organization?.documentId) {
      delete data.organization;
      return data;
    }

    data.organization = organization.documentId;
    const companyText = typeof data.company === 'string' ? data.company.trim() : '';
    if (!companyText && typeof organization.name === 'string') {
      data.company = organization.name;
    }
  } catch {
    delete data.organization;
  }

  return data;
}

function mapSubscriberCategoryToOrgCategory(
  category: string
): 'entreprise' | 'institution' | 'organisation_internationale' {
  if (category === 'institution') return 'institution';
  if (category === 'organisation_internationale') return 'organisation_internationale';
  return 'entreprise';
}

/**
 * Pour l'import abonnés : rattache au référentiel org si catégorie institutionnelle,
 * sinon conserve le texte employeur sans lien organizationId.
 */
export async function resolveOrganizationFromCompanyName(
  strapi: Core.Strapi,
  company: string,
  subscriberCategory: string
): Promise<{ organization: string | null; company: string }> {
  const trimmed = (company || '').trim();
  if (!trimmed) {
    return { organization: null, company: '' };
  }

  if (!isInstitutionalSubscriberCategory(subscriberCategory)) {
    return { organization: null, company: trimmed };
  }

  try {
    const existing = await (strapi.documents(ORG_UID) as any).findMany({
      filters: {
        name: { $eqi: trimmed },
        deletedAt: { $null: true },
      },
      limit: 1,
    });

    const match = existing?.[0];
    if (match?.documentId) {
      return {
        organization: String(match.documentId),
        company: typeof match.name === 'string' ? match.name : trimmed,
      };
    }

    const created = await (strapi.documents(ORG_UID) as any).create({
      data: {
        name: trimmed,
        category: mapSubscriberCategoryToOrgCategory(subscriberCategory),
        isActive: true,
      },
    });

    return {
      organization: String(created?.documentId ?? ''),
      company: typeof created?.name === 'string' ? created.name : trimmed,
    };
  } catch {
    return { organization: null, company: trimmed };
  }
}

export async function resolveOrganizationSignupFields(
  strapi: Core.Strapi,
  input: {
    email?: string;
    organizationId?: string | null;
    company?: string;
    category?: string;
  }
): Promise<{ organization: string | null; company: string; matchedByEmailDomain?: boolean }> {
  const company = (input.company || '').trim();
  const organizationId = (input.organizationId || '').trim();
  const email = (input.email || '').trim().toLowerCase();

  if (!organizationId && email) {
    const domainMatch = await findOrganizationByEmailDomain(strapi, email);
    if (domainMatch?.documentId) {
      return {
        organization: domainMatch.documentId,
        company: domainMatch.name || company,
        matchedByEmailDomain: true,
      };
    }
  }

  if (!organizationId) {
    return { organization: null, company };
  }

  try {
    const organization = await (strapi.documents(ORG_UID) as any).findOne({
      documentId: organizationId,
    });

    if (!organization?.documentId) {
      return { organization: null, company };
    }

    return {
      organization: organization.documentId,
      company: (organization.name as string) || company,
    };
  } catch {
    return { organization: null, company };
  }
}
