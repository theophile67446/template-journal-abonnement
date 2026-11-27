"use client";

import { CrudPage, Badge } from "@/components/CrudPage";

type Cat = "politique" | "economie" | "sports" | "societe" | "culture" | "sciences" | "international";

const catColor: Record<Cat, "green" | "blue" | "yellow" | "gray" | "purple" | "red"> = {
  politique: "green",
  economie: "blue",
  sports: "yellow",
  societe: "gray",
  culture: "purple",
  sciences: "blue",
  international: "blue",
};

const STRAPI = process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

function avatarUrl(p: Personality): string | undefined {
  if (p.avatar?.url) {
    return p.avatar.url.startsWith("http") ? p.avatar.url : `${STRAPI}${p.avatar.url}`;
  }
  return p.photo || undefined;
}

interface Personality {
  documentId: string;
  name: string;
  role?: string;
  category?: Cat;
  isActive?: boolean;
  views?: number;
  tags?: string[];
  photo?: string;
  avatar?: { url: string } | null;
}

export default function PersonnalitesClient({
  items,
  pagination,
}: {
  items: Personality[];
  pagination: object;
}) {
  return (
    <CrudPage
      rows={items}
      uid="api::personality.personality"
      newHref="/admin/personnalites/nouveau"
      editHref={(p) => `/admin/personnalites/${p.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        {
          key: "name",
          label: "Personnalité",
          render: (p) => (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gray-50 border border-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
                {avatarUrl(p) ? (
                  <img src={avatarUrl(p)} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs font-bold text-gray-500 uppercase">
                    {p.name?.charAt(0) ?? "?"}
                  </span>
                )}
              </div>
              <div>
                <p className="font-medium text-[#1d2327]">{p.name}</p>
                {p.role && <p className="text-xs text-gray-500">{p.role}</p>}
              </div>
            </div>
          ),
        },
        {
          key: "category",
          label: "Domaine",
          render: (p) =>
            p.category ? (
              <Badge color={catColor[p.category] ?? "gray"}>{p.category}</Badge>
            ) : (
              ""
            ),
        },
        {
          key: "tags",
          label: "Tags",
          render: (p) =>
            p.tags && p.tags.length > 0 ? (
              <span className="text-xs text-gray-500">{p.tags.slice(0, 3).join(", ")}{p.tags.length > 3 ? ` +${p.tags.length - 3}` : ""}</span>
            ) : (
              ""
            ),
        },
        {
          key: "views",
          label: "Vues",
          render: (p) => <span className="text-gray-500">{(p.views ?? 0).toLocaleString("fr-FR")}</span>,
        },
        {
          key: "isActive",
          label: "Statut",
          render: (p) => (
            <Badge color={p.isActive !== false ? "green" : "gray"}>
              {p.isActive !== false ? "Actif" : "Inactif"}
            </Badge>
          ),
        },
      ]}
    />
  );
}
