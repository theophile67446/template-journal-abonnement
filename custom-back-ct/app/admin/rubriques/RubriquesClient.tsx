"use client";

import { CrudPage, Badge } from "@/components/CrudPage";

interface Rubric {
  documentId: string;
  title: string;
  slug: string;
  primaryColor?: string;
  isVisible?: boolean;
  order?: number;
}

export default function RubriquesClient({ rubrics, pagination }: { rubrics: Rubric[]; pagination: object }) {
  return (
    <CrudPage
      rows={rubrics}
      uid="api::rubric.rubric"
      newHref="/admin/rubriques/nouveau"
      editHref={(r) => `/admin/rubriques/${r.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        {
          key: "color",
          label: "Couleur",
          render: (r) => (
            <div className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded-full border border-gray-100"
                style={{ background: r.primaryColor ?? "#ccc" }}
              />
              <span className="text-xs text-gray-500 font-mono">{r.primaryColor ?? ""}</span>
            </div>
          ),
        },
        { key: "title", label: "Titre", render: (r) => <span className="font-medium text-[#1d2327]">{r.title}</span> },
        { key: "slug", label: "Slug", render: (r) => <span className="text-xs text-gray-500 font-mono">{r.slug}</span> },
        { key: "order", label: "Ordre", render: (r) => <span className="text-gray-500">{r.order ?? ""}</span> },
        {
          key: "isVisible",
          label: "Visible",
          render: (r) => <Badge color={r.isVisible ? "green" : "gray"}>{r.isVisible ? "Visible" : "Masquée"}</Badge>,
        },
      ]}
    />
  );
}
