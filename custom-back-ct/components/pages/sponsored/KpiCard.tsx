"use client";

import type { LucideIcon } from "lucide-react";
import { card } from "./SponsoringUi";

interface Props {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  loading?: boolean;
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

export default function KpiCard({ label, value, sub, icon: Icon, loading = false }: Props) {
  return (
    <div className={`${card} p-4 flex flex-col gap-2`}>
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-gray-500">{label}</span>
        <Icon size={16} className="text-gray-400" />
      </div>
      {loading ? (
        <>
          <Skeleton className="h-7 w-20" />
          {sub && <Skeleton className="h-3 w-28" />}
        </>
      ) : (
        <>
          <p className="text-xl font-semibold text-[#1d2327] tabular-nums leading-none">{value}</p>
          {sub && <p className="text-[12px] text-gray-500">{sub}</p>}
        </>
      )}
    </div>
  );
}
