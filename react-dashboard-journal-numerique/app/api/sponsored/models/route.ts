import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { getSponsorshipModels, updateSponsorshipModelPrice } from "@/lib/sponsored/pricing-server";
import { SPONSORSHIP_MODELS, type SponsorshipModel } from "@/lib/sponsored/model-config";

export async function GET() {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  try {
    const models = await getSponsorshipModels(session.strapiToken);
    return NextResponse.json({ models });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erreur serveur";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  try {
    const body = await req.json();
    const model = body.model as SponsorshipModel;
    const pricePerDay = Number(body.pricePerDay);

    if (!SPONSORSHIP_MODELS.includes(model)) {
      return NextResponse.json({ error: "Modèle invalide" }, { status: 400 });
    }
    if (!Number.isFinite(pricePerDay) || pricePerDay < 0) {
      return NextResponse.json({ error: "Prix journalier invalide" }, { status: 400 });
    }

    const updated = await updateSponsorshipModelPrice(session.strapiToken, model, pricePerDay);
    return NextResponse.json({ model: updated });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Erreur serveur";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
