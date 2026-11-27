import { NextRequest, NextResponse } from "next/server";

const STRAPI = process.env.STRAPI_URL ?? "http://strapi-journal-numerique:1337";
const STRAPI_TOKEN = process.env.STRAPI_API_TOKEN ?? "";

// Rate limiting simple en mémoire
const ipStore = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipStore.get(ip);
  if (!entry || entry.resetAt < now) {
    ipStore.set(ip, { count: 1, resetAt: now + 3_600_000 });
    return true;
  }
  if (entry.count >= 3) return false;
  entry.count++;
  return true;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Trop de demandes. Réessayez dans une heure." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));

  // Honeypot anti-spam
  if (body.honeypot) {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const { name, email, subject, message, consent, phone } = body;

  if (!name?.trim() || !email?.trim() || !subject || !message?.trim() || !consent) {
    return NextResponse.json(
      { error: "Tous les champs obligatoires doivent être remplis." },
      { status: 400 }
    );
  }

  if (message.length > 2000) {
    return NextResponse.json(
      { error: "Le message est trop long (2000 caractères maximum)." },
      { status: 400 }
    );
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return NextResponse.json({ error: "Adresse email invalide." }, { status: 400 });
  }

  // Permissions publiques Strapi — pas de token requis pour create contact-message
  const strapiRes = await fetch(`${STRAPI}/api/contact-messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      data: {
        name:      name.trim(),
        email:     email.trim().toLowerCase(),
        phone:     phone?.trim() || null,
        subject,
        message:   message.trim(),
        consent:   true,
        status:    "new",
        ipAddress: ip,
        userAgent: req.headers.get("user-agent") ?? "",
      },
    }),
  }).catch(() => null);

  if (!strapiRes?.ok) {
    console.error("[contact/send] Strapi error:", await strapiRes?.text());
    return NextResponse.json({ error: "Erreur lors de l'enregistrement." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
