import { Metadata } from "next";
import AdminSubscribers from "@/components/pages/admin/AdminSubscribers";

export const metadata: Metadata = {
  title: "Gestion des abonnés - Administration",
  description: "Gérez les abonnés de la plateforme Cameroon Tribune : création, modification, import et suivi.",
};

export default function AbonnesPage() {
  return <AdminSubscribers />;
}
