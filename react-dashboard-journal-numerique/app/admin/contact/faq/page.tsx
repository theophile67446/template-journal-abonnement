import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import FaqClient from "./FaqClient";
import { authCatch } from "@/lib/auth-catch";

export default async function ContactFaqPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.faq, {
    pageSize: 100,
    sort: "category:asc,sortOrder:asc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="FAQ"
        subtitle={`${data?.pagination?.total ?? 0} question(s)`}
      />
      <div className="flex-1 p-6 bg-gray-50">
        <FaqClient items={data?.results ?? []} />
      </div>
    </>
  );
}
