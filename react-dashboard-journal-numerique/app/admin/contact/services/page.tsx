import { getSession } from "@/lib/session";
import { listEntries, UID } from "@/lib/strapi";
import AdminHeader from "@/components/AdminHeader";
import ServicesClient from "./ServicesClient";
import { authCatch } from "@/lib/auth-catch";

export default async function ContactServicesPage() {
  const session = await getSession();
  const data = await listEntries(session!.strapiToken, UID.contactService, {
    pageSize: 50,
    sort: "sortOrder:asc",
  }).catch(authCatch({ results: [], pagination: {} }));

  return (
    <>
      <AdminHeader
        title="Services de contact"
        subtitle={`${data?.pagination?.total ?? 0} service(s)`}
      />
      <div className="flex-1 p-6 bg-gray-50">
        <ServicesClient items={data?.results ?? []} />
      </div>
    </>
  );
}
