import { Metadata } from "next";
import EditionNumeriqueHistorique from "@/components/pages/user/EditionNumeriqueHistorique";

export const metadata: Metadata = {
  title: "Mon historique",
  description:
    "Historique de lecture Cameroon Tribune — synchronisé avec votre compte abonné.",
};

export default function EditionNumeriqueHistoriquePage() {
  return <EditionNumeriqueHistorique />;
}
