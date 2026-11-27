import { Metadata } from "next";
import AdminSubscriberDevices from "@/components/pages/admin/AdminSubscriberDevices";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Appareils abonné ${id} - Administration`,
    description: "Gérez les appareils enregistrés de cet abonné : suppression, blocage, réinitialisation.",
  };
}

export default async function SubscriberDevicesPage({ params }: Props) {
  const { id } = await params;
  return <AdminSubscriberDevices subscriberId={id} />;
}
