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
    const name: string = body?.name?.toString().trim() ?? "";
    const email: string = body?.email?.toString().trim().toLowerCase() ?? "";
    const password: string = body?.password?.toString() ?? "";
    const phone: string = body?.phone?.toString().trim() ?? "";

    if (!name || !email || !password) {
      return NextResponse.json(
        { ok: false, error: "Nom, email et mot de passe requis." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { ok: false, error: "Le mot de passe doit contenir au moins 6 caractères." },
        { status: 400 }
      );
    }

    // Vérifier si l'email existe déjà
    const checkRes = await fetch(
      `${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers?filters[email][$eqi]=${encodeURIComponent(email)}&fields[0]=documentId&pagination[pageSize]=1`,
      { headers: strapiHeaders(), cache: "no-store", signal: AbortSignal.timeout(8_000) }
    );
    if (checkRes.ok) {
      const checkData = await checkRes.json().catch(() => null);
      if ((checkData?.data?.length ?? 0) > 0) {
        return NextResponse.json(
          { ok: false, error: "Un compte existe déjà avec cette adresse e-mail.", errorField: "email" },
          { status: 409 }
        );
      }
    }

    // Hasher le mot de passe via bcrypt (côté serveur Next.js)
    const bcrypt = await import("bcryptjs");
    const hashedPassword = await bcrypt.hash(password, 12);

    // Créer le subscriber dans strapi-journal-numerique
    const createRes = await fetch(`${STRAPI_JOURNAL_NUMERIQUE_URL}/api/ct-subscribers`, {
      method: "POST",
      headers: strapiHeaders(),
      body: JSON.stringify({
        data: {
          name,
          email,
          phone: phone || null,
          password: hashedPassword,
          accountStatus: "actif",
          isActive: true,
          registeredAt: new Date().toISOString(),
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    const createData = await createRes.json().catch(() => null);

    if (!createRes.ok) {
      const errMsg = createData?.error?.message ?? "Erreur lors de la création du compte.";
      return NextResponse.json(
        { ok: false, error: errMsg },
        { status: createRes.status }
      );
    }

    const subscriber = createData?.data;

    // Créer la session JWT
    const token = await createCtSession({
      userId: String(subscriber?.documentId ?? ""),
      email,
      accountType: "subscriber",
    });

    const response = NextResponse.json({
      ok: true,
      account: {
        id: subscriber?.documentId,
        name,
        email,
        accountStatus: "actif",
      },
    });

    setCtSessionCookie(response, token);
    return response;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[auth/signup]", message);
    return NextResponse.json(
      { ok: false, error: "Erreur lors de la création du compte. Réessayez." },
      { status: 500 }
    );
  }
}
