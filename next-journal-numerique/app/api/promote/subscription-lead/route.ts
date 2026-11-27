import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const ABONNEMENT_API_URL = (
  process.env.STRAPI_ABONNEMENT_NUMERIQUE_PROMOTE_URL ||
  process.env.STRAPI_ABONNEMENT_NUMERIQUE_URL ||
  process.env.ABONNEMENT_API_URL ||
  "http://localhost:1338"
).replace(/\/$/, "");

const TIMEOUT_MS = 10_000;

const SubmitSchema = z.object({
  fullName:        z.string().min(2).max(200),
  email:           z.string().email().max(200),
  phone:           z.string().min(8).max(50),
  productCode:     z.string().min(1).max(100),
  productLabel:    z.string().min(1).max(300),
  productCategory: z.enum(["pub_meta", "abonnement", "prestation", "offre_speciale"]),
  priceLabel:      z.string().max(100).optional(),
});

export async function POST(req: NextRequest) {
  // Parse body
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  // Validation Zod
  const parsed = SubmitSchema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((i) => i.message)
      .join(", ");
    return NextResponse.json({ error: `Données invalides : ${message}` }, { status: 400 });
  }

  // Forward IP pour le rate limit strapi-abonnement-numerique
  const clientIp =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "unknown";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(
      `${ABONNEMENT_API_URL}/api/subscription-leads/submit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Forwarded-For": clientIp,
          "X-Source": "promote-landing",
        },
        body: JSON.stringify(parsed.data),
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    const responseBody = await res.json().catch(() => ({}));

    if (!res.ok) {
      // Transmettre le message d'erreur du back si dispo, sinon générique
      const errMsg =
        responseBody?.error?.message ??
        responseBody?.message ??
        responseBody?.error ??
        "Une erreur est survenue. Veuillez réessayer.";

      // Rate limit → 429 explicite
      if (res.status === 429) {
        return NextResponse.json(
          { error: "Trop de tentatives. Veuillez patienter quelques minutes avant de réessayer." },
          { status: 429 }
        );
      }

      return NextResponse.json({ error: errMsg }, { status: res.status >= 400 && res.status < 600 ? res.status : 500 });
    }

    // Succès — on ne renvoie que le strict nécessaire au client
    return NextResponse.json(
      {
        ok: true,
        referenceId: responseBody?.referenceId ?? responseBody?.data?.documentId ?? null,
      },
      { status: 201 }
    );
  } catch (err) {
    clearTimeout(timeoutId);

    if (err instanceof Error && err.name === "AbortError") {
      return NextResponse.json(
        { error: "Le service est temporairement indisponible. Veuillez réessayer dans quelques instants." },
        { status: 503 }
      );
    }

    // Erreur réseau / DNS
    return NextResponse.json(
      { error: "Impossible de joindre le serveur. Vérifiez votre connexion et réessayez." },
      { status: 502 }
    );
  }
}

// Rejeter toutes les autres méthodes HTTP
export async function GET() {
  return NextResponse.json({ error: "Method Not Allowed" }, { status: 405 });
}
