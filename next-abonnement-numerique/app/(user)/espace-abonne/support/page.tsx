import { Metadata } from "next";
import UserSupport from "@/components/pages/user/UserSupport";

export const metadata: Metadata = {
  title: "Support",
  description: "Contactez le support technique Cameroon Tribune pour toute question sur votre abonnement.",
};

export default function SupportPage() {
  return <UserSupport />;
}
