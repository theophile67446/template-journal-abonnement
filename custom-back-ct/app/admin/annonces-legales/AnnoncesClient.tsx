"use client";

import { CrudPage, Badge } from "@/components/CrudPage";
import { formatDate } from "@/lib/utils";

interface Annonce {
  documentId: string;
  reference?: string;
  title?: string;
  noticeType?: string;
  companyName?: string;
  publishDate?: string;
  isPublished?: boolean;
}

export default function AnnoncesClient({
  items,
  pagination,
}: {
  items: Annonce[];
  pagination: object;
}) {
  return (
    <CrudPage
      rows={items}
      uid="api::legal-notice.legal-notice"
      newHref="/admin/annonces-legales/nouveau"
      editHref={(a) => `/admin/annonces-legales/${a.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        {
          key: "reference",
          label: "Référence",
          render: (a) => <span className="font-mono text-xs text-gray-500">{a.reference ?? ""}</span>,
        },
        {
          key: "title",
          label: "Titre / Société",
          render: (a) => (
            <div>
              <p className="font-medium text-[#1d2327] line-clamp-1">{a.title ?? ""}</p>
              {a.companyName && <p className="text-xs text-gray-500 mt-0.5">{a.companyName}</p>}
            </div>
          ),
        },
        {
          key: "noticeType",
          label: "Type",
          render: (a) =>
            a.noticeType ? (
              <span className="text-xs text-gray-500">{a.noticeType}</span>
            ) : (
              ""
            ),
        },
        {
          key: "publishDate",
          label: "Publication",
          render: (a) => <span className="text-gray-500">{formatDate(a.publishDate)}</span>,
        },
        {
          key: "isPublished",
          label: "Statut",
          render: (a) => (
            <Badge color={a.isPublished !== false ? "green" : "gray"}>
              {a.isPublished !== false ? "Publiée" : "Masquée"}
            </Badge>
          ),
        },
      ]}
    />
  );
}
