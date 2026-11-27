import { redirect } from "next/navigation";

/** Campagnes fusionnées dans le tableau de bord */
export default function CampagnesPage() {
  redirect("/admin/articles-sponsorises/tableau-de-bord");
}
