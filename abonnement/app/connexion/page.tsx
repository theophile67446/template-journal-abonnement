import { Metadata } from "next";
import { Suspense } from "react";
import LoginPage from "@/components/pages/LoginPage";

export const metadata: Metadata = {
  title: "Connexion",
  description:
    "Connectez-vous à votre espace abonné Cameroon Tribune pour accéder à toutes les éditions numériques du quotidien national et du magazine Nyanga.",
  openGraph: {
    title: "Connexion - Cameroon Tribune",
    description:
      "Accédez à votre espace abonné Cameroon Tribune.",
  },
};

export default function ConnexionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-ct-green-600" />
        </div>
      }
    >
      <LoginPage />
    </Suspense>
  );
}
