import { Metadata } from "next";
import AdminSettings from "@/components/pages/admin/AdminSettings";

export const metadata: Metadata = {
  title: "Paramètres - Administration",
  description: "Configurez les paramètres généraux de la plateforme Cameroon Tribune.",
};

export default function ParametresPage() {
  return <AdminSettings />;
}
