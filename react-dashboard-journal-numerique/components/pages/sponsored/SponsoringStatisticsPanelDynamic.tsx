"use client";

import dynamic from "next/dynamic";

const SponsoringStatisticsPanel = dynamic(
  () => import("./SponsoringStatisticsPanel"),
  {
    ssr: false,
    loading: () => (
      <div className="p-6 text-[13px] text-gray-500">
        Chargement des statistiques…
      </div>
    ),
  }
);

export default function SponsoringStatisticsPanelDynamic() {
  return <SponsoringStatisticsPanel />;
}
