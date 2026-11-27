import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import CampagnesClient from "./CampagnesClient";
import { authCatch } from "@/lib/auth-catch";

export default async function CampagnesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.newsletterCampaign, {
    pageSize: 50,
    sort: "createdAt:desc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <div className="flex-1 p-6 bg-gray-50">
      <CampagnesClient items={data?.results ?? []} />
    </div>
  );
}
