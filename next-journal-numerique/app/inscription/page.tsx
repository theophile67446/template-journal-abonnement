import { Metadata } from "next";
import CtSignupPage from "@/components/pages/CtSignupPage";

export const metadata: Metadata = {
  title: "Créer un compte — Cameroon Tribune",
  description: "Créez votre compte et abonnez-vous à Cameroon Tribune pour accéder à tous les contenus numériques.",
};

export default function InscriptionPage() {
  return <CtSignupPage />;
}
