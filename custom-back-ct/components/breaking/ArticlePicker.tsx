"use client";

import SearchSelect from "@/components/SearchSelect";

export interface ArticleOption {
  documentId: string;
  title: string;
  slug?: string;
}

export default function ArticlePicker({
  articles,
  value,
  onChange,
  disabled,
}: {
  articles: ArticleOption[];
  value: string;
  onChange: (documentId: string) => void;
  disabled?: boolean;
}) {
  if (disabled) {
    const selected = articles.find((a) => a.documentId === value);
    return (
      <div className="text-[13px] text-gray-500 px-3 py-2 border border-gray-100 rounded-lg bg-gray-50">
        {selected ? selected.title : "Article associé — désactivé (URL externe renseignée)"}
      </div>
    );
  }

  return (
    <SearchSelect
      options={articles}
      value={value}
      onChange={onChange}
      labelKey="title"
      placeholder="Rechercher un article…"
    />
  );
}
