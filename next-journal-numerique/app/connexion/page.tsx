import { Metadata } from "next";
import CtLoginPage from "@/components/pages/CtLoginPage";

export const metadata: Metadata = {
  title: "Connexion — Cameroon Tribune",
  description: "Connectez-vous à votre espace abonné Cameroon Tribune.",
};

export default function ConnexionPage() {
  return <CtLoginPage />;
}
