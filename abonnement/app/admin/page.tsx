import { Metadata } from "next";
import AdminDashboard from "@/components/pages/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Tableau de bord - Administration",
  description: "Tableau de bord d'administration de la plateforme d'abonnement Cameroon Tribune.",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
