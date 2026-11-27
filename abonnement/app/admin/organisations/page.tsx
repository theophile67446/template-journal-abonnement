import { Metadata } from "next";
import AdminOrganizations from "@/components/pages/admin/AdminOrganizations";

export const metadata: Metadata = {
  title: "Organisations - Administration",
  description: "Référentiel des organisations B2B liées aux abonnés.",
};

export default function AdminOrganisationsPage() {
  return <AdminOrganizations />;
}
