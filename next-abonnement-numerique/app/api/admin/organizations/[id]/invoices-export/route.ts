import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-organizations-auth";
import { fetchOrganizationById } from "@/lib/organizations-strapi";
import { buildStrapiHeaders, strapiBaseUrl } from "@/lib/reader-strapi";
import { organizationInvoicesToCsv } from "@/lib/organization-analytics";
import type { Invoice, Subscriber } from "@/lib/data";

export const dynamic = "force-dynamic";

function mapInvoice(raw: Record<string, unknown>): Invoice | null {
  const id = String(raw.documentId ?? raw.id ?? "");
  if (!id) return null;
  return {
    id,
    reference: typeof raw.reference === "string" ? raw.reference : "",
    subscriberId: typeof raw.subscriberId === "string" ? raw.subscriberId : "",
    subscriptionId:
      typeof raw.subscriptionId === "string" ? raw.subscriptionId : "",
    organizationId:
      typeof raw.organizationId === "string" ? raw.organizationId : null,
    date: typeof raw.date === "string" ? raw.date : "",
    period: typeof raw.period === "string" ? raw.period : "",
    amount: typeof raw.amount === "string" ? raw.amount : String(raw.amount ?? ""),
    status: (raw.status as Invoice["status"]) ?? "En attente",
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const organization = await fetchOrganizationById(id);
  if (!organization) {
    return NextResponse.json(
      { ok: false, error: "Organisation introuvable." },
      { status: 404 }
    );
  }

  try {
    const query = new URLSearchParams();
    query.set("filters[organizationId][$eq]", id);
    query.set("pagination[pageSize]", "1000");
    query.set("sort[0]", "date:desc");

    const [invoiceRes, subscriberRes] = await Promise.all([
      fetch(`${strapiBaseUrl}/api/invoices?${query.toString()}`, {
        headers: buildStrapiHeaders(),
        cache: "no-store",
      }),
      fetch(`${strapiBaseUrl}/api/subscribers?pagination[pageSize]=1000`, {
        headers: buildStrapiHeaders(),
        cache: "no-store",
      }),
    ]);

    const invoicePayload = await invoiceRes.json().catch(() => null);
    const subscriberPayload = await subscriberRes.json().catch(() => null);

    const invoices = (Array.isArray(invoicePayload?.data) ? invoicePayload.data : [])
      .map((entry: Record<string, unknown>) => mapInvoice(entry))
      .filter((entry: Invoice | null): entry is Invoice => Boolean(entry));

    const subscribers = (Array.isArray(subscriberPayload?.data)
      ? subscriberPayload.data
      : []
    ).map((entry: Record<string, unknown>) => ({
      id: String(entry.documentId ?? entry.id ?? ""),
      name: typeof entry.name === "string" ? entry.name : "",
      email: typeof entry.email === "string" ? entry.email : "",
      category: typeof entry.category === "string" ? entry.category : "",
      company: typeof entry.company === "string" ? entry.company : "",
      status: "actif" as const,
      subscription: "",
      expiry: "",
      phone: "",
      createdAt: "",
      lastAccess: "",
      password: "",
      defaultPassword: "",
      mustChangePassword: false,
      preferredResetChannel: "email" as const,
      isActive: true,
    })) as Subscriber[];

    const csv = organizationInvoicesToCsv(organization.name, invoices, subscribers);
    const filename = `factures-${organization.name.replace(/[^\w.-]+/g, "_")}.csv`;

    return new NextResponse("\uFEFF" + csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Export factures impossible.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
