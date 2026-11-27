"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowUpRight, PlusCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useActiveReservations } from "@/lib/hooks";
import { trackAdClick, trackAdImpression } from "@/lib/adTracking";

interface AdPlaceholderProps {
  format: string; // e.g. "728×90", "300×250"
  className?: string;
  variant?: "horizontal" | "box" | "vertical";
  /** placementKey STRICT (convention impeccable). Ex: "header-leaderboard", "home-leaderboard", "home-mrec", "article-incontent", "rubrique-mrec", "article-sidebar" */
  placement?: string;
}

interface AdCampaign {
  documentId?: string;
  code: string;
  placementKey: string;
  format: string;
  isActive: boolean;
  advertiser: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  imageUrl: string;
  backgroundColor: string;
  textColor: string;
  startsAt: string | null;
  endsAt: string | null;
  isSimpleImage?: boolean;
}

function normalizeFormat(value: string) {
  return value.replace(/[×x]/g, "x").replace(/\s+/g, "").toLowerCase();
}

function inferPlacement(format: string, variant: AdPlaceholderProps["variant"]): string {
  const normalized = normalizeFormat(format);
  // Leaderboard header masthead (default for top banners)
  if (normalized.includes("970x90") || normalized.includes("728x90") || normalized.includes("320x50") || normalized.includes("320x100")) {
    return "header-leaderboard";
  }
  // content specific new convention
  if (normalized.includes("content-leaderboard") || normalized.includes("home-leaderboard")) {
    return "home-leaderboard";
  }
  if (normalized.includes("header-leaderboard")) return "header-leaderboard";
  // MREC / rectangles 970x250 -> home by default; caller should pass explicit for sidebars
  if (normalized.includes("970x250")) {
    return "home-mrec";
  }
  if (normalized.includes("300x250") || normalized.includes("640x250") || normalized.includes("728x250")) {
    // Prefer explicit via placement prop; default to home or article depending caller
    return "home-mrec";
  }
  // In-article
  if (normalized.includes("640x")) return "article-incontent";
  if (normalized.includes("300x600")) return "sidebar-skyscraper";
  if (variant === "vertical") return "sidebar-skyscraper";
  if (variant === "box") return "rubrique-mrec"; // safe default for box side
  // Only default for unclear cases; ALWAYS prefer explicit placement= prop with strict key
  return "header-leaderboard";
}

function isCampaignInRange(campaign: AdCampaign) {
  const now = Date.now();
  const startsAt = campaign.startsAt ? new Date(campaign.startsAt).getTime() : null;
  const endsAt = campaign.endsAt ? new Date(campaign.endsAt).getTime() : null;

  if (startsAt && startsAt > now) return false;
  if (endsAt && endsAt < now) return false;
  return true;
}

function pickCampaign(campaigns: AdCampaign[], placementKey: string, format: string) {
  // CONVENTION STRICTE: match EXACT sur placementKey uniquement.
  // Plus de fuzzy, plus de byFormat, plus de fallback mrec/in-article qui faisaient fuiter les pubs.
  // Une réservation pour "header-leaderboard" n'apparaîtra QUE dans les slots qui demandent "header-leaderboard".
  const active = campaigns.filter((campaign) => campaign.isActive && isCampaignInRange(campaign));
  const exact = active.find((campaign) => campaign.placementKey === placementKey);
  if (exact) return exact;

  // Compat: les packages "mrec" / "home-mrec" (courants) peuvent remplir les slots sidebar MREC des rubriques
  // et article side (sinon les pubs "Pavé MREC" ratent l'emplacement dans /culture /politique etc. et montrent le cadre vide).
  // Priorité à l'exact "rubrique-mrec" si une réservation dédiée existe.
  if (placementKey === "rubrique-mrec" || placementKey === "article-sidebar") {
    const alt = active.find((campaign) => campaign.placementKey === "home-mrec" || campaign.placementKey === "mrec");
    if (alt) return alt;
  }

  // Aucun fallback cross-slot pour les autres. Si pas de match exact → placeholder vide (Espace Publicitaire)
  return undefined;
}

