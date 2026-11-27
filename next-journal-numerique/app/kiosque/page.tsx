import { getKiosqueEditionsMapped } from "@/lib/strapi";
import Component from "@/src-pages/Kiosque";

export const dynamic = "force-dynamic";

export default async function Page() {
  const editions = await getKiosqueEditionsMapped({ limit: 50 });
  return <Component editions={editions} />;
}
