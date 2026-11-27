/**
 * Fiche campagne sponsorisée
 */
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CampaignDetail from "@/components/pages/sponsored/CampaignDetail";
import { requireSession } from "@/lib/require-session";
import { fetchCampaignForAdmin } from "@/lib/sponsored/fetch-campaign";

export default async function CampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const campaign = await fetchCampaignForAdmin(session.strapiToken, id);

  if (!campaign) {
    return (
      <>
        <header className="bg-white border-b border-gray-100 px-8 py-3 flex items-center gap-3 shadow-[0_1px_3px_rgba(0,0,0,.05)]">
          <Link
            href="/admin/articles-sponsorises/tableau-de-bord"
            className="shrink-0 p-1 -ml-1 text-gray-400 hover:text-[#1d2327] transition-colors"
          >
            <ArrowLeft size={18} />
          </Link>
          <h1 className="text-lg font-semibold text-[#1d2327]">Campagne introuvable</h1>
        </header>
        <div className="flex-1 p-6 bg-gray-50 text-center">
          <p className="text-[13px] text-gray-500">Cette campagne n&apos;existe pas ou n&apos;est plus disponible.</p>
          <Link
            href="/admin/articles-sponsorises/tableau-de-bord"
            className="text-[13px] text-ct-green hover:underline mt-2 inline-block"
          >
            Retour aux campagnes
          </Link>
        </div>
      </>
    );
  }

  return (
    <>
      <header className="bg-white border-b border-gray-100 px-8 py-3 flex items-center justify-between shadow-[0_1px_3px_rgba(0,0,0,.05)]">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/admin/articles-sponsorises/tableau-de-bord"
            className="shrink-0 p-1 -ml-1 text-gray-400 hover:text-[#1d2327] transition-colors"
            title="Retour aux campagnes"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-[#1d2327] truncate">
              {campaign.article?.title ?? "Campagne sponsorisée"}
            </h1>
            {(campaign.advertiser?.name ?? campaign.documentId) && (
              <p className="text-sm text-gray-500 mt-0.5">
                {campaign.advertiser?.name ?? campaign.documentId}
              </p>
            )}
          </div>
        </div>
      </header>
      <div className="flex-1 p-6 bg-gray-50">
        <CampaignDetail campaign={campaign} />
      </div>
    </>
  );
}
