/**
 * CT-DOC-SPONSOR-001 §M7 — Index annonceurs (admin-only)
 */

import Link from "next/link";
import { Building2 } from "lucide-react";
import AdminHeader from "@/components/AdminHeader";
import SponsoringNav from "@/components/SponsoringNav";
import { Postbox, card } from "@/components/pages/sponsored/SponsoringUi";
import { requireSession } from "@/lib/require-session";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";

interface Advertiser {
  documentId: string;
  name: string;
  email?: string;
  activeCampaignsCount?: number;
}

export default async function AnnonceurIndexPage() {
  const session = await requireSession();

  const [advRes, campRes] = await Promise.all([
    fetch(
      `${STRAPI}/api/advertisers?pagination[limit]=200&fields[0]=name&fields[1]=email&sort=name:asc`,
      { headers: { Authorization: `Bearer ${session.strapiToken}` }, cache: "no-store" }
    ),
    fetch(
      `${STRAPI}/api/sponsored-campaigns?pagination[limit]=500&fields[0]=status&populate[advertiser][fields][0]=documentId&filters[status][$in][0]=active&filters[status][$in][1]=scheduled&filters[status][$in][2]=boost_ended`,
      { headers: { Authorization: `Bearer ${session.strapiToken}` }, cache: "no-store" }
    ),
  ]);

  const advJson = advRes.ok ? await advRes.json().catch(() => ({})) : {};
  const campJson = campRes.ok ? await campRes.json().catch(() => ({})) : {};

  const activeByAdv: Record<string, number> = {};
  for (const c of campJson.data ?? []) {
    const advId = c.advertiser?.documentId;
    if (advId) activeByAdv[advId] = (activeByAdv[advId] ?? 0) + 1;
  }

  const advertisers: Advertiser[] = (advJson.data ?? []).map((a: Record<string, unknown>) => ({
    documentId: String(a.documentId ?? ""),
    name: String(a.name ?? a.documentId ?? ""),
    email: a.email ? String(a.email) : undefined,
    activeCampaignsCount: activeByAdv[String(a.documentId ?? "")] ?? 0,
  }));

  return (
    <>
      <AdminHeader
        title="Annonceurs"
        subtitle={`${advertisers.length} annonceur${advertisers.length !== 1 ? "s" : ""} — vue campagnes filtrées`}
      />
      <SponsoringNav />
      <div className="flex-1 p-6 bg-gray-50">
        {advertisers.length === 0 ? (
          <Postbox title="Liste des annonceurs">
            <div className="py-8 text-center">
              <Building2 size={24} className="text-gray-200 mx-auto mb-2" />
              <p className="text-[13px] text-gray-400">Aucun annonceur enregistré.</p>
              <Link href="/admin/publicites/annonceurs" className="text-[13px] text-ct-green hover:underline mt-2 inline-block">
                Gérer les annonceurs
              </Link>
            </div>
          </Postbox>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {advertisers.map((adv) => (
              <Link
                key={adv.documentId}
                href={`/admin/articles-sponsorises/annonceur/${adv.documentId}`}
                className={`${card} p-4 hover:border-gray-300 transition-colors block`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                    <Building2 size={16} className="text-gray-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[13px] font-semibold text-[#1d2327] truncate">{adv.name}</h3>
                    {adv.email && <p className="text-[12px] text-gray-400 truncate mt-0.5">{adv.email}</p>}
                    <p className="text-[12px] text-gray-500 mt-2">
                      {(adv.activeCampaignsCount ?? 0) > 0
                        ? `${adv.activeCampaignsCount} campagne(s) active(s)`
                        : "Aucune campagne active"}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
