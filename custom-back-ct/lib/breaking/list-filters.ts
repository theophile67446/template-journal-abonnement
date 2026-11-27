export const BREAKING_HUB_BASE = "/admin/actualite-chaude/breaking-news";

export type BreakingListFilter = "all" | "scheduled" | "history";

export const BREAKING_LIST_FILTER_LABEL: Record<BreakingListFilter, string> = {
  all: "Alertes actives",
  scheduled: "Programmées",
  history: "Historique",
};

export function parseBreakingListFilter(raw?: string | null): BreakingListFilter {
  if (raw === "scheduled" || raw === "history") return raw;
  return "all";
}

function readStatus(item: { status?: string; isActive?: boolean }): string {
  if (item.status) return item.status;
  return item.isActive ? "active" : "disabled";
}

export function filterBreakingEntries<T extends { status?: string; isActive?: boolean }>(
  items: T[],
  filter: BreakingListFilter
): T[] {
  return items.filter((item) => {
    const status = readStatus(item);
    switch (filter) {
      case "scheduled":
        return status === "scheduled";
      case "history":
        return ["expired", "archived", "disabled"].includes(status);
      default:
        return !["expired", "archived", "scheduled"].includes(status);
    }
  });
}
