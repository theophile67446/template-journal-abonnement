import type { Core } from '@strapi/strapi';

const ORG_UID = 'api::organization.organization' as any;

export function normalizeEmailDomain(value: string): string {
  return value.trim().toLowerCase().replace(/^@+/, '');
}

export function parseEmailDomains(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return [...new Set(raw.map((entry) => normalizeEmailDomain(String(entry))).filter(Boolean))];
  }
  if (typeof raw === 'string') {
    return [
      ...new Set(
        raw
          .split(/[\s,;]+/)
          .map((entry) => normalizeEmailDomain(entry))
          .filter(Boolean)
      ),
    ];
  }
  return [];
}

export function extractEmailDomain(email: string): string | null {
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf('@');
  if (at <= 0 || at === normalized.length - 1) return null;
  return normalizeEmailDomain(normalized.slice(at + 1));
}

export async function findOrganizationByEmailDomain(
  strapi: Core.Strapi,
  email: string
): Promise<{ documentId: string; name: string } | null> {
  const domain = extractEmailDomain(email);
  if (!domain) return null;

  try {
    const organizations =
      (await (strapi.documents(ORG_UID) as any).findMany({
        filters: {
          deletedAt: { $null: true },
          isActive: true,
        },
        pagination: { pageSize: 500 },
      })) || [];

    for (const org of organizations) {
      const domains = parseEmailDomains(org.emailDomains);
      if (domains.includes(domain) && org.documentId) {
        return {
          documentId: String(org.documentId),
          name: typeof org.name === 'string' ? org.name : domain,
        };
      }
    }
  } catch (error) {
    strapi.log.warn('[organization-email-domain] lookup failed', error);
  }

  return null;
}
