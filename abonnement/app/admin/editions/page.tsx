import { Metadata } from "next";
import AdminEditions from "@/components/pages/admin/AdminEditions";

export const metadata: Metadata = {
  title: "Gestion des éditions - Administration",
  description: "Gérez les éditions numériques du Cameroon Tribune et du Nyanga.",
};

export default function EditionsPage() {
  return <AdminEditions />;
}
