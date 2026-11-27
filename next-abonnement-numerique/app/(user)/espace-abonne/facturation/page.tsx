import { Metadata } from "next";
import UserBilling from "@/components/pages/user/UserBilling";

export const metadata: Metadata = {
  title: "Facturation",
  description: "Consultez vos factures et l'historique de paiement de votre abonnement Cameroon Tribune.",
};

export default function FacturationPage() {
  return <UserBilling />;
}
