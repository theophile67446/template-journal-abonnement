import { Metadata } from "next";
import UserSearch from "@/components/pages/user/UserSearch";

export const metadata: Metadata = {
  title: "Recherche avancée - Cameroon Tribune",
  description: "Recherchez dans l'ensemble des éditions du journal par mot-clé, rubrique, date ou numéro d'édition.",
};

export default function RecherchePage() {
  return <UserSearch />;
}
