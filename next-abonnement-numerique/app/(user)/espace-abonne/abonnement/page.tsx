import { Metadata } from "next";
import UserSubscription from "@/components/pages/user/UserSubscription";

export const metadata: Metadata = {
  title: "Mon abonnement",
  description: "Gérez votre abonnement Cameroon Tribune : renouvellement, changement de formule, historique.",
};

export default function AbonnementPage() {
  return <UserSubscription />;
}
