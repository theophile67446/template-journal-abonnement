import type { Invoice, Organization, Subscriber, Subscription } from "@/lib/data";
import { parseFrDate } from "@/lib/data";

function parseAmount(raw: string): number {
  return Number(raw.replace(/[^\d]/g, "")) || 0;
}

export type OrganizationArrRow = {
  organizationId: string;
  name: string;
  category: string;
  memberCount: number;
  paidRevenue: number;
  invoiceCount: number;
  arrEstimate: number;
  activeOrgSubscriptions: number;
};

export function buildOrganizationArrReport(input: {
  organizations: Organization[];
  subscribers: Subscriber[];
  invoices: Invoice[];
  subscriptions: Subscription[];
  cutoff: Date;
}): OrganizationArrRow[] {
  const { organizations, subscribers, invoices, subscriptions, cutoff } = input;

  const membersByOrg = new Map<string, number>();
  for (const subscriber of subscribers) {
    if (!subscriber.organizationId || subscriber.deletedAt) continue;
    membersByOrg.set(
      subscriber.organizationId,
      (membersByOrg.get(subscriber.organizationId) ?? 0) + 1
    );
  }

  const rows = new Map<string, OrganizationArrRow>();

  for (const org of organizations) {
    if (org.deletedAt) continue;
    rows.set(org.id, {
      organizationId: org.id,
      name: org.name,
      category: org.category,
      memberCount: membersByOrg.get(org.id) ?? 0,
      paidRevenue: 0,
      invoiceCount: 0,
      arrEstimate: 0,
      activeOrgSubscriptions: 0,
    });
  }

  for (const invoice of invoices) {
    if (invoice.status !== "Payée" || !invoice.organizationId) continue;
    const d = parseFrDate(invoice.date);
    if (d < cutoff) continue;
    const row = rows.get(invoice.organizationId);
    if (!row) continue;
    const amount = parseAmount(invoice.amount);
    row.paidRevenue += amount;
    row.invoiceCount += 1;
  }

  for (const subscription of subscriptions) {
    if (!subscription.organizationId || subscription.status !== "actif") continue;
    const row = rows.get(subscription.organizationId);
    if (!row) continue;
    row.activeOrgSubscriptions += 1;
  }

  for (const row of rows.values()) {
    row.arrEstimate = row.paidRevenue;
  }

  return Array.from(rows.values())
    .filter((row) => row.paidRevenue > 0 || row.memberCount > 0 || row.activeOrgSubscriptions > 0)
    .sort((a, b) => b.paidRevenue - a.paidRevenue);
}

export function organizationInvoicesToCsv(
  organizationName: string,
  invoices: Invoice[],
  subscribers: Subscriber[]
): string {
  const subscriberById = new Map(subscribers.map((s) => [s.id, s]));
  const header = [
    "reference",
    "date",
    "statut",
    "montant",
    "periode",
    "abonne",
    "email_abonne",
  ].join(";");
  const lines = invoices.map((invoice) => {
    const sub = subscriberById.get(invoice.subscriberId);
    return [
      invoice.reference,
      invoice.date,
      invoice.status,
      invoice.amount,
      invoice.period,
      sub?.name ?? "",
      sub?.email ?? "",
    ]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(";");
  });
  return [`Organisation;${organizationName}`, header, ...lines].join("\n");
}
