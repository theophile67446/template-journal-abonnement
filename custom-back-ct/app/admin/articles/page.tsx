import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import ArticlesTable from "@/components/pages/ArticlesTable";
import { Suspense } from "react";

interface SearchParams { page?: string; search?: string; status?: string; rubric?: string; featured?: string; sponsored?: string }

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  const token = session!.strapiToken;
  const sp = await searchParams;

  const page = parseInt(sp.page ?? "1");
  const PAGE_SIZE = 20;

  // ── Étape 1 : Récupérer tous les articles en une seule requête CM ──
  // L'API CM ne filtre pas correctement publishedAt, donc on récupère tout
  // et on filtre côté serveur. 209 articles en 0.4s, c'est acceptable.
  const [allData, rubricsData] = await Promise.all([
    listEntries(token, UID.article, {
      pageSize: 600,
      page: 1,
      sort: "updatedAt:desc",
      populate: ["author", "rubric", "cover"],
    }).catch(() => ({ results: [] as any[], pagination: {} as any })),
    listEntries(token, UID.rubric, { pageSize: 100, sort: "title:asc" }).catch(() => ({ results: [] as any[] })),
  ]);

  const allArticles: any[] = allData.results ?? [];

  // ── Étape 2 : Compter par statut (réel, côté serveur) ──
  let pubCount = 0, draftCount = 0, premiumCount = 0, featuredCount = 0, sponsoredCount = 0;
  for (const a of allArticles) {
    const isPublished = a.status === "published" || a.status === "modified" || !!a.publishedAt;
    if (isPublished) {
      pubCount++;
      if (a.isPremium) premiumCount++;
      if (a.isFeatured) featuredCount++;
      if (a.isSponsored) sponsoredCount++;
    } else {
      draftCount++;
    }
  }

  // ── Étape 3 : Filtrer ──
  let filtered = allArticles;

  if (sp.search) {
    const q = sp.search.toLowerCase();
    filtered = filtered.filter((a) => (a.title ?? "").toLowerCase().includes(q));
  }

  if (sp.status === "published") {
    filtered = filtered.filter((a) => a.status === "published" || a.status === "modified" || !!a.publishedAt);
  } else if (sp.status === "draft") {
    filtered = filtered.filter((a) => !(a.status === "published" || a.status === "modified" || !!a.publishedAt));
  } else if (sp.status === "premium") {
    filtered = filtered.filter((a) => !!a.isPremium);
  } else if (sp.status === "featured") {
    filtered = filtered.filter((a) => !!a.isFeatured);
  } else if (sp.status === "sponsored") {
    filtered = filtered.filter((a) => !!a.isSponsored);
  }

  if (sp.rubric) {
    filtered = filtered.filter((a) => a.rubric?.documentId === sp.rubric);
  }

  // ── Étape 4 : Paginer ──
  const totalFiltered = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const paged = filtered.slice(start, start + PAGE_SIZE);

  return (
    <>
      <AdminHeader title="Articles" subtitle={`${totalFiltered} articles`} />
      <div className="flex-1 p-6 bg-gray-50">
        <Suspense fallback={<div className="text-sm text-gray-500">Chargement...</div>}>
          <ArticlesTable
            articles={paged}
            pagination={{ page: safePage, pageSize: PAGE_SIZE, pageCount: totalPages, total: totalFiltered }}
            rubrics={rubricsData?.results ?? []}
            currentPage={safePage}
            filters={{ search: sp.search, status: sp.status, rubric: sp.rubric }}
            counts={{
              total: allArticles.length,
              published: pubCount,
              draft: draftCount,
              premium: premiumCount,
              featured: featuredCount,
              sponsored: sponsoredCount,
            }}
          />
        </Suspense>
      </div>
    </>
  );
}
