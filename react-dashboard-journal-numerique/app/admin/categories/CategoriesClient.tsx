"use client";

import { CrudPage } from "@/components/CrudPage";

interface Cat { documentId: string; name: string; slug?: string; description?: string }

export default function CategoriesClient({ items, pagination }: { items: Cat[]; pagination: object }) {
  return (
    <CrudPage
      rows={items}
      uid="api::category.category"
      newHref="/admin/categories/nouveau"
      editHref={(c) => `/admin/categories/${c.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        { key: "name", label: "Nom", render: (c) => <span className="font-medium text-[#1d2327]">{c.name}</span> },
        { key: "slug", label: "Slug", render: (c) => <span className="text-xs text-gray-500 font-mono">{c.slug ?? ""}</span> },
        { key: "description", label: "Description", render: (c) => <span className="text-gray-500 text-xs">{c.description?.slice(0, 80) ?? ""}</span> },
      ]}
    />
  );
}
