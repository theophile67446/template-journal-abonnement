import { parseEmailDomainsInput } from "@/lib/organization";
import type { OrganizationCategory } from "@/lib/data";

const VALID_CATEGORIES: OrganizationCategory[] = [
  "entreprise",
  "institution",
  "organisation_internationale",
];

export function buildOrganizationStrapiPayload(
  body: Record<string, unknown> | null
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  if (typeof body?.name === "string" && body.name.trim()) {
    payload.name = body.name.trim();
  }
  if (typeof body?.legalName === "string") {
    payload.legalName = body.legalName.trim();
  }
  if (
    typeof body?.category === "string" &&
    VALID_CATEGORIES.includes(body.category as OrganizationCategory)
  ) {
    payload.category = body.category;
  }
  if (typeof body?.email === "string") payload.email = body.email.trim();
  if (typeof body?.phone === "string") payload.phone = body.phone.trim();
  if (typeof body?.address === "string") payload.address = body.address.trim();
  if (typeof body?.taxId === "string") payload.taxId = body.taxId.trim();
  if (typeof body?.notes === "string") payload.notes = body.notes.trim();
  if (typeof body?.isActive === "boolean") payload.isActive = body.isActive;

  if (body && "emailDomains" in body) {
    const domains = Array.isArray(body.emailDomains)
      ? body.emailDomains
          .map((entry) => String(entry).trim().toLowerCase().replace(/^@+/, ""))
          .filter(Boolean)
      : typeof body.emailDomains === "string"
        ? parseEmailDomainsInput(body.emailDomains)
        : [];
    if (domains.length > 0) {
      payload.emailDomains = domains;
    }
  }

  if (body && "deviceLimit" in body) {
    const raw = body.deviceLimit;
    if (raw !== null && raw !== "" && raw !== undefined) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        payload.deviceLimit = parsed;
      }
    }
  }

  if (typeof body?.samlEnabled === "boolean") {
    payload.samlEnabled = body.samlEnabled;
  }
  if (typeof body?.samlMetadataUrl === "string") {
    payload.samlMetadataUrl = body.samlMetadataUrl.trim();
  }

  return payload;
}
