"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { LayoutTemplate } from "lucide-react";

interface AdSpace {
  documentId: string;
  name: string;
  placement?: string;
  placementKey?: string;
}

const PLACEMENT_LABEL: Record<string, string> = {
  "header-leaderboard": "Leaderboard Header",
  "home-leaderboard":   "Leaderboard Accueil",
  "home-mrec":          "MREC Accueil",
  "rubrique-mrec":      "MREC Rubrique",
  "article-incontent":  "In-Article",
  "article-sidebar":    "Sidebar Article",
  "sidebar-skyscraper": "Skyscraper",
  "newsletter":         "Newsletter",
};

export default function ReservationPackageFilter({ packages }: { packages: AdSpace[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [, start] = useTransition();

  const selected = searchParams.get("package") ?? "";

  function handleChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set("package", value);
    else params.delete("package");
    params.delete("page");
    start(() => router.push(`/admin/publicites/reservations?${params.toString()}`));
  }

  function getLabel(p: AdSpace) {
    const key = p.placementKey || p.placement || "";
    return PLACEMENT_LABEL[key] || p.name || key;
  }

  return (
    <div className="flex items-center gap-2">
      <LayoutTemplate size={15} className="text-gray-400 shrink-0" />
      <select
        value={selected}
        onChange={(e) => handleChange(e.target.value)}
        className="text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white text-[#1d2327] focus:outline-none focus:border-gray-400 transition-colors"
      >
        <option value="">Tous les emplacements</option>
        {packages.map((p) => (
          <option key={p.documentId} value={p.documentId}>{getLabel(p)}</option>
        ))}
      </select>
    </div>
  );
}
