export type SponsorshipModel = "evergreen" | "featured_window" | "auto_archive" | "full_unpublish";

export const SPONSORSHIP_MODELS: SponsorshipModel[] = [
  "evergreen",
  "featured_window",
  "auto_archive",
  "full_unpublish",
];

export interface SponsorshipModelConfig {
  model: SponsorshipModel;
  documentId: string | null;
  label: string;
  description: string;
  endLabel: string;
  pricePerDay: number;
  minDurationDays: number;
  maxDurationDays: number;
  /** Durée facturée = durée choisie ; campagne permanente si true */
  isPermanentCampaign: boolean;
  /** Boost initial : même durée ou fixe (jours) */
  boostMode: "duration" | "fixed";
  boostFixedDays: number | null;
  /** Presets rapides dans le wizard (jours) */
  durationPresets: number[];
}

export const MODEL_META: Record<
  SponsorshipModel,
  { label: string; description: string; endLabel: string }
> = {
  evergreen: {
    label: "Evergreen",
    description:
      "Badge « Sponsorisé » permanent. La durée choisie correspond à la mise en une initiale (renouvelable via re-boost).",
    endLabel: "Campagne permanente",
  },
  featured_window: {
    label: "Mise en avant temporaire",
    description:
      "Badge et mise en une actifs pendant toute la durée, puis retrait automatique à l'échéance.",
    endLabel: "Fin de campagne",
  },
  auto_archive: {
    label: "Archivage automatique",
    description:
      "Boost initial puis retrait des listes et archivage automatique à la fin de la durée choisie.",
    endLabel: "Archivage automatique",
  },
  full_unpublish: {
    label: "Dépublication complète",
    description:
      "Boost initial puis dépublication de l'article (404 public) à la fin de la durée choisie.",
    endLabel: "Dépublication",
  },
};

/** Règles métier fixes (non éditables en admin). */
export const MODEL_RULES: Record<
  SponsorshipModel,
  Pick<
    SponsorshipModelConfig,
    "isPermanentCampaign" | "boostMode" | "boostFixedDays" | "durationPresets" | "minDurationDays" | "maxDurationDays"
  >
> = {
  evergreen: {
    isPermanentCampaign: true,
    boostMode: "duration",
    boostFixedDays: null,
    minDurationDays: 3,
    maxDurationDays: 30,
    durationPresets: [3, 7, 14],
  },
  featured_window: {
    isPermanentCampaign: false,
    boostMode: "duration",
    boostFixedDays: null,
    minDurationDays: 7,
    maxDurationDays: 90,
    durationPresets: [7, 14, 30],
  },
  auto_archive: {
    isPermanentCampaign: false,
    boostMode: "fixed",
    boostFixedDays: 5,
    minDurationDays: 14,
    maxDurationDays: 365,
    durationPresets: [30, 60, 90],
  },
  full_unpublish: {
    isPermanentCampaign: false,
    boostMode: "fixed",
    boostFixedDays: 3,
    minDurationDays: 7,
    maxDurationDays: 60,
    durationPresets: [14, 21, 30],
  },
};

/** Tarifs journaliers par défaut (grille CDC §6.6). */
export const DEFAULT_PRICE_PER_DAY: Record<SponsorshipModel, number> = {
  evergreen: 25_000,
  featured_window: 8_500,
  auto_archive: 3_000,
  full_unpublish: 4_000,
};

export function modelPackageCode(model: SponsorshipModel): string {
  return `SPM-${model}`;
}

export function buildModelConfig(
  model: SponsorshipModel,
  overrides: Partial<Pick<SponsorshipModelConfig, "documentId" | "pricePerDay">> = {}
): SponsorshipModelConfig {
  const meta = MODEL_META[model];
  const rules = MODEL_RULES[model];
  return {
    model,
    documentId: overrides.documentId ?? null,
    label: meta.label,
    description: meta.description,
    endLabel: meta.endLabel,
    pricePerDay: overrides.pricePerDay ?? DEFAULT_PRICE_PER_DAY[model],
    ...rules,
  };
}
