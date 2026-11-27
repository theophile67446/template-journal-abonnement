import { Metadata } from "next";
import UserKiosk from "@/components/pages/user/UserKiosk";

export const metadata: Metadata = {
  title: "Kiosque numérique",
  description: "Parcourez et lisez toutes les éditions numériques du Cameroon Tribune et du magazine Nyanga.",
  openGraph: {
    title: "Kiosque numérique - Cameroon Tribune",
    description: "Parcourez et lisez toutes les éditions numériques du Cameroon Tribune.",
  },
};

export default function KiosquePage() {
  return <UserKiosk />;
}
