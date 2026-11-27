import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import CampagneForm from "../CampagneForm";
import { authCatch } from "@/lib/auth-catch";

export default async function NouvelleCampagnePage() {
  const session = await getSession();
  const [topics, templates] = await Promise.all([
    listEntries(session!.strapiToken, UID.newsletterTopic, {
      pageSize: 20, sort: "sortOrder:asc",
      "filters[isActive][$eq]": true,
    }).catch(authCatch({ results: [] })),
    listEntries(session!.strapiToken, UID.newsletterTemplate, {
      pageSize: 20, sort: "name:asc",
    }).catch(authCatch({ results: [] })),
  ]);

  return (
    <>
      <AdminHeader title="Nouvelle campagne" subtitle="Newsletter" />
      <div className="flex-1 p-6 bg-gray-50">
        <CampagneForm topics={topics?.results ?? []} templates={templates?.results ?? []} />
      </div>
    </>
  );
}
