"use client";

import Link from "next/link";
import React from "react";
import { BookOpen, Crown } from "lucide-react";
import { useEditions, ABONNEMENT_BASE_URL } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";

const ABONNEMENT_BASE = ABONNEMENT_BASE_URL;

export default function DailyEditionWidget({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  const { data: editionsData, loading } = useEditions();
  const editions = editionsData || [];
  const latest = editions[0];

  const cover = latest?.coverUrl || "/images/ct.jpeg";
  const displayDate = latest?.date || t("edition.title");
  const numLabel = latest?.num || "";
  const editionId = latest?.id || "";

  const detailHref = editionId
    ? `${ABONNEMENT_BASE}/espace-abonne/lecture/${encodeURIComponent(editionId)}`
    : `${ABONNEMENT_BASE}/espace-abonne/kiosque`;
  const kiosqueHref = `${ABONNEMENT_BASE}/espace-abonne/kiosque`;

  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden ${className}`}>

      {/* En-tête */}
      <div className="bg-[#1D2939] px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-[#E8C21A] rounded-full animate-pulse" />
          <span className="text-[10px] font-black text-white uppercase tracking-widest">{t("edition.title")}</span>
        </div>
        {numLabel && (
          <span className="text-[10px] font-bold text-[#E8C21A]">{numLabel}</span>
        )}
      </div>

      {/* Corps — layout horizontal sur mobile, vertical sur desktop */}
      <div className="flex flex-row sm:flex-col gap-4 p-4">

        {/* Couverture */}
        <Link href={detailHref} className="group shrink-0 sm:w-full">
          <div className="relative w-[90px] sm:w-full sm:max-w-[180px] sm:mx-auto aspect-[3/4] rounded-xl overflow-hidden border border-gray-100 shadow-md">
            {loading ? (
              <div className="w-full h-full bg-gray-100 animate-pulse" />
            ) : (
              <img
                src={cover}
                alt={`Édition ${displayDate}`}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-3">
              <span className="text-white text-[9px] font-black uppercase tracking-wider">{t("edition.viewCover")}</span>
            </div>
          </div>
        </Link>

        {/* Infos + boutons */}
        <div className="flex-1 flex flex-col justify-between min-w-0">
          <div>
            <p className="text-sm font-black text-[#1D2939] leading-tight mb-1">{displayDate}</p>
            <div className="flex items-baseline gap-1 mb-3">
              <span className="text-lg font-black text-[#0A8A43]">{latest?.price ?? 400}</span>
              <span className="text-[10px] font-bold text-gray-400 uppercase">{t("edition.perNumber")}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href={detailHref}
              className="flex items-center justify-center gap-2 py-2.5 px-3 bg-[#0A8A43] hover:bg-[#066833] text-white text-[11px] font-black rounded-xl transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              {t("edition.readEdition")}
            </Link>
            <Link
              href={kiosqueHref}
              className="flex items-center justify-center gap-2 py-2.5 px-3 bg-gray-50 hover:bg-gray-100 text-[#1D2939] text-[11px] font-bold rounded-xl border border-gray-200 transition-colors"
            >
              <Crown className="w-3.5 h-3.5 text-[#E8C21A] shrink-0" />
              {t("edition.kiosque")}
            </Link>
          </div>
        </div>
      </div>

      {/* Pied */}
      <div className="px-4 pb-3">
        <p className="text-[9px] text-center text-gray-300 uppercase tracking-widest">
          {t("edition.secureReading")}
        </p>
      </div>
    </div>
  );
}
