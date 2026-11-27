"use client";

import { CrudPage, Badge } from "@/components/CrudPage";
import { formatDate } from "@/lib/utils";

type Status = "ouvert" | "en-evaluation" | "attribue" | "clos";

const statusColor: Record<Status, "green" | "yellow" | "blue" | "gray"> = {
  ouvert: "green",
  "en-evaluation": "yellow",
  attribue: "blue",
  clos: "gray",
};

const statusLabel: Record<Status, string> = {
  ouvert: "Ouvert",
  "en-evaluation": "En évaluation",
  attribue: "Attribué",
  clos: "Clôturé",
};

interface Tender {
  documentId: string;
  title?: string;
  reference?: string;
  issuer?: string;
  sector?: string;
  deadline?: string;
  publishDate?: string;
  status?: Status;
  isActive?: boolean;
  isPremium?: boolean;
}

export default function MarchesClient({
  items,
  pagination,
}: {
  items: Tender[];
  pagination: object;
}) {
  return (
    <CrudPage
      rows={items}
      uid="api::tender.tender"
      newHref="/admin/marches-publics/nouveau"
      editHref={(t) => `/admin/marches-publics/${t.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        {
          key: "title",
          label: "Titre / Référence",
          render: (t) => (
            <div>
              <p className="font-medium text-[#1d2327] line-clamp-1">{t.title ?? ""}</p>
              {t.reference && <p className="text-xs text-gray-500 mt-0.5">{t.reference}</p>}
            </div>
          ),
        },
        {
          key: "issuer",
          label: "Autorité contractante",
          render: (t) => <span className="text-gray-500">{t.issuer ?? ""}</span>,
        },
        {
          key: "sector",
          label: "Secteur",
          render: (t) =>
            t.sector ? (
              <span className="text-xs text-gray-500">{t.sector}</span>
            ) : (
              ""
            ),
        },
        {
          key: "deadline",
          label: "Date limite",
          render: (t) => <span className="text-gray-500">{formatDate(t.deadline)}</span>,
        },
        {
          key: "status",
          label: "Statut",
          render: (t) => {
            const s = (t.status ?? "ouvert") as Status;
            return <Badge color={statusColor[s]}>{statusLabel[s]}</Badge>;
          },
        },
        {
          key: "isPremium",
          label: "Accès",
          render: (t) =>
            t.isPremium ? (
              <Badge color="yellow">Premium</Badge>
            ) : (
              <Badge color="gray">Libre</Badge>
            ),
        },
      ]}
    />
  );
}
