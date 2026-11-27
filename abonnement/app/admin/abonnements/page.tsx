import { Metadata } from "next";
import AdminSubscriptions from "@/components/pages/admin/AdminSubscriptions";

export const metadata: Metadata = {
  title: "Gestion des abonnements - Administration",
  description: "Suivez et gérez tous les abonnements de la plateforme Cameroon Tribune.",
};

export default function AbonnementsPage() {
  return <AdminSubscriptions />;
}
