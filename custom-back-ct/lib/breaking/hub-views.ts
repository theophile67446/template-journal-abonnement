export type BreakingHubView = "all" | "scheduled" | "history";

export const BREAKING_HUB_BASE = "/admin/actualite-chaude/breaking-news";

export function parseBreakingHubView(raw?: string | null): BreakingHubView {
  if (raw === "scheduled" || raw === "history") return raw;
  return "all";
}

export function breakingHubListParams(view: BreakingHubView) {
  const base = { pageSize: 50, sort: "updatedAt:desc" as const };

  switch (view) {
    case "scheduled":
      return { ...base, "filters[status][$eq]": "scheduled" };
    case "history":
      return {
        ...base,
        "filters[status][$in][0]": "expired",
        "filters[status][$in][1]": "archived",
        "filters[status][$in][2]": "disabled",
      };
    default:
      return {
        ...base,
        "filters[status][$notIn][0]": "expired",
        "filters[status][$notIn][1]": "archived",
        "filters[status][$notIn][2]": "scheduled",
      };
  }
}

export const HUB_VIEW_META: Record<
  BreakingHubView,
  { label: string; subtitle: string }
> = {
  all: {
    label: "Alertes",
    subtitle: "Alertes actives, brouillons et inactives",
  },
  scheduled: {
    label: "Alertes programmées",
    subtitle: "Publication automatique à la date de début",
  },
  history: {
    label: "Historique",
    subtitle: "Alertes expirées, archivées ou désactivées",
  },
};
