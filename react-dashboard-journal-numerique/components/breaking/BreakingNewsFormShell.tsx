"use client";

import BreakingNewsFormV2, {
  type BreakingNewsItem,
} from "@/components/breaking/BreakingNewsForm";
import type { ArticleOption } from "@/components/breaking/ArticlePicker";
import { BREAKING_HUB_BASE } from "@/lib/breaking/list-filters";

export default function BreakingNewsFormShell({
  item,
  basePath = BREAKING_HUB_BASE,
  articles = [],
  adminEmail,
}: {
  item?: BreakingNewsItem;
  basePath?: string;
  articles?: ArticleOption[];
  adminEmail?: string;
}) {
  return (
    <BreakingNewsFormV2
      item={item}
      basePath={basePath}
      articles={articles}
      adminEmail={adminEmail}
    />
  );
}
