import { Metadata } from "next";
import AdminCampaigns from "@/components/pages/admin/AdminCampaigns";

export const metadata: Metadata = {
  title: "Campagnes e-mail - Administration",
  description: "Créez et gérez les campagnes de communication Cameroon Tribune.",
};

export default function CampagnesPage() {
  return <AdminCampaigns />;
}
