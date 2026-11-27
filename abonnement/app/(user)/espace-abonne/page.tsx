import { Metadata } from "next";
import UserDashboard from "@/components/pages/user/UserDashboard";

export const metadata: Metadata = {
  title: "Mon espace abonné",
  description: "Accédez à votre tableau de bord abonné Cameroon Tribune : éditions, abonnement, notifications.",
};

export default function EspaceAbonnePage() {
  return <UserDashboard />;
}