export default function AdPlaceholder({
  format,
  className = "",
  variant = "horizontal",
  placement,
}: AdPlaceholderProps) {
  const dimensions = format.split("×");
  const width = dimensions[0];
  const height = dimensions[1];
  const placementKey = placement || inferPlacement(format, variant) || "header-leaderboard";
  const { data: reservations } = useActiveReservations();
  // Only use reservations programmed via react-dashboard-journal-numerique.
  // Legacy ad-packages (which may contain old/unmanaged creative content like "Port Autonome de Kribi")
  // are no longer used as ad sources to prevent ghost ads from showing.
  // If no active reservation matches the slot, the placeholder "Espace Publicitaire" is shown.
  const campaign = pickCampaign(reservations || [], placementKey, format);
  const trackedRef = useRef(false);

  useEffect(() => {
    if (!campaign?.documentId || trackedRef.current) return;
    trackedRef.current = true;
    trackAdImpression(campaign.documentId, placementKey);
  }, [campaign?.documentId, placementKey]);

  const sizeStyle: React.CSSProperties = {
    width: variant === "horizontal" ? "100%" : `${width}px`,
    aspectRatio: width && height ? `${width} / ${height}` : undefined,
    maxWidth: "100%",
    overflow: "hidden",
  };

  if (campaign) {
    const hasImage = !!campaign.imageUrl;
    const showOverlay = !campaign.isSimpleImage && !!campaign.headline;
    return (
      <Link
        href={campaign.ctaUrl || "/publicite"}
        onClick={() => {
          if (campaign.documentId) {
            trackAdClick(campaign.documentId, placementKey, campaign.ctaUrl);
          }
        }}
        className={`group relative rounded-xl flex items-center justify-center transition-all hover:shadow-xl ${className}`}
        style={{
          ...sizeStyle,
          backgroundColor: hasImage ? "transparent" : campaign.backgroundColor,
          color: campaign.textColor,
        }}
        aria-label={`Publicité ${campaign.advertiser || campaign.headline}`}
      >
        {hasImage ? (
          <img
            src={campaign.imageUrl}
            alt={campaign.headline || "Publicité"}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : null}

        {/* Overlay sombre uniquement pour rendre le texte lisible sur l'image — uniquement en mode overlay texte */}
        {hasImage && showOverlay && (
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/25 to-transparent" />
        )}

        {/* Texte overlay : "Publicité" + headline etc. Seulement si pas image simple et headline fournie.
            Si image présente sans overlay, l'image s'affiche clean (full creative, pas de cadre/label superposé). */}
        {showOverlay && (
          <div className={`relative z-10 w-full p-4 ${
            variant === "box" ? "text-center" : "flex items-center justify-between gap-4"
          }`}>
            <div className={variant === "box" ? "" : "min-w-0"}>
              <p className="text-[9px] font-black uppercase tracking-[0.24em] opacity-80 mb-1">
                Publicité {campaign.advertiser ? `· ${campaign.advertiser}` : ""}
              </p>
              <h3 className={`font-black leading-tight ${variant === "box" ? "text-base line-clamp-2" : "text-sm md:text-xl line-clamp-1"}`}>
                {campaign.headline}
              </h3>
              <p className={`mt-1 text-xs opacity-85 ${variant === "box" ? "line-clamp-2" : "hidden md:block line-clamp-1"}`}>
                {campaign.body}
              </p>
            </div>
            {campaign.ctaLabel && (
              <span className={`inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-black text-[#0A8A43] shadow-sm ${variant === "box" ? "mt-3" : "shrink-0"}`}>
                {campaign.ctaLabel} <ArrowUpRight className="w-3 h-3" />
              </span>
            )}
          </div>
        )}
      </Link>
    );
  }

  return (
    <div 
      className={`group relative overflow-hidden bg-[#F8F9FA] border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center transition-all hover:bg-white hover:border-[#0A8A43]/30 hover:shadow-xl ${className}`}
      style={sizeStyle}
    >
      {/* Background Decorative Pattern */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:16px_16px]" />
      
      <div className="relative z-10 flex flex-col items-center gap-2 text-center p-4">
        <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Espace Publicitaire</span>
        <div className="text-sm font-bold text-gray-300 transform group-hover:scale-110 transition-transform">
          {format}
        </div>
        
        <Link href="/publicite">
           <motion.button 
             whileHover={{ scale: 1.05 }}
             whileTap={{ scale: 0.95 }}
             className="mt-2 flex items-center gap-2 px-4 py-1.5 bg-white border border-gray-200 rounded-full text-[9px] font-black text-[#0A8A43] opacity-0 group-hover:opacity-100 transition-all shadow-sm hover:border-[#0A8A43] hover:shadow-md"
           >
              <PlusCircle className="w-3.5 h-3.5" />
              VOTRE ANNONCE ICI
           </motion.button>
        </Link>
      </div>

      {/* Glossy Overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
    </div>
  );
}
