import { NextRequest, NextResponse } from "next/server";
import { createCtSession, setCtSessionCookie } from "@/lib/ct-session-create";

export const dynamic = "force-dynamic";

const STRAPI_JOURNAL_NUMERIQUE_URL = (
  process.env.STRAPI_JOURNAL_NUMERIQUE_URL ||
  process.env.STRAPI_CT_URL ||
  "http://strapi-journal-numerique:1337"
).replace(/\/$/, "");

const STRAPI_JOURNAL_NUMERIQUE_API_TOKEN =
  process.env.STRAPI_JOURNAL_NUMERIQUE_API_TOKEN ||
  process.env.STRAPI_API_TOKEN ||
  "";

function strapiHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (STRAPI_JOURNAL_NUMERIQUE_API_TOKEN) h.Authorization = `Bearer ${STRAPI_JOURNAL_NUMERIQUE_API_TOKEN}`;
  return h;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const email: string = body?.email?.toString().trim().toLowerCase() ?? "";
    const password: string = body?.password?.toString() ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { ok: false, error: "Email et mot de passe requis." },
        { status: 400 }
      );
    }

    const upstream = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-auth/login`, {
      method: "POST",
      headers: strapiHeaders(),
      body: JSON.stringify({ email, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok || !data?.ok) {
      const status = upstream.status === 401 || upstream.status === 403
        ? upstream.status
        : 401;
      return NextResponse.json(
        { ok: false, error: data?.error ?? "Identifiants incorrects." },
        { status }
      );
    }

    const account = data.account ?? {};

    // Créer le JWT ct-session (même format que abonnement/lib/session.ts)
    const token = await createCtSession({
      userId: String(account.id ?? ""),
      email: String(account.email ?? email),
      accountType: "subscriber",
      mustChangePassword: !!data.mustChangePassword,
    });

    const response = NextResponse.json({
      ok: true,
      account: {
        id: account.id,
        name: account.name,
        email: account.email,
        accountStatus: account.accountStatus,
        isActive: account.isActive !== false,
      },
      mustChangePassword: !!data.mustChangePassword,
    });

    setCtSessionCookie(response, token);
    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[auth/login]", message);
    return NextResponse.json(
      { ok: false, error: "Erreur de connexion. Réessayez." },
      { status: 500 }
    );
  }
}
