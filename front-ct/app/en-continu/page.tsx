export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
  title: "En continu — Actualité en temps réel | Cameroon Tribune",
  description:
    "Suivez l'actualité camerounaise et internationale en temps réel avec le fil En continu de Cameroon Tribune. Mis à jour toutes les 60 secondes.",
};

import EnContinu from "@/src-pages/EnContinu";

export default function Page() {
  return <EnContinu />;
}
