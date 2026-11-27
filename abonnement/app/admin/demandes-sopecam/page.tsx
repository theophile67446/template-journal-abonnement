import { Metadata } from "next";
import AdminSubscriptionLeads from "@/components/pages/admin/AdminSubscriptionLeads";

export const metadata: Metadata = {
  title: "Demandes SOPECAM - Administration",
  description: "Gestion des demandes de souscription reçues depuis la landing SOPECAM /promote.",
};

export default function DemandesSopecamPage() {
  return <AdminSubscriptionLeads />;
}
