import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import MessagesClient from "./MessagesClient";
import { authCatch } from "@/lib/auth-catch";

export default async function ContactMessagesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.contactMessage, {
    pageSize: 50,
    sort: "createdAt:desc",
  }).catch(authCatch({ results: [], pagination: {} }));

  const total    = data?.pagination?.total ?? 0;
  const newCount = (data?.results ?? []).filter((m: any) => m.status === "new").length;

  return (
    <>
      <AdminHeader
        title="Messages reçus"
        subtitle={
          `${total} message${total > 1 ? "s" : ""}` +
          (newCount > 0 ? ` — ${newCount} nouveau${newCount > 1 ? "x" : ""}` : "")
        }
      />
      <div className="flex-1 p-6 bg-gray-50">
        <MessagesClient items={data?.results ?? []} />
      </div>
    </>
  );
}
