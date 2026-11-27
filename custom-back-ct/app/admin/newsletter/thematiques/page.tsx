import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import ThematiquesClient from "./ThematiquesClient";
import { authCatch } from "@/lib/auth-catch";

export default async function ThematiquesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.newsletterTopic, {
    pageSize: 50,
    sort: "sortOrder:asc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <div className="flex-1 p-6 bg-gray-50">
      <ThematiquesClient items={data?.results ?? []} />
    </div>
  );
}
