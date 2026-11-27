import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";

const STRAPI       = process.env.STRAPI_URL       ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";

function headers() {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (STRAPI_TOKEN) h.Authorization = `Bearer ${STRAPI_TOKEN}`;
  return h;
}

export async function POST(req: NextRequest) {
  const { email, topics } = await req.json().catch(() => ({}));

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Adresse email invalide." }, { status: 400 });
  }

  const emailNorm = email.trim().toLowerCase();
  const topicsList: string[] =
    Array.isArray(topics) && topics.length > 0 ? topics : ["generalites"];

  // Vérifier si déjà inscrit (actif ou inactif)
  const checkRes = await fetch(
    `${STRAPI}/api/newsletter-subscribers?filters[email][$eq]=${encodeURIComponent(emailNorm)}&pagination[limit]=1`,
    { headers: headers() }
  ).catch(() => null);
  const checkData = await checkRes?.json().catch(() => ({}));
  const existing = checkData?.data?.[0];

  if (existing) {
    if (existing.isActive) {
      return NextResponse.json(
        { error: "Cette adresse email est déjà inscrite à notre newsletter." },
        { status: 409 }
      );
    }

    // Réinscription : réactiver l'abonné existant
    const reactivateRes = await fetch(
      `${STRAPI}/api/newsletter-subscribers/${existing.documentId ?? existing.id}`,
      {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify({
          data: {
            topics:      topicsList,
            isActive:    true,
            isConfirmed: true,
            confirmedAt: new Date().toISOString(),
          },
        }),
      }
    ).catch(() => null);

    if (!reactivateRes?.ok) {
      return NextResponse.json({ error: "Erreur lors de la réinscription." }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  }

  // Nouvel abonné — single opt-in (confirmé immédiatement)
  const createRes = await fetch(`${STRAPI}/api/newsletter-subscribers`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({
      data: {
        email:           emailNorm,
        topics:          topicsList,
        isActive:        true,
        isConfirmed:     true,
        confirmedAt:     new Date().toISOString(),
        unsubscribeToken: randomUUID(),
        source:          "page",
      },
    }),
  }).catch(() => null);

  if (!createRes?.ok) {
    const errText = await createRes?.text().catch(() => "");
    console.error("[newsletter/subscribe] Strapi error:", errText);
    return NextResponse.json({ error: "Erreur lors de l'inscription." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
