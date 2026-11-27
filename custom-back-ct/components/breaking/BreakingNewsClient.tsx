"use client";

import BreakingNewsQuickCreate from "@/components/breaking/BreakingNewsQuickCreate";
import BreakingNewsTable, {
  type BreakingNewsRow,
} from "@/components/breaking/BreakingNewsTable";

const DEFAULT_BASE = "/admin/actualite-chaude/breaking-news";

export default function BreakingNewsClient({
  items,
  basePath = DEFAULT_BASE,
}: {
  items: BreakingNewsRow[];
  basePath?: string;
}) {
  return (
    <div className="space-y-6 max-w-full">
      <BreakingNewsQuickCreate />
      <BreakingNewsTable
        items={items}
        basePath={basePath}
      />
    </div>
  );
}
