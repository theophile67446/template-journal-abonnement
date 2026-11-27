import { NextRequest, NextResponse } from "next/server";

import { getSession } from "@/lib/session";
import { buildSsoBootstrap } from "@/lib/sso-bootstrap";
import { mergeHeaders, ssoCorsHeaders } from "@/lib/sso-cors";
import type { SsoBootstrapError } from "@/lib/types/sso";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function jsonWithCors(
  request: NextRequest,
  body: unknown,
  status: number
): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: mergeHeaders(NO_STORE, ssoCorsHeaders(request)),
  });
}

export async function OPTIONS(request: NextRequest) {
  const cors = ssoCorsHeaders(request);
  if (!cors["Access-Control-Allow-Origin"]) {
    return new NextResponse(null, { status: 204 });
  }
  return new NextResponse(null, {
    status: 204,
    headers: mergeHeaders(NO_STORE, cors),
  });
}

export async function GET(request: NextRequest) {
  const session = await getSession();

  if (!session) {
    return jsonWithCors(
      request,
      { ok: false, error: "Non authentifié." } satisfies SsoBootstrapError,
      401
    );
  }

  if (session.accountType !== "subscriber") {
    return jsonWithCors(
      request,
      { ok: false, error: "Réservé aux comptes abonnés." } satisfies SsoBootstrapError,
      403
    );
  }

  if (session.mustChangePassword) {
    return jsonWithCors(
      request,
      { ok: false, error: "Changement de mot de passe requis." } satisfies SsoBootstrapError,
      403
    );
  }

  const payload = await buildSsoBootstrap(session.userId, session.email);

  if (!payload) {
    return jsonWithCors(
      request,
      { ok: false, error: "Abonné introuvable." } satisfies SsoBootstrapError,
      404
    );
  }

  return jsonWithCors(request, payload, 200);
}
