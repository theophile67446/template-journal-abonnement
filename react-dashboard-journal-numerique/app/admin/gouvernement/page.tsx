import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import GouvernementClient from "./GouvernementClient";
import { authCatch } from "@/lib/auth-catch";

export default async function GouvernementPage() {
  const session = await getSession();
  const token = session!.strapiToken;

  const [personalities, functions, events, mandates] = await Promise.all([
    listEntries(token, UID.governmentPersonality, { pageSize: 100, sort: "name:asc", populate: "avatar" }).catch(authCatch({ results: [], pagination: {} })),
    listEntries(token, UID.governmentFunction, { pageSize: 100, sort: "title:asc" }).catch(authCatch({ results: [], pagination: {} })),
    listEntries(token, UID.governmentEvent, { pageSize: 50, sort: "date:desc" }).catch(authCatch({ results: [] })),
    listEntries(token, UID.governmentMandate, {
      pageSize: 100, sort: "startDate:desc",
      "populate[0]": "personality", "populate[1]": "governmentFunction",
    }).catch(authCatch({ results: [] })),
  ]);

  return (
    <>
      <AdminHeader
        title="Gouvernement"
        subtitle="Annuaire institutionnel - personnalités, fonctions, mandats et événements"
      />
      <div className="flex-1 p-8 bg-gray-50">
        <GouvernementClient
          personalities={personalities?.results ?? []}
          functions={functions?.results ?? []}
          events={events?.results ?? []}
          mandates={mandates?.results ?? []}
        />
      </div>
    </>
  );
}

