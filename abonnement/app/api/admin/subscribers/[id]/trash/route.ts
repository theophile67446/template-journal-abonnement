import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

const defaultStrapiUrl =
  process.env.NODE_ENV === "production"
    ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
    : "http://localhost:1337";

const strapiBaseUrl = (
  process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;

function strapiHeaders() {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (strapiApiToken) h.Authorization = `Bearer ${strapiApiToken}`;
  return h;
}

function isHashed(value: string) {
  return /^\$2[aby]\$/.test(value);
}

async function strapiGet(path: string) {
  const res = await fetch(`${strapiBaseUrl}${path}`, {
    headers: strapiHeaders(),
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

async function verifyAdminPassword(
  adminDocumentId: string,
  adminEmail: string,
  password: string
): Promise<boolean> {
  const byId = await strapiGet(
    `/api/admin-accounts/${encodeURIComponent(adminDocumentId)}?fields[0]=password&fields[1]=email`
  );
  let storedPassword =
    typeof byId?.data?.password === "string" ? byId.data.password : "";

  if (!storedPassword) {
    const byEmail = await strapiGet(
      `/api/admin-accounts?filters[email][$eqi]=${encodeURIComponent(adminEmail)}&pagination[pageSize]=1&fields[0]=password`
    );
    storedPassword =
      typeof byEmail?.data?.[0]?.password === "string" ? byEmail.data[0].password : "";
  }

  if (!storedPassword) {
    return false;
  }

  if (isHashed(storedPassword)) {
    return bcrypt.compare(password, storedPassword);
  }

  return storedPassword === password;
}

function isUnsupportedDeletedAtError(message: string) {
  const lower = message.toLowerCase();
  return lower.includes("deletedat") && lower.includes("invalid");
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ ok: false, error: "Authentification admin requise." }, { status: 401 });
  }

  const { id: subscriberId } = await params;
  const body = (await request.json().catch(() => null)) as { adminPassword?: string } | null;
  const adminPassword = typeof body?.adminPassword === "string" ? body.adminPassword : "";

  if (!adminPassword.trim()) {
    return NextResponse.json(
      { ok: false, error: "Mot de passe administrateur requis pour confirmer la suppression." },
      { status: 400 }
    );
  }

  const passwordOk = await verifyAdminPassword(session.userId, session.email, adminPassword.trim());
  if (!passwordOk) {
    return NextResponse.json(
      { ok: false, error: "Mot de passe administrateur incorrect." },
      { status: 403 }
    );
  }

  const deletedAt = new Date().toISOString();
  const payload = {
    deletedAt,
    isActive: false,
    accountStatus: "suspendu",
  };

  const response = await fetch(`${strapiBaseUrl}/api/subscribers/${encodeURIComponent(subscriberId)}`, {
    method: "PUT",
    headers: strapiHeaders(),
    body: JSON.stringify({ data: payload }),
    cache: "no-store",
  });

  const text = await response.text().catch(() => "");
  if (!response.ok) {
    let message = text;
    try {
      const parsed = JSON.parse(text) as { error?: { message?: string } };
      message = parsed?.error?.message ?? message;
    } catch {
      // ignore
    }

    if (isUnsupportedDeletedAtError(message)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Le champ corbeille (deletedAt) n'est pas disponible sur Strapi. Ajoutez-le au schéma abonné puis redéployez le backend.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { ok: false, error: message || `Échec Strapi (${response.status}).` },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, deletedAt, subscriberId });
}
