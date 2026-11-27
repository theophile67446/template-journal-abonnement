"use client";

import Link from "next/link";
import { FileText } from "lucide-react";

export interface LinkedArticleInfo {
  documentId: string;
  title?: string;
  slug?: string;
}

export default function LinkedArticlePanel({
  article,
}: {
  article: LinkedArticleInfo;
}) {
  return (
    <div className="rounded-lg border border-red-100 bg-red-50/40 px-4 py-3 space-y-3">
      <p className="text-[12px] text-gray-600 leading-relaxed">
        Cette alerte reprend le titre et le lien de l&apos;article source. Configurez ici
        priorité, emplacements et dates.
      </p>
      <Link
        href={`/admin/articles/${article.documentId}/modifier`}
        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1d2327] px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50"
      >
        <FileText size={14} />
        Modifier l&apos;article source
      </Link>
    </div>
  );
}
