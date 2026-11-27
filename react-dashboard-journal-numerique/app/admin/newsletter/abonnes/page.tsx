import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AbonnesClient from "./AbonnesClient";
import { authCatch } from "@/lib/auth-catch";

export default async function AbonnesPage() {
  const session = await getSession();
  const [data, topics] = await Promise.all([
    listEntries(session!.strapiToken, UID.newsletterSubscriber, {
      pageSize: 200,
      sort: "createdAt:desc",
    }).catch(authCatch({ results: [], pagination: {} })),
    listEntries(session!.strapiToken, UID.newsletterTopic, {
      pageSize: 20,
      sort: "sortOrder:asc",
    }).catch(authCatch({ results: [] })),
  ]);

  return (
    <div className="flex-1 p-6 bg-gray-50">
      <AbonnesClient items={data?.results ?? []} topics={topics?.results ?? []} />
    </div>
  );
}
