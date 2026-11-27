import { getSession } from "@/lib/session";
import AdminHeader from "@/components/AdminHeader";
import ParametresClient from "./ParametresClient";

export default async function ParametresPage() {
  const session = await getSession();
  return (
    <>
      <AdminHeader title="Paramètres" subtitle="Configuration de l'administration" />
      <div className="flex-1 p-8 bg-gray-50">
        <ParametresClient session={{ firstname: session!.firstname, email: session!.email, roles: session!.roles }} />
      </div>
    </>
  );
}
