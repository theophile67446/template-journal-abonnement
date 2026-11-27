/**
 * Campagnes sponsoring — overview + liste
 */
import Link from "next/link";
import { Plus } from "lucide-react";
import AdminHeader from "@/components/AdminHeader";
import SponsoringNav from "@/components/SponsoringNav";
import CampaignsList from "@/components/pages/sponsored/CampaignsList";
import { btnPrimary } from "@/components/pages/sponsored/SponsoringUi";
import { requireSession } from "@/lib/require-session";
import { listEntries, UID } from "@/lib/strapi";
import { authCatch } from "@/lib/auth-catch";
import { listCampaignsForAdmin } from "@/lib/sponsored/fetch-campaigns";
import {
  getSponsoringOverview,
  formatSponsoringOverviewLine,
} from "@/lib/sponsored/dashboard-summary";

export default async function SponsoringDashboardPage() {
  const session = await requireSession();

  const [campaignList, advertisersData, overview] = await Promise.all([
    listCampaignsForAdmin(session.strapiToken, { page: 1, pageSize: 25 }).catch(() => ({
      campaigns: [],
      total: 0,
    })),
    listEntries(session.strapiToken, UID.advertiser, {
      pageSize: 200,
      sort: "company_name:asc",
      "fields[0]": "company_name",
    }).catch(authCatch({ results: [] })),
    getSponsoringOverview(session.strapiToken).catch(() => ({
      totalCampaigns: 0,
      activeCampaigns: 0,
      scheduledCampaigns: 0,
      totalPageViews: 0,
      totalClicks: 0,
      avgCTR: 0,
    })),
  ]);

  const advertisers = (advertisersData.results ?? []).map((a: Record<string, unknown>) => ({
    documentId: String(a.documentId ?? ""),
    name: String(a.company_name ?? a.documentId ?? ""),
  }));

  return (
    <>
      <AdminHeader
        title="Campagne"
        subtitle={formatSponsoringOverviewLine(overview)}
        actions={
          <Link
            href="/admin/articles-sponsorises/campagnes/nouveau"
            className={btnPrimary}
          >
            <Plus size={14} />
            Nouvelle campagne
          </Link>
        }
      />
      <SponsoringNav />
      <div className="flex-1 p-6 bg-gray-50">
        <CampaignsList
          embedded
          initialCampaigns={campaignList.campaigns}
          advertisers={advertisers}
          totalCount={campaignList.total}
        />
      </div>
    </>
  );
}
