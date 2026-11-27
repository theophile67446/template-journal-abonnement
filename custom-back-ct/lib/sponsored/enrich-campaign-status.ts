import "server-only";

import { listEntries, UID } from "@/lib/strapi";
import { normalizeCampaignBusinessStatus } from "@/lib/sponsored/campaign-status";
import { strapiRestGet } from "@/lib/sponsored/rest";

function mapFromRows(rows: Array<{ documentId?: string; status?: unknown }>): Map<string, string> {
  const map = new Map<string, string>();
  for (const row of rows) {
    if (!row.documentId) continue;
    const docId = String(row.documentId);
    map.set(docId, normalizeCampaignBusinessStatus(row.status));
  }
  return map;
}

/** Statuts métier — REST puis repli CM (JWT admin). */
export async function fetchCampaignStatusMap(
  token: string,
  documentIds: string[]
): Promise<Map<string, string>> {
  const ids = [...new Set(documentIds.filter(Boolean))];
  if (ids.length === 0) return new Map();

  const p = new URLSearchParams();
  ids.forEach((id, i) => p.set(`filters[documentId][$in][${i}]`, id));
  p.set("fields[0]", "documentId");
  p.set("fields[1]", "status");
  p.set("pagination[limit]", String(Math.min(ids.length, 500)));

  const res = await strapiRestGet(token, `/api/sponsored-campaigns?${p}`);
  if (res.ok) {
    const json = (await res.json().catch(() => ({}))) as {
      data?: Array<{ documentId?: string; status?: string }>;
    };
    const map = mapFromRows(json.data ?? []);
    if (map.size > 0) return map;
  }

  try {
    const cmParams: Record<string, string | number> = {
      page: 1,
      pageSize: Math.min(ids.length, 500),
      "fields[0]": "documentId",
      "fields[1]": "status",
    };
    ids.forEach((id, i) => {
      cmParams[`filters[documentId][$in][${i}]`] = id;
    });
    const cm = await listEntries(token, UID.sponsoredCampaign, cmParams);
    return mapFromRows((cm?.results ?? []) as Array<{ documentId?: string; status?: unknown }>);
  } catch {
    return new Map();
  }
}
