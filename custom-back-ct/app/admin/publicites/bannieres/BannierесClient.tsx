"use client";

import { CrudPage, Badge } from "@/components/CrudPage";

interface Banner {
  documentId: string;
  title?: string;
  image_url?: string;
  link_url?: string;
  status?: string;
  advertiser?: { company_name: string };
}

const STATUS_LABEL: Record<string, string> = { draft: "Brouillon", approved: "Approuvée", active: "Active", archived: "Archivée" };
const STATUS_COLOR: Record<string, "green" | "blue" | "gray" | "yellow"> = { draft: "gray", approved: "blue", active: "green", archived: "yellow" };

export default function BannierесClient({ items, pagination }: { items: Banner[]; pagination: object }) {
  return (
    <CrudPage
      rows={items}
      uid="api::ad-banner.ad-banner"
      newHref="/admin/publicites/bannieres/nouveau"
      editHref={(a) => `/admin/publicites/bannieres/${a.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        {
          key: "title", label: "Bannière",
          render: (a) => (
            <div className="flex items-center gap-3">
              {a.image_url && <img src={a.image_url} alt="" className="w-12 h-8 object-cover rounded border border-gray-100" />}
              <span className="font-medium text-[#1d2327]">{a.title}</span>
            </div>
          ),
        },
        { key: "advertiser", label: "Annonceur", render: (a) => <span className="text-sm text-gray-500">{a.advertiser?.company_name ?? "-"}</span> },
        { key: "link_url",   label: "Destination", render: (a) => <span className="text-xs text-gray-500 font-mono truncate max-w-[180px] block">{a.link_url ?? "-"}</span> },
        { key: "status",     label: "Statut", render: (a) => <Badge color={STATUS_COLOR[a.status ?? ""] ?? "gray"}>{STATUS_LABEL[a.status ?? ""] ?? a.status}</Badge> },
      ]}
    />
  );
}
