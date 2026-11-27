import Component from "@/src-pages/Government";
import { getGovernmentCoreMapped, getCurrentMandatesMapped, getPaginatedGovernmentEventsMapped } from "@/lib/strapi";

export const dynamic = "force-dynamic";
export const revalidate = 300;

export default async function GouvernementPage() {
  const [core, currentMandates, eventsPaginated] = await Promise.all([
    getGovernmentCoreMapped(),
    getCurrentMandatesMapped(),
    getPaginatedGovernmentEventsMapped(1, 8),
  ]);
  return (
    <Component
      initialCore={core}
      initialCurrentMandates={currentMandates}
      initialEventsPaginated={eventsPaginated}
    />
  );
}
