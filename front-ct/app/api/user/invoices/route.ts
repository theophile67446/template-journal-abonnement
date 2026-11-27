import { NextResponse } from "next/server";
import {
  abonnementGet,
  getAuthenticatedSubscriber,
  NO_STORE,
} from "@/lib/abonnement-api";

export const dynamic = "force-dynamic";

export async function GET() {
  const subscriber = await getAuthenticatedSubscriber();
  if (!subscriber) {
    return NextResponse.json(
      { ok: false, error: "Non authentifié." },
      { status: 401, headers: NO_STORE }
    );
  }

  const result = await abonnementGet<{ data: any[]; meta?: any }>(
    `/invoices?filters[subscriberId][$eq]=${encodeURIComponent(
      subscriber.id
    )}&sort=date:desc&pagination[limit]=100`,
    subscriber
  );

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: "Impossible de charger les factures." },
      { status: result.status, headers: NO_STORE }
    );
  }

  const items = (result.data.data || []).map((item: any) => {
    const root = item.attributes || item;
    return {
      id: root.reference || item.documentId || String(item.id),
      date: root.date || root.createdAt,
      description: root.period || "Abonnement",
      amount: root.amount,
      status: root.paymentStatus || "En attente",
      provider: root.paymentProvider,
      phone: root.paymentPhone,
      paidAt: root.paidAt,
    };
  });

  return NextResponse.json({ ok: true, items }, { headers: NO_STORE });
}
