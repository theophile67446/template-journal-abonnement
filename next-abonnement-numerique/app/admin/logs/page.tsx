import { Metadata } from "next";
import AdminLogs from "@/components/pages/admin/AdminLogs";

export const metadata: Metadata = {
  title: "Journal d'activité - Administration",
  description: "Consultez l'historique des actions administratives sur la plateforme.",
};

export default function LogsPage() {
  return <AdminLogs />;
}
