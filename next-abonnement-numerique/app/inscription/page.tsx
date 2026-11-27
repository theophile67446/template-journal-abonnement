import { Metadata } from "next";
import SignupPage from "@/components/pages/SignupPage";

export const metadata: Metadata = {
  title: "Créer un compte",
  description:
    "Créez votre compte abonné Cameroon Tribune en quelques minutes pour accéder aux éditions numériques.",
  openGraph: {
    title: "Créer un compte - Cameroon Tribune",
    description: "Inscription à la plateforme d'abonnement Cameroon Tribune.",
  },
};

export default function InscriptionPage() {
  return <SignupPage />;
}
