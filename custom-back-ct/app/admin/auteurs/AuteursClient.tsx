"use client";

import { CrudPage } from "@/components/CrudPage";

interface Author { documentId: string; name: string; email?: string; initials?: string; bio?: string }

export default function AuteursClient({ auteurs, pagination }: { auteurs: Author[]; pagination: object }) {
  return (
    <CrudPage
      rows={auteurs}
      uid="api::author.author"
      newHref="/admin/auteurs/nouveau"
      editHref={(a) => `/admin/auteurs/${a.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      columns={[
        { key: "name", label: "Nom", render: (a) => <span className="font-medium text-[#1d2327]">{a.name}</span> },
        { key: "email", label: "Email", render: (a) => <span className="text-gray-500 text-[13px]">{a.email ?? ""}</span> },
        { key: "bio", label: "Bio", render: (a) => <span className="text-gray-500 text-xs line-clamp-1">{a.bio ? a.bio.slice(0, 80) + "…" : ""}</span> },
      ]}
    />
  );
}
