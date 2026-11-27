"use client";

import { CrudPage, Badge } from "@/components/CrudPage";

const PLACEMENT_LABEL: Record<string, string> = {
  "header-leaderboard": "Leaderboard Header (Masthead)",
  "home-leaderboard":   "Leaderboard Contenu Accueil",
  "home-mrec":          "MREC / Bandeau Milieu Accueil",
  "rubrique-mrec":      "MREC Rubrique (Sidebar)",
  "article-incontent":  "In-Article (Corps d'article)",
  "article-sidebar":    "Sidebar Article (MREC)",
  "sidebar-skyscraper": "Skyscraper Latéral",
  "newsletter":         "Newsletter Sponsoring",
};

const PLACEMENT_FORMAT: Record<string, string> = {
  "header-leaderboard": "970×90 / 728×90 / 320×50",
  "home-leaderboard":   "970×90",
  "home-mrec":          "970×250",
  "rubrique-mrec":      "300×250",
  "article-incontent":  "640×120 / 640×250",
  "article-sidebar":    "300×250",
  "sidebar-skyscraper": "300×600",
  "newsletter":         "Bannière + lien",
};

const PLACEMENT_VISIBILITY: Record<string, string> = {
  "header-leaderboard": "Header global (toutes pages)",
  "home-leaderboard":   "Accueil — après « En continu »",
  "home-mrec":          "Accueil — section centrale",
  "rubrique-mrec":      "Sidebar rubriques",
  "article-incontent":  "Articles (entre paragraphes)",
  "article-sidebar":    "Sidebar pages Article",
  "sidebar-skyscraper": "Sidebar vertical",
  "newsletter":         "Newsletter quotidienne",
};

interface AdSpace {
  documentId: string;
  placement?: string;
  placementKey?: string;
  format?: string;
  pricingMonthly?: number;
  isActive?: boolean;
}

export default function PublicitesClient({ items, pagination }: { items: AdSpace[]; pagination: object }) {
  return (
    <CrudPage
      rows={items}
      uid="api::ad-package.ad-package"
      newHref="/admin/publicites/nouveau"
      editHref={(a) => `/admin/publicites/${a.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      hideNewButton
      hideDelete
      columns={[
        {
          key: "placement",
          label: "Emplacement",
          render: (a) => {
            const pk = (a as any).placementKey || a.placement || "";
            const label = PLACEMENT_LABEL[pk] ?? pk;
            const visibility = PLACEMENT_VISIBILITY[pk] ?? "";
            return (
              <div>
                <p className="font-medium text-[#1d2327] text-[13px]">{label || "—"}</p>
                {visibility && <p className="text-xs text-gray-500 mt-0.5">{visibility}</p>}
                <code className="text-[10px] font-mono text-emerald-700 mt-0.5 block">{pk}</code>
              </div>
            );
          },
        },
        {
          key: "format",
          label: "Format",
          render: (a) => {
            const pk = (a as any).placementKey || a.placement || "";
            const fmt = a.format || PLACEMENT_FORMAT[pk] || "—";
            return <span className="text-gray-500 text-xs font-mono">{fmt}</span>;
          },
        },
        {
          key: "pricingMonthly",
          label: "Tarif / jour",
          render: (a) => (
            <span className="font-semibold text-[#1d2327] text-[13px]">
              {a.pricingMonthly ? `${a.pricingMonthly.toLocaleString("fr-FR")} FCFA` : <span className="text-gray-400 font-normal">Non défini</span>}
            </span>
          ),
        },
        {
          key: "isActive",
          label: "Disponibilité",
          render: (a) => <Badge color={a.isActive !== false ? "green" : "gray"}>{a.isActive !== false ? "Disponible" : "Suspendu"}</Badge>,
        },
      ]}
    />
  );
}
