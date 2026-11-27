import AdminHeader from "@/components/AdminHeader";
import SponsoringNav from "@/components/SponsoringNav";
import { getSession } from "@/lib/session";
import { listEntries, getEntry, UID } from "@/lib/strapi";
import { authCatch } from "@/lib/auth-catch";
import { unwrapEntry } from "@/lib/breaking-news-admin";
import CampaignWizard from "@/components/pages/sponsored/CampaignWizard";
import { findBlockingCampaignForArticle } from "@/lib/sponsored/article-campaign-guard";

interface PageProps {
  searchParams: Promise<{ articleId?: string }>;
}

export default async function NouvelleCampagnePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const articleId = params?.articleId?.trim() ?? "";

  const session = await getSession();
  const token = session!.strapiToken;

  const [advertisersData, articleData, articleConflict] = await Promise.all([
    listEntries(token, UID.advertiser, { pageSize: 200, sort: "company_name:asc" }).catch(
      authCatch({ results: [] })
    ),
    articleId
      ? getEntry(token, UID.article, articleId, { "fields[0]": "title" } as Record<string, string>).catch(
          () => null
        )
      : Promise.resolve(null),
    articleId
      ? findBlockingCampaignForArticle(token, articleId).catch(() => null)
      : Promise.resolve(null),
  ]);

  const advertisers = (advertisersData?.results ?? []).map((a: Record<string, unknown>) => ({
    documentId: String(a.documentId ?? ""),
    name: String(a.company_name ?? a.documentId ?? ""),
    email: a.contact_email ? String(a.contact_email) : null,
    company: a.company_name ? String(a.company_name) : null,
  }));

  const articleRaw = articleData ? unwrapEntry(articleData) : null;
  const preselectedArticle =
    articleRaw?.title
      ? { documentId: articleId, title: String(articleRaw.title) }
      : null;

  return (
    <>
      <AdminHeader
        title="Nouvelle campagne"
        subtitle={
          preselectedArticle
            ? `Article : ${preselectedArticle.title}`
            : "Configurer et enregistrer une campagne sponsorisée"
        }
      />
      <SponsoringNav />
      <div className="flex-1 p-8 bg-gray-50">
        <CampaignWizard
          preselectedArticle={preselectedArticle}
          preselectedConflict={articleConflict}
          initialAdvertisers={advertisers}
        />
      </div>
    </>
  );
}
