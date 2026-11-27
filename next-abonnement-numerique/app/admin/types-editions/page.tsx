import { Metadata } from "next";
import AdminEditionTypes from "@/components/pages/admin/AdminEditionTypes";

export const metadata: Metadata = {
  title: "Types d'éditions - Administration",
  description: "Gérez les types de publications (Cameroon Tribune, Nyanga, etc.).",
};

export default function TypesEditionsPage() {
  return <AdminEditionTypes />;
}
