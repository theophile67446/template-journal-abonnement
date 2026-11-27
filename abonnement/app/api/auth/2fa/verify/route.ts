import { NextRequest, NextResponse } from "next/server";
import { createSession, setSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as
      | { email?: string; code?: string }
      | null;

    const email = body?.email?.trim().toLowerCase() ?? "";
    const code = body?.code?.trim() ?? "";

    if (!email || !code) {
      return NextResponse.json(
        { ok: false, error: "Email et code 2FA requis. / Email and 2FA code are required." },
        { status: 400 }
      );
    }

    const verifyRes = await fetch(`${strapiBaseUrl}/api/auth/2fa/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, code }),
      cache: "no-store",
    });

    const data = (await verifyRes.json().catch(() => null)) as
      | {
        ok?: boolean;
        error?: string;
        account?: { id?: string; email?: string; role?: string };
        accountType?: "admin" | "subscriber";
      }
      | null;

    if (!verifyRes.ok || !data?.ok) {
      return NextResponse.json(
        { ok: false, error: data?.error ?? "Code 2FA invalide." },
        { status: verifyRes.status || 401 }
      );
    }

    if (data.accountType !== "admin" || !data.account?.id || !data.account?.email) {
      return NextResponse.json(
        { ok: false, error: "Reponse 2FA invalide pour une session administrateur. / Invalid 2FA response for an admin session." },
        { status: 400 }
      );
    }

    const token = await createSession({
      userId: data.account.id,
      email: data.account.email,
      accountType: "admin",
      role: data.account.role,
    });

    const response = NextResponse.json({
      ok: true,
      account: data.account,
      accountType: "admin",
    });
    setSessionCookie(response, token);
    return response;
  } catch (error) {
    console.error("[auth/2fa/verify] Error:", error);
    return NextResponse.json(
      { ok: false, error: "Erreur serveur interne. / Internal server error." },
      { status: 500 }
    );
  }
}