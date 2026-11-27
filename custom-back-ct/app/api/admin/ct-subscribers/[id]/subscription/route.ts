import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";

const CT_BACK_URL = (process.env.CT_BACK_URL || process.env.STRAPI_CT_URL || "http://strapi-ct:1337").replace(/\/$/, "");
const CT_BACK_API_TOKEN = process.env.CT_BACK_API_TOKEN || process.env.STRAPI_API_TOKEN || "";

function ctHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (CT_BACK_API_TOKEN) h.Authorization = `Bearer ${CT_BACK_API_TOKEN}`;
  return h;
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Corps invalide." }, { status: 400 });

  const res = await fetch(`${CT_BACK_URL}/api/ct-subscriptions/upsert-for-subscriber`, {
    method: "POST",
    headers: ctHeaders(),
    body: JSON.stringify({
      subscriberDocumentId: id,
      status:        body.status        || "en_attente",
      planCode:      body.planCode      || null,
      planLabel:     body.planLabel     || null,
      coversDigital: body.coversDigital ?? true,
      coversPdf:     body.coversPdf     ?? false,
      startDate:     body.startDate     || null,
      endDate:       body.endDate       || null,
      paymentMethod: body.paymentMethod || null,
      notes:         body.notes         || null,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    return NextResponse.json({ error: err?.error?.message ?? "Erreur sauvegarde abonnement." }, { status: res.status });
  }

  return NextResponse.json({ ok: true });
}
