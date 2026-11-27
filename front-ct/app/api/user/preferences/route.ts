import { NextRequest, NextResponse } from "next/server";
import {
  abonnementGet,
  abonnementPut,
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
    `/subscribers?filters[documentId][$eq]=${encodeURIComponent(
      subscriber.id
    )}&fields[0]=documentId&fields[1]=newEditionNotificationChannel&fields[2]=preferredResetChannel&pagination[limit]=1`,
    subscriber
  );

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: "Impossible de charger les préférences." },
      { status: result.status, headers: NO_STORE }
    );
  }

  const root = result.data.data?.[0];
  const attrs = root?.attributes || root || {};

  return NextResponse.json(
    {
      ok: true,
      preferences: {
        newEditionNotificationChannel: attrs.newEditionNotificationChannel || "email",
        preferredResetChannel: attrs.preferredResetChannel || "email",
      },
    },
    { headers: NO_STORE }
  );
}

export async function PUT(req: NextRequest) {
  const subscriber = await getAuthenticatedSubscriber();
  if (!subscriber) {
    return NextResponse.json(
      { ok: false, error: "Non authentifié." },
      { status: 401, headers: NO_STORE }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { ok: false, error: "Corps invalide." },
      { status: 400, headers: NO_STORE }
    );
  }

  const allowed: Record<string, unknown> = {};
  if (body.newEditionNotificationChannel === "email" || body.newEditionNotificationChannel === "whatsapp") {
    allowed.newEditionNotificationChannel = body.newEditionNotificationChannel;
  }
  if (body.preferredResetChannel === "email" || body.preferredResetChannel === "sms" || body.preferredResetChannel === "whatsapp") {
    allowed.preferredResetChannel = body.preferredResetChannel;
  }

  if (Object.keys(allowed).length === 0) {
    return NextResponse.json(
      { ok: false, error: "Aucune préférence valide à modifier." },
      { status: 400, headers: NO_STORE }
    );
  }

  const result = await abonnementPut(`/subscribers/${subscriber.id}`, { data: allowed }, subscriber);

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: "Impossible de mettre à jour les préférences." },
      { status: result.status, headers: NO_STORE }
    );
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
