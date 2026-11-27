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
    `/payment-transactions?sort=paidAt:desc&pagination[limit]=100`,
    subscriber
  );

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: "Impossible de charger les paiements." },
      { status: result.status, headers: NO_STORE }
    );
  }

  const items = (result.data.data || []).map((item: any) => {
    const root = item.attributes || item;
    return {
      id: root.internalReference || item.documentId || String(item.id),
      date: root.paidAt || root.createdAt,
      amount: root.amount,
      currency: root.currency || "XAF",
      provider: root.provider,
      method: root.method,
      status: root.transactionStatus || "initiated",
      phone: root.phoneNumber,
      providerReference: root.providerReference,
    };
  });

  return NextResponse.json({ ok: true, items }, { headers: NO_STORE });
}
