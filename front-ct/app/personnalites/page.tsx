import Component from "@/src-pages/Personalities";
import { getPersonalitiesCT } from "@/lib/strapi";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export default async function PersonnalitesPage() {
  const personalities = await getPersonalitiesCT();
  return <Component initialPersonalities={personalities} />;
}
