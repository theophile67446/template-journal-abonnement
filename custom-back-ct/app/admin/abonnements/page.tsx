import { Metadata } from "next";
import AdminHeader from "@/components/AdminHeader";
import AbonnementsTable from "./AbonnementsTable";

export const metadata: Metadata = { title: "Abonnements CT — Admin" };

export default async function AbonnementsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; status?: string }>;
}) {
  const sp = await searchParams;

  return (
    <>
      <AdminHeader title="Abonnements CT" />
      <div className="flex-1 p-6 bg-gray-50">
        <AbonnementsTable searchParams={sp} />
      </div>
    </>
  );
}
