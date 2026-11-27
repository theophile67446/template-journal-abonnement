import { strapiBaseUrl, strapiHeaders } from "@/lib/subscriber-org-auth";
import { findActiveOrganizationSubscription } from "@/lib/organization-seats";
import type { OrganizationRole, Subscription } from "@/lib/data";
import { parseFrDate } from "@/lib/data";

function mapSubscriptionRaw(r: Record<string, unknown>): Subscription {
  return {
    id: String(r.documentId ?? r.id ?? ""),
    subscriberId: String(r.subscriberId ?? ""),
    subscriberName: String(r.subscriberName ?? ""),
    offerId: String(r.offerId ?? ""),
    offer: String(r.offer ?? ""),
    startDate: String(r.startDate ?? ""),
    endDate: String(r.endDate ?? ""),
    status: (r.subscriptionStatus ?? r.status ?? "en_attente") as Subscription["status"],
    amount: String(r.amount ?? ""),
    paymentMethod: String(r.paymentMethod ?? ""),
    organizationId: r.organizationId ? String(r.organizationId) : null,
    billingScope: r.billingScope === "organization" ? "organization" : "individual",
    seatCount: typeof r.seatCount === "number" ? r.seatCount : undefined,
  };
}

export async function fetchOrganizationMembers(organizationId: string) {
  const query = new URLSearchParams();
  query.set("filters[organization][documentId][$eq]", organizationId);
  query.set("pagination[limit]", "500");
  query.set("fields[0]", "documentId");
  query.set("fields[1]", "name");
  query.set("fields[2]", "email");
  query.set("fields[3]", "organizationRole");
  query.set("fields[4]", "accountStatus");
  query.set("fields[5]", "isActive");
  query.set("fields[6]", "lastAccess");

  const response = await fetch(`${strapiBaseUrl}/api/subscribers?${query.toString()}`, {
    headers: strapiHeaders(),
    cache: "no-store",
  });
  if (!response.ok) return [];
  const payload = (await response.json()) as { data?: Array<Record<string, unknown>> };
  return (payload.data ?? []).map((row) => ({
    id: String(row.documentId ?? row.id ?? ""),
    name: String(row.name ?? ""),
    email: String(row.email ?? ""),
    organizationRole: (row.organizationRole ?? "member") as OrganizationRole,
    status: String(row.accountStatus ?? "actif"),
    isActive: row.isActive !== false,
    lastAccess: String(row.lastAccess ?? ""),
  }));
}

export async function fetchOrganizationSubscriptions(organizationId: string) {
  const query = new URLSearchParams();
  query.set("filters[organizationId][$eq]", organizationId);
  query.set("filters[billingScope][$eq]", "organization");
  query.set("pagination[limit]", "50");

  const response = await fetch(`${strapiBaseUrl}/api/subscriptions?${query.toString()}`, {
    headers: strapiHeaders(),
    cache: "no-store",
  });
  if (!response.ok) return [] as Subscription[];
  const payload = (await response.json()) as { data?: Array<Record<string, unknown>> };
  return (payload.data ?? []).map(mapSubscriptionRaw);
}

export async function fetchOrganizationInvoices(organizationId: string) {
  const query = new URLSearchParams();
  query.set("filters[organizationId][$eq]", organizationId);
  query.set("pagination[limit]", "100");
  query.set("sort", "createdAt:desc");

  const response = await fetch(`${strapiBaseUrl}/api/invoices?${query.toString()}`, {
    headers: strapiHeaders(),
    cache: "no-store",
  });
  if (!response.ok) return [];
  const payload = (await response.json()) as { data?: Array<Record<string, unknown>> };
  return (payload.data ?? []).map((row) => ({
    id: String(row.documentId ?? row.id ?? ""),
    reference: String(row.reference ?? ""),
    subscriberId: String(row.subscriberId ?? ""),
    subscriptionId: String(row.subscriptionId ?? ""),
    date: String(row.date ?? ""),
    period: String(row.period ?? ""),
    amount: String(row.amount ?? ""),
    status: String(row.paymentStatus ?? row.status ?? "En attente"),
  }));
}

export async function buildOrganizationDashboard(organizationId: string) {
  const [members, subscriptions, invoices] = await Promise.all([
    fetchOrganizationMembers(organizationId),
    fetchOrganizationSubscriptions(organizationId),
    fetchOrganizationInvoices(organizationId),
  ]);

  const activeMembers = members.filter(
    (member) => member.isActive && member.status !== "suspendu"
  );
  const activeOrgSub = findActiveOrganizationSubscription(subscriptions, organizationId);
  const seatCount = Math.max(1, activeOrgSub?.seatCount ?? 0);
  const seatsUsed = activeMembers.length;

  return {
    members,
    activeMembersCount: seatsUsed,
    seatCount: activeOrgSub ? seatCount : 0,
    seatsAvailable: activeOrgSub ? Math.max(0, seatCount - seatsUsed) : 0,
    activeSubscription: activeOrgSub
      ? {
          id: activeOrgSub.id,
          offer: activeOrgSub.offer,
          startDate: activeOrgSub.startDate,
          endDate: activeOrgSub.endDate,
          status: activeOrgSub.status,
          seatCount: activeOrgSub.seatCount ?? 1,
          daysRemaining: activeOrgSub.endDate
            ? Math.max(
                0,
                Math.ceil(
                  (parseFrDate(activeOrgSub.endDate).getTime() - Date.now()) /
                    (24 * 60 * 60 * 1000)
                )
              )
            : null,
        }
      : null,
    invoices,
    pendingInvitesCount: 0,
  };
}
