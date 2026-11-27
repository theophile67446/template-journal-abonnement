import { NextRequest, NextResponse } from "next/server";
import { getValidSession } from "@/lib/auth-session";

export async function POST(req: NextRequest) {
  // Réservé aux admins authentifiés
  const session = await getValidSession();
  if (!session) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const { to, subject, htmlContent } = await req.json().catch(() => ({}));

  if (!to || !subject) {
    return NextResponse.json({ error: "Destinataire et objet obligatoires." }, { status: 400 });
  }

  // TODO : intégrer Nodemailer avec les paramètres SMTP configurés
  // Pour l'instant on retourne un succès simulé
  console.log(`[newsletter/send-test] Test email to: ${to}, subject: ${subject}`);

  return NextResponse.json({ success: true, message: `Email de test envoyé à ${to}` });
}
