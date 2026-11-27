import "server-only";

import { strapiRestGet } from "@/lib/sponsored/rest";
import { BLOCKING_CAMPAIGN_STATUSES } from "@/lib/sponsored/campaign-status";

export interface ArticleCampaignConflict {
  documentId: string;
  status: string;
  sponsorshipModel?: string;
  startAt?: string | null;
  endAt?: string | null;
  articleTitle?: string;
}

/** Campagne bloquante existante pour un article (draft → boost_ended). */
export async function findBlockingCampaignForArticle(
  token: string,
  articleDocumentId: string
): Promise<ArticleCampaignConflict | null> {
  if (!articleDocumentId) return null;

  const p = new URLSearchParams();
  p.set("filters[article][documentId][$eq]", articleDocumentId);
  BLOCKING_CAMPAIGN_STATUSES.forEach((s, i) =>
    p.set(`filters[status][$in][${i}]`, s)
  );
  p.set("fields[0]", "documentId");
  p.set("fields[1]", "status");
  p.set("fields[2]", "sponsorshipModel");
  p.set("fields[3]", "startAt");
  p.set("fields[4]", "endAt");
  p.set("populate[article][fields][0]", "title");
  p.set("pagination[limit]", "1");

  const res = await strapiRestGet(token, `/api/sponsored-campaigns?${p}`);
  if (!res.ok) return null;

  const json = (await res.json().catch(() => ({}))) as {
    data?: Array<Record<string, unknown>>;
  };
  const row = json.data?.[0];
  if (!row?.documentId) return null;

  const art = row.article as Record<string, unknown> | undefined;
  return {
    documentId: String(row.documentId),
    status: String(row.status ?? "draft"),
    sponsorshipModel: row.sponsorshipModel ? String(row.sponsorshipModel) : undefined,
    startAt: row.startAt ? String(row.startAt) : null,
    endAt: row.endAt ? String(row.endAt) : null,
    articleTitle: art?.title ? String(art.title) : undefined,
  };
}

/** Map articleDocumentId → campagne bloquante (pour recherche wizard). */
export async function fetchBlockingCampaignsByArticle(
  token: string,
  articleDocumentIds: string[]
): Promise<Map<string, ArticleCampaignConflict>> {
  const ids = [...new Set(articleDocumentIds.filter(Boolean))];
  const out = new Map<string, ArticleCampaignConflict>();
  if (ids.length === 0) return out;

  // Requêtes par lot (Strapi $in sur relation article)
  const p = new URLSearchParams();
  ids.forEach((id, i) => p.set(`filters[article][documentId][$in][${i}]`, id));
  BLOCKING_CAMPAIGN_STATUSES.forEach((s, i) =>
    p.set(`filters[status][$in][${i}]`, s)
  );
  p.set("fields[0]", "documentId");
  p.set("fields[1]", "status");
  p.set("fields[2]", "sponsorshipModel");
  p.set("fields[3]", "startAt");
  p.set("fields[4]", "endAt");
  p.set("populate[article][fields][0]", "documentId");
  p.set("populate[article][fields][1]", "title");
  p.set("pagination[limit]", "100");

  const res = await strapiRestGet(token, `/api/sponsored-campaigns?${p}`);
  if (!res.ok) return out;

  const json = (await res.json().catch(() => ({}))) as {
    data?: Array<Record<string, unknown>>;
  };

  for (const row of json.data ?? []) {
    const art = row.article as Record<string, unknown> | undefined;
    const articleId = art?.documentId ? String(art.documentId) : "";
    if (!articleId || !row.documentId) continue;
    out.set(articleId, {
      documentId: String(row.documentId),
      status: String(row.status ?? "draft"),
      sponsorshipModel: row.sponsorshipModel ? String(row.sponsorshipModel) : undefined,
      startAt: row.startAt ? String(row.startAt) : null,
      endAt: row.endAt ? String(row.endAt) : null,
      articleTitle: art?.title ? String(art.title) : undefined,
    });
  }
  return out;
}
