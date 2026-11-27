/**
 * GET /api/sponsored/campaigns/check-article?articleId=...&articleId=...
 * Vérifie si un ou plusieurs articles ont déjà une campagne bloquante.
 */
import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import {
  findBlockingCampaignForArticle,
  fetchBlockingCampaignsByArticle,
} from "@/lib/sponsored/article-campaign-guard";

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const articleIds = [
    ...new Set(
      new URL(req.url).searchParams
        .getAll("articleId")
        .map((id) => id.trim())
        .filter(Boolean)
    ),
  ];

  if (articleIds.length === 0) {
    return NextResponse.json({ error: "articleId requis" }, { status: 400 });
  }

  if (articleIds.length === 1) {
    const articleId = articleIds[0]!;
    const conflict = await findBlockingCampaignForArticle(session.strapiToken, articleId);
    return NextResponse.json({
      articleId,
      blocked: !!conflict,
      campaign: conflict,
    });
  }

  const map = await fetchBlockingCampaignsByArticle(session.strapiToken, articleIds);
  const conflicts = Object.fromEntries(
    articleIds.map((id) => [id, map.get(id) ?? null])
  );

  return NextResponse.json({ conflicts });
}
