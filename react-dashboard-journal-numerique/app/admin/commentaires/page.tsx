import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import CommentairesClient from "./CommentairesClient";
import { authCatch } from "@/lib/auth-catch";

export default async function CommentairesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.comment, {
    pageSize: 50,
    sort: "createdAt:desc",
    "populate[0]": "article",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Commentaires"
        subtitle="Modération des commentaires lecteurs"
      />
      <div className="flex-1 p-8 bg-gray-50">
        <CommentairesClient
          items={data?.results ?? []}
          pagination={data?.pagination ?? {}}
        />
      </div>
    </>
  );
}

