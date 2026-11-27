import { NextRequest, NextResponse } from "next/server";
import {
  abonnementGet,
  abonnementPost,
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

  const result = await abonnementGet<{
    ok: boolean;
    deviceLimit?: number;
    registered?: boolean;
    limitReached?: boolean;
    cooldownEndsAt?: string | null;
    existingCount?: number;
    personalDeviceCount?: number;
  }>(`/devices/status?subscriberId=${encodeURIComponent(subscriber.id)}`, subscriber);

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: "Impossible de charger les appareils." },
      { status: result.status, headers: NO_STORE }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      devices: {
        limit: result.data.deviceLimit ?? 0,
        count: result.data.existingCount ?? 0,
        personalCount: result.data.personalDeviceCount ?? 0,
        registered: result.data.registered ?? false,
        limitReached: result.data.limitReached ?? false,
        cooldownEndsAt: result.data.cooldownEndsAt ?? null,
      },
    },
    { headers: NO_STORE }
  );
}

export async function POST(req: NextRequest) {
  const subscriber = await getAuthenticatedSubscriber();
  if (!subscriber) {
    return NextResponse.json(
      { ok: false, error: "Non authentifié." },
      { status: 401, headers: NO_STORE }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || !body.deviceId) {
    return NextResponse.json(
      { ok: false, error: "deviceId requis." },
      { status: 400, headers: NO_STORE }
    );
  }

  const result = await abonnementPost(
    "/devices/revoke",
    { subscriberId: subscriber.id, deviceId: String(body.deviceId) },
    subscriber
  );

  if (!result.ok) {
    return NextResponse.json(
      { ok: false, error: "Impossible de révoquer l'appareil." },
      { status: result.status, headers: NO_STORE }
    );
  }

  const data = result.data as { cooldownEndsAt?: string };
  return NextResponse.json(
    { ok: true, cooldownEndsAt: data.cooldownEndsAt },
    { headers: NO_STORE }
  );
}
