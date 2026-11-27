import { Metadata } from "next";
import LoginPage from "@/components/pages/LoginPage";

export const metadata: Metadata = {
  title: "Accueil - Plateforme d'Abonnement Numérique",
  description:
    "Accédez à toutes les éditions numériques du Cameroon Tribune et du magazine Nyanga. Abonnez-vous à l'information de référence au Cameroun.",
  openGraph: {
    title: "Cameroon Tribune - Plateforme d'Abonnement Numérique",
    description:
      "Accédez à toutes les éditions numériques du Cameroon Tribune et du magazine Nyanga.",
  },
};

export default function Page() {
  return <LoginPage />;
}
