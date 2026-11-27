import { Metadata } from "next";
import EditionNumeriquePlaceholder from "@/components/pages/user/EditionNumeriquePlaceholder";

export const metadata: Metadata = {
  title: "Préférences de lecture",
  description:
    "Préférences éditoriales et alertes de lecture Cameroon Tribune.",
};

export default function EditionNumeriquePreferencesPage() {
  return (
    <EditionNumeriquePlaceholder
      title="Préférences de lecture"
      description="Personnalisez vos rubriques favorites, newsletters et alertes depuis un seul endroit. Cette section sera connectée au site CT dans une prochaine mise à jour."
      iconName="sliders"
    />
  );
}
