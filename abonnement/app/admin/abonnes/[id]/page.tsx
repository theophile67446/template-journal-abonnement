import { Metadata } from "next";
import AdminSubscriberDetails from "@/components/pages/admin/AdminSubscriberDetails";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  return {
    title: `Fiche abonne ${id} - Administration`,
    description: "Consultez les informations, statistiques et historique d'abonnement d'un abonne.",
  };
}

export default async function SubscriberDetailsPage({ params }: Props) {
  const { id } = await params;
  return <AdminSubscriberDetails subscriberId={id} />;
}
