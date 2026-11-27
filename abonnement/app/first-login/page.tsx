import { Metadata } from "next";
import FirstLoginPage from "@/components/pages/FirstLoginPage";

export const metadata: Metadata = {
    title: "Première connexion - Cameroon Tribune",
    description: "Configurez votre mot de passe personnel pour accéder à votre espace abonné Cameroon Tribune.",
};

export default function FirstLogin() {
    return <FirstLoginPage />;
}
