"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { WifiOff, Newspaper, Briefcase, FileText, Play, Users, Inbox } from "lucide-react";
import { useI18n } from "@/i18n/client";

interface EmptyStateProps {
  /** Icon to display. Pass a Lucide icon component or custom node. */
  icon?: ReactNode;
  /** Main heading */
  title?: string;
  /** Descriptive sub-message */
  message?: string;
  /** Optional call-to-action */
  action?: { label: string; href?: string; onClick?: () => void };
  /** Dark background variant (e.g. Multimedia page) */
  dark?: boolean;
  /** Extra classes on the root container */
  className?: string;
}

/**
 * Friendly empty state placeholder shown when a section has no data.
 * Adapts to both light and dark backgrounds.
 */
export default function EmptyState({
  icon,
  title,
  message,
  action,
  dark = false,
  className = "",
}: EmptyStateProps) {
  const { t } = useI18n();
  const defaultTitle = t("common.error");
  const defaultMessage = "Les données sont momentanément indisponibles. Veuillez réessayer dans quelques instants.";
  const displayTitle = title ?? defaultTitle;
  const displayMessage = message ?? defaultMessage;

  const containerCls = dark
    ? "bg-white/5 border border-white/10 text-white"
    : "bg-gray-50 border border-dashed border-gray-200 text-[#1D2939]";

  const subCls = dark ? "text-gray-400" : "text-[#667085]";
  const iconWrapCls = dark ? "bg-white/10" : "bg-gray-100";
  const iconCls = dark ? "text-gray-500" : "text-gray-400";

  const ActionButton = () => {
    if (!action) return null;
    const cls =
      "mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A8A43] hover:bg-[#066833] text-white text-sm font-bold rounded-lg transition-colors";
    if (action.href) {
      return <Link href={action.href} className={cls}>{action.label}</Link>;
    }
    return (
      <button onClick={action.onClick} className={cls}>
        {action.label}
      </button>
    );
  };

  return (
    <div
      className={`rounded-2xl flex flex-col items-center justify-center text-center py-16 px-8 ${containerCls} ${className}`}
    >
      <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-5 ${iconWrapCls}`}>
        {icon ?? <WifiOff className={`w-7 h-7 ${iconCls}`} />}
      </div>
      <h3 className={`text-lg font-black mb-2 ${dark ? "text-white" : "text-[#1D2939]"}`}>{displayTitle}</h3>
      <p className={`text-sm max-w-xs leading-relaxed ${subCls}`}>{displayMessage}</p>
      <ActionButton />
    </div>
  );
}

// ─── Preset variants ────────────────────────────────────────────────────────

export function EmptyArticles({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  const { t } = useI18n();
  return (
    <EmptyState
      dark={dark}
      className={className}
      icon={<Newspaper className={`w-7 h-7 ${dark ? "text-gray-500" : "text-gray-400"}`} />}
      title={t("common.error")}
      message="Le serveur de contenu est peut-être hors ligne. Les articles apparaîtront ici dès la connexion rétablie."
    />
  );
}

export function EmptyJobs({ className = "" }: { className?: string }) {
  return (
    <EmptyState
      className={className}
      icon={<Briefcase className="w-7 h-7 text-gray-400" />}
      title="Aucune offre trouvée"
      message="Aucune offre d'emploi ne correspond à vos critères. Modifiez vos filtres ou revenez plus tard."
    />
  );
}

export function EmptyTenders({ className = "" }: { className?: string }) {
  return (
    <EmptyState
      className={className}
      icon={<FileText className="w-7 h-7 text-gray-400" />}
      title="Aucun appel d'offres"
      message="Aucun appel d'offres ne correspond à votre recherche. Réinitialisez les filtres pour tout voir."
    />
  );
}

export function EmptyMultimedia({ dark = true, className = "" }: { dark?: boolean; className?: string }) {
  return (
    <EmptyState
      dark={dark}
      className={className}
      icon={<Play className={`w-7 h-7 ${dark ? "text-gray-500" : "text-gray-400"}`} />}
      title="Aucun contenu multimédia"
      message="Les vidéos et podcasts seront disponibles dès que le serveur sera en ligne."
    />
  );
}

export function EmptyPersonalities({ className = "" }: { className?: string }) {
  return (
    <EmptyState
      className={className}
      icon={<Users className="w-7 h-7 text-gray-400" />}
      title="Aucune personnalité disponible"
      message="Les profils des personnalités seront chargés dès que la connexion au serveur sera rétablie."
    />
  );
}

export function EmptyEditions({ className = "" }: { className?: string }) {
  return (
    <EmptyState
      className={className}
      icon={<Inbox className="w-7 h-7 text-gray-400" />}
      title="Aucune édition disponible"
      message="Les éditions numériques s'afficheront ici dès que le kiosque sera en ligne."
      action={{ label: "Retour à l'accueil", href: "/" }}
    />
  );
}
