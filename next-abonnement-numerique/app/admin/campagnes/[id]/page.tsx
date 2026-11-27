import { Metadata } from "next";
import AdminCampaignDetail from "@/components/pages/admin/AdminCampaignDetail";

export const metadata: Metadata = {
  title: "Détail campagne — Administration",
  description: "Statistiques détaillées et liste des destinataires.",
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function CampagneDetailPage({ params }: Props) {
  const { id } = await params;
  return <AdminCampaignDetail campaignId={id} />;
}
