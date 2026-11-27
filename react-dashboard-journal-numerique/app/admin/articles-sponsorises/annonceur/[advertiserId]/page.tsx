/**
 * CT-DOC-SPONSOR-001 §M7 — Vue campagnes filtrée par annonceur (admin-only)
 */

import { notFound } from "next/navigation";
import Link from "next/link";
import AdminHeader from "@/components/AdminHeader";
import SponsoringNav from "@/components/SponsoringNav";
import CampaignsList from "@/components/pages/sponsored/CampaignsList";
import { WpNotice } from "@/components/pages/sponsored/SponsoringUi";
import { requireSession } from "@/lib/require-session";
import { getEntry, UID } from "@/lib/strapi";
import { unwrapEntry } from "@/lib/breaking-news-admin";
import { listCampaignsForAdmin } from "@/lib/sponsored/fetch-campaigns";

export default async function AdvertiserCampaignsPage({
  params,
}: {
  params: Promise<{ advertiserId: string }>;
}) {
  const session = await requireSession();
  const { advertiserId } = await params;

  const [advRaw, campaignList] = await Promise.all([
    getEntry(session.strapiToken, UID.advertiser, advertiserId, {
      "fields[0]": "company_name",
      "fields[1]": "contact_email",
    }).catch(() => null),
    listCampaignsForAdmin(session.strapiToken, {
      page: 1,
      pageSize: 25,
      advertiserDocumentId: advertiserId,
    }).catch(() => ({ campaigns: [], total: 0 })),
  ]);

  const advertiser = unwrapEntry(advRaw);
  if (!advertiser?.documentId) notFound();

  const campaigns = campaignList.campaigns.map((c) => ({ ...c, priceAmount: null }));
  const totalCount = campaignList.total;
  const advName = String(advertiser.company_name ?? advertiser.documentId);
  const advEmail = advertiser.contact_email ? String(advertiser.contact_email) : null;

  return (
    <>
      <AdminHeader
        title={advName}
        subtitle={
          advEmail
            ? `${totalCount} campagne${totalCount !== 1 ? "s" : ""} · ${advEmail}`
            : `${totalCount} campagne${totalCount !== 1 ? "s" : ""}`
        }
      />
      <SponsoringNav />
      <div className="flex-1 p-6 bg-gray-50 space-y-4">
        <div className="flex items-center gap-2 text-[12px] text-gray-400">
          <Link href="/admin/articles-sponsorises/annonceur" className="hover:text-[#1d2327]">
            Annonceurs
          </Link>
          <span>/</span>
          <span className="text-[#1d2327]">{advName}</span>
        </div>

        <WpNotice type="info">
          Vue restreinte — montants HT et bouton d&apos;annulation masqués dans cette vue annonceur.
        </WpNotice>

        <CampaignsList
          initialCampaigns={campaigns}
          advertisers={[]}
          totalCount={totalCount}
          lockedAdvertiserId={advertiserId}
          hidePrice
          hideCancel
        />
      </div>
    </>
  );
}
