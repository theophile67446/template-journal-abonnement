import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  entitlementsFromSubscription,
  fetchSubscriberEntitlements,
  type SubscriberEntitlements,
} from "@/lib/entitlements";
import { resolveSsoAuth } from "@/lib/sso-resolve";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const jar = await cookies();
  const resolved = await resolveSsoAuth(jar);

  if (!resolved.authenticated) {
    return NextResponse.json(
      { authenticated: false },
      { headers: NO_STORE }
    );
  }

  let entitlements: SubscriberEntitlements =
    resolved.entitlements ?? entitlementsFromSubscription(resolved.subscription);

  if (
    !resolved.entitlements &&
    !resolved.subscription &&
    resolved.subscriber.id
  ) {
    entitlements = await fetchSubscriberEntitlements(resolved.subscriber.id);
  } else if (
    entitlements.status === "aucun" &&
    !entitlements.digitalArticles &&
    resolved.subscriber.id &&
    resolved.source === "legacy"
  ) {
    entitlements = await fetchSubscriberEntitlements(resolved.subscriber.id);
  }

  return NextResponse.json(
    {
      authenticated: true,
      subscriber: resolved.subscriber,
      subscription: resolved.subscription ?? null,
      entitlements,
      source: resolved.source,
    },
    { headers: NO_STORE }
  );
}
