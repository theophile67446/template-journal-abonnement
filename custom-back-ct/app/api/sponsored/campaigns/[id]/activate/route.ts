/**
 * POST /api/sponsored/campaigns/[id]/activate
 * Passe draft → scheduled → active (via lifecycle) pour démarrer le tracking.
 */
import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { activateCampaignForAdmin } from "@/lib/sponsored/campaign-activate";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  try {
    const result = await activateCampaignForAdmin(session.strapiToken, id);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur activation campagne";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
