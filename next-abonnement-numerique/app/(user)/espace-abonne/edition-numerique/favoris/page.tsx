import { Metadata } from "next";
import EditionNumeriqueFavoris from "@/components/pages/user/EditionNumeriqueFavoris";

export const metadata: Metadata = {
  title: "Mes favoris",
  description:
    "Articles sauvegardés depuis Cameroon Tribune — synchronisés avec votre compte abonné.",
};

export default function EditionNumeriqueFavorisPage() {
  return <EditionNumeriqueFavoris />;
}
