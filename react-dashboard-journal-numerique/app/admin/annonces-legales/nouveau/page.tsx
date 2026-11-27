import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import AnnonceLegaleForm from "../AnnonceLegaleForm";
import { authCatch } from "@/lib/auth-catch";

export default async function Page() {
  const session = await getSession();
  const typesData = await listEntries(session!.strapiToken, UID.legalNoticeType, {
    pageSize: 100, sort: "order:asc",
  }).catch(authCatch({ results: [] }));

  const noticeTypes = (typesData?.results ?? []).map((t: any) => ({
    code: t.code ?? "",
    label: t.label ?? t.code ?? "",
  }));

  return (
    <>
      <AdminHeader title="Nouvelle annonce légale" />
      <div className="flex-1 p-8 bg-gray-50">
        <AnnonceLegaleForm noticeTypes={noticeTypes} />
      </div>
    </>
  );
}

