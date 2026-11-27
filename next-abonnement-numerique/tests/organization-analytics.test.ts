import { describe, expect, it } from "vitest";
import {
  buildOrganizationArrReport,
  organizationInvoicesToCsv,
} from "@/lib/organization-analytics";
import type { Invoice, Organization, Subscriber, Subscription } from "@/lib/data";

const baseOrg: Organization = {
  id: "org-1",
  name: "ACME",
  category: "entreprise",
  isActive: true,
};

describe("lib/organization-analytics", () => {
  it("buildOrganizationArrReport agrège membres, factures et abonnements", () => {
    const cutoff = new Date(2026, 0, 1);
    const rows = buildOrganizationArrReport({
      organizations: [baseOrg],
      subscribers: [
        { organizationId: "org-1" } as Subscriber,
        { organizationId: "org-1" } as Subscriber,
        { organizationId: null } as Subscriber,
      ],
      invoices: [
        {
          status: "Payée",
          organizationId: "org-1",
          date: "15/06/2026",
          amount: "50 000 FCFA",
        } as Invoice,
        {
          status: "En attente",
          organizationId: "org-1",
          date: "15/06/2026",
          amount: "10 000 FCFA",
        } as Invoice,
      ],
      subscriptions: [
        { organizationId: "org-1", status: "actif" } as Subscription,
      ],
      cutoff,
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].memberCount).toBe(2);
    expect(rows[0].paidRevenue).toBe(50000);
    expect(rows[0].invoiceCount).toBe(1);
    expect(rows[0].activeOrgSubscriptions).toBe(1);
  });

  it("organizationInvoicesToCsv", () => {
    const csv = organizationInvoicesToCsv(
      "ACME",
      [
        {
          reference: "F-1",
          date: "01/01/2026",
          status: "Payée",
          amount: "1000",
          period: "2026",
          subscriberId: "sub-1",
        } as Invoice,
      ],
      [{ id: "sub-1", name: "Jean", email: "j@acme.cm" } as Subscriber]
    );
    expect(csv).toContain("Organisation;ACME");
    expect(csv).toContain("Jean");
    expect(csv).toContain("j@acme.cm");
  });
});
