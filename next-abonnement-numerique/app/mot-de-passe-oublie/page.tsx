import { Metadata } from "next";
import { Suspense } from "react";
import ForgotPasswordPage from "@/components/pages/ForgotPasswordPage";

export const metadata: Metadata = {
  title: "Mot de passe oublié",
  description:
    "Réinitialisez l'accès à votre espace abonné Cameroon Tribune. Saisissez votre adresse e-mail pour recevoir un lien de récupération.",
};

export default function Page() {
  return (
    <Suspense>
      <ForgotPasswordPage />
    </Suspense>
  );
}
