/**
 * Hub Sponsoring — grille tarifaire des modèles
 */
import AdminHeader from "@/components/AdminHeader";
import SponsoringNav from "@/components/SponsoringNav";
import SponsorshipModelsPanel from "@/components/pages/sponsored/SponsorshipModelsPanel";
import { requireSession } from "@/lib/require-session";
import { getSponsorshipModels } from "@/lib/sponsored/pricing-server";
import { authCatch } from "@/lib/auth-catch";
import { buildModelConfig, SPONSORSHIP_MODELS } from "@/lib/sponsored/model-config";

export default async function ArticlesSponsorisesPage() {
  const session = await requireSession();
  const models = await getSponsorshipModels(session.strapiToken).catch(
    authCatch(SPONSORSHIP_MODELS.map((m) => buildModelConfig(m)))
  );

  return (
    <>
      <AdminHeader title="Modèles" subtitle="Grille tarifaire journalière des campagnes sponsorisées" />
      <SponsoringNav />
      <div className="flex-1 p-6 bg-gray-50">
        <SponsorshipModelsPanel initialModels={models} />
      </div>
    </>
  );
}
