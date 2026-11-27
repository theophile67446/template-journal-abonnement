/**
 * POST /api/sponsored/campaigns/[id]/cancel
 */
import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { cancelCampaignForAdmin } from "@/lib/sponsored/campaign-cancel";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;

  try {
    const result = await cancelCampaignForAdmin(session.strapiToken, id);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erreur annulation campagne";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
