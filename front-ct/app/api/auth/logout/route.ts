import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { clearAllAuthCookies } from "@/lib/clear-auth-cookies";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function safeRedirectPath(raw: unknown): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const path = raw.trim();
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  return path;
}

/**
 * Déconnexion CT — efface les cookies locaux uniquement.
 * La session abonnement reste indépendante (séparation des responsabilités).
 */
export async function POST(request: NextRequest) {
  let bodyRedirect: string | null = null;
  try {
    const body = await request.json().catch(() => null);
    bodyRedirect = safeRedirectPath(body?.redirect);
  } catch {
    bodyRedirect = null;
  }

  const response = NextResponse.json(
    { ok: true, redirect: bodyRedirect ?? "/" },
    { headers: NO_STORE }
  );

  clearAllAuthCookies(response);

  // Effacement explicite via le jar de cookies serveur aussi
  const jar = await cookies();
  jar.delete("ct-session");
  jar.delete("ct_front_session");

  return response;
}
