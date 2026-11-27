import Component from "@/src-pages/Jobs";
import { getJobs } from "@/lib/strapi";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export default async function EmploisPage() {
  await getJobs({ limit: 50 }).catch(() => ({}));
  return <Component />;
}
