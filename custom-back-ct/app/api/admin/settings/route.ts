import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { strapiRestGet, strapiRestFetch } from "@/lib/sponsored/rest";

const ALLOWED_KEYS = new Set(["kiosk_demo_page_limit"]);

const KEY_VALIDATORS: Record<string, (v: unknown) => string | null> = {
  kiosk_demo_page_limit: (v) => {
    const n = parseInt(String(v), 10);
    if (isNaN(n) || n < 1 || n > 5) return "Valeur invalide — doit être un entier entre 1 et 5.";
    return null;
  },
};

// Correspondance clé logique → champ Strapi SingleType platform-setting
const KEY_TO_STRAPI_FIELD: Record<string, string> = {
  kiosk_demo_page_limit: "kioskDemoPageLimit",
};

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const key = new URL(req.url).searchParams.get("key");
  if (!key || !ALLOWED_KEYS.has(key)) {
    return NextResponse.json({ error: "Clé invalide." }, { status: 400 });
  }

  const field = KEY_TO_STRAPI_FIELD[key]!;
  const res = await strapiRestGet(session.strapiToken, `/api/platform-setting?fields[0]=${field}`);
  if (!res.ok) return NextResponse.json({ error: "Erreur Strapi." }, { status: 502 });

  const json = await res.json().catch(() => ({}));
  const value = json?.data?.[field] ?? null;
  return NextResponse.json({ key, value });
}

export async function PUT(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const body = await req.json().catch(() => ({}));
  const { key, value } = body as { key?: string; value?: unknown };

  if (!key || !ALLOWED_KEYS.has(key)) {
    return NextResponse.json({ error: "Clé invalide." }, { status: 400 });
  }

  const validationError = KEY_VALIDATORS[key]?.(value);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const field = KEY_TO_STRAPI_FIELD[key]!;
  const res = await strapiRestFetch(
    session.strapiToken,
    `/api/platform-setting`,
    {
      method: "PUT",
      body: JSON.stringify({ data: { [field]: Number(value) } }),
    }
  );

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    const msg = errJson?.error?.message ?? `Erreur Strapi ${res.status}`;
    return NextResponse.json({ error: msg }, { status: 502 });
  }

  return NextResponse.json({ ok: true, key, value });
}
