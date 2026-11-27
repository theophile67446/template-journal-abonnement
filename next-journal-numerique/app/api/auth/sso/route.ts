import { NextRequest, NextResponse } from "next/server";

import { resolveSsoAuth } from "@/lib/sso-resolve";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Résolution SSO abonné pour next-journal-numerique.
 *
 * Tests manuels (PROMPT 1.2) :
 * 1. Connecté sur abonnement (cookie `ct-session` partagé ou posé sur CT) :
 *    `curl -b "ct-session=TOKEN" http://localhost:3000/api/auth/sso`
 * 2. Sans session : `curl http://localhost:3000/api/auth/sso` → `{ ok: false }`
 * 3. Legacy : `curl -b "ct_front_session=TOKEN" http://localhost:3000/api/auth/sso`
 * 4. Dev ports différents (3000/3001) : cookie abonnement non envoyé à CT ;
 *    utiliser flux SSO consume (Phase 1.3+) ou legacy PremiumLoginModal.
 */
export async function GET(request: NextRequest) {
  const resolved = await resolveSsoAuth(request.cookies);

  if (!resolved.authenticated) {
    return NextResponse.json(
      { ok: false, authenticated: false },
      { status: 401, headers: NO_STORE }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      authenticated: true,
      source: resolved.source,
      subscriber: resolved.subscriber,
      subscription: resolved.subscription ?? null,
    },
    { status: 200, headers: NO_STORE }
  );
}
