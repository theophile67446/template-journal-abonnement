"use client";

import { CrudPage, Badge } from "@/components/CrudPage";
import { formatDate } from "@/lib/utils";

interface Edition {
  documentId: string;
  editionNumber?: string;
  publishDate?: string;
  publication?: string;
  pages?: number;
  price?: number;
  isPremium?: boolean;
}

export default function EditionsClient({
  editions, pagination, currentPage,
}: { editions: Edition[]; pagination: object; currentPage: number }) {
  return (
    <CrudPage
      rows={editions}
      uid="api::kiosque-edition.kiosque-edition"
      newHref="/admin/editions/nouveau"
      editHref={(e) => `/admin/editions/${e.documentId}/modifier`}
      pagination={pagination as { page?: number; pageCount?: number; total?: number }}
      currentPage={currentPage}
      columns={[
        { key: "editionNumber", label: "N°", render: (e) => <span className="font-mono font-medium text-[#1d2327]">{e.editionNumber ?? ""}</span> },
        { key: "publishDate", label: "Date", render: (e) => <span className="text-[#1d2327]">{formatDate(e.publishDate)}</span> },
        { key: "publication", label: "Publication", render: (e) => <span className="text-gray-500">{e.publication ?? "Cameroon Tribune"}</span> },
        { key: "pages", label: "Pages", render: (e) => <span className="text-gray-500">{e.pages ?? ""}</span> },
        { key: "price", label: "Prix (FCFA)", render: (e) => <span className="text-[#1d2327] font-medium">{e.price ?? 400}</span> },
        { key: "isPremium", label: "Accès", render: (e) => <Badge color={e.isPremium ? "yellow" : "green"}>{e.isPremium ? "Premium" : "Libre"}</Badge> },
      ]}
    />
  );
}
