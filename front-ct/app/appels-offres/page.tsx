import Component from "@/src-pages/Tenders";
import { getTenders } from "@/lib/strapi";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export default async function AppelsOffresPage() {
  await getTenders({ limit: 50 }).catch(() => ({}));
  return <Component />;
}
