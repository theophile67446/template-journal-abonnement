import { strapiBaseUrl, strapiHeaders } from "@/lib/subscriber-org-auth";
import type { OrganizationRole } from "@/lib/data";

export async function createOrganizationInviteOnStrapi(input: {
  email: string;
  role: OrganizationRole;
  organizationId: string;
  invitedBySubscriberId: string;
  invitedByName: string;
}) {
  const response = await fetch(`${strapiBaseUrl}/api/organization-invites/create`, {
    method: "POST",
    headers: {
      ...strapiHeaders(),
      "x-account-type": "subscriber",
      "x-account-id": input.invitedBySubscriberId,
    },
    body: JSON.stringify({ data: input }),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.message || "Impossible de créer l'invitation.");
  }
  return payload;
}

export async function previewOrganizationInvite(token: string) {
  const response = await fetch(
    `${strapiBaseUrl}/api/organization-invites/preview/${encodeURIComponent(token)}`,
    { headers: strapiHeaders(), cache: "no-store" }
  );
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.ok === false) {
    return { ok: false as const, message: payload?.message || "Invitation invalide." };
  }
  return { ok: true as const, data: payload.data };
}

export async function acceptOrganizationInvite(input: {
  token: string;
  subscriberId: string;
}) {
  const response = await fetch(`${strapiBaseUrl}/api/organization-invites/accept`, {
    method: "POST",
    headers: {
      ...strapiHeaders(),
      "x-account-type": "subscriber",
      "x-account-id": input.subscriberId,
    },
    body: JSON.stringify({ data: input }),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.message || "Impossible d'accepter l'invitation.");
  }
  return payload;
}

export async function listOrganizationInvites(organizationId: string) {
  const query = new URLSearchParams();
  query.set("filters[organizationId][$eq]", organizationId);
  query.set("filters[inviteStatus][$eq]", "pending");
  query.set("pagination[limit]", "100");
  query.set("sort", "createdAt:desc");

  const response = await fetch(
    `${strapiBaseUrl}/api/organization-invites?${query.toString()}`,
    { headers: strapiHeaders(), cache: "no-store" }
  );
  if (!response.ok) return [];
  const payload = (await response.json()) as { data?: Array<Record<string, unknown>> };
  return payload.data ?? [];
}
