import { Metadata } from "next";
import UserDevices from "@/components/pages/user/UserDevices";

export const metadata: Metadata = {
  title: "Mes appareils",
  description: "Gérez les appareils autorisés à accéder à votre abonnement Cameroon Tribune.",
};

export default function AppareilsPage() {
  return <UserDevices />;
}
