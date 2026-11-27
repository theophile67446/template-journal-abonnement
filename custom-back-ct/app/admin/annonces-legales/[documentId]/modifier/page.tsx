import { getSession } from "@/lib/session";
import { getEntry, listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import AnnonceLegaleForm from "../../AnnonceLegaleForm";
import { notFound } from "next/navigation";
import { authCatch } from "@/lib/auth-catch";

export default async function Page({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  const session = await getSession();

  const [data, typesData] = await Promise.all([
    getEntry(session!.strapiToken, UID.legalNotice, documentId).catch(authCatch(null)),
    listEntries(session!.strapiToken, UID.legalNoticeType, {
      pageSize: 100, sort: "order:asc",
    }).catch(authCatch({ results: [] })),
  ]);

  if (!data) notFound();

  const item = data?.data ?? data;
  const noticeTypes = (typesData?.results ?? []).map((t: any) => ({
    code: t.code ?? "",
    label: t.label ?? t.code ?? "",
  }));

  return (
    <>
      <AdminHeader title="Modifier l'annonce légale" subtitle={item.title} />
      <div className="flex-1 p-8 bg-gray-50">
        <AnnonceLegaleForm item={item} noticeTypes={noticeTypes} />
      </div>
    </>
  );
}
