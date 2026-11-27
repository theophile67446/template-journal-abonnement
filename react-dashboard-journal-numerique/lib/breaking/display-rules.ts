/**
 * Matrice priorité × canaux (CDC §8.2) — copie admin de strapi-journal-numerique display-rules.ts
 */

export type Priority = "critical" | "elevated" | "normal";

export type DisplayMode =
  | "ticker"
  | "banner"
  | "hero"
  | "popup"
  | "web_push"
  | "mobile_push";

export const ALL_DISPLAY_MODES: readonly DisplayMode[] = [
  "ticker",
  "banner",
  "hero",
  "popup",
  "web_push",
  "mobile_push",
];

const PRIORITY_MATRIX: Record<Priority, readonly DisplayMode[]> = {
  critical: ALL_DISPLAY_MODES,
  elevated: ["ticker", "banner", "popup", "web_push", "mobile_push"],
  normal: ["ticker"],
};

const PRIORITY_TO_LEGACY: Record<Priority, string> = {
  critical: "urgent",
  elevated: "major",
  normal: "info",
};

const LEGACY_TO_PRIORITY: Record<string, Priority> = {
  urgent: "critical",
  major: "elevated",
  info: "normal",
  minor: "normal",
};

export function allowedDisplayModes(priority: Priority): DisplayMode[] {
  return [...(PRIORITY_MATRIX[priority] ?? PRIORITY_MATRIX.normal)];
}

export function sanitizeDisplayModes(
  priority: Priority,
  modes: DisplayMode[]
): DisplayMode[] {
  const allowed = new Set(allowedDisplayModes(priority));
  const sanitized = modes.filter((mode) => allowed.has(mode));
  return sanitized.length > 0 ? sanitized : ["ticker"];
}

export function priorityToLegacyLevel(p: Priority): string {
  return PRIORITY_TO_LEGACY[p] ?? "info";
}

export function legacyLevelToPriority(level: string): Priority {
  return LEGACY_TO_PRIORITY[level] ?? "normal";
}

export function isDisplayMode(value: string): value is DisplayMode {
  return (ALL_DISPLAY_MODES as readonly string[]).includes(value);
}

export function normalizeDisplayModeList(value: unknown): DisplayMode[] {
  if (!Array.isArray(value)) return ["ticker"];
  return value.filter(
    (m): m is DisplayMode => typeof m === "string" && isDisplayMode(m)
  );
}

/** Canaux visuels qui utilisent une image (bandeau, hero, popup). */
export const IMAGE_DISPLAY_MODES: readonly DisplayMode[] = [
  "banner",
  "hero",
  "popup",
];

/** Sous-titre — bandeau, hero, popup (CDC M6.2 / form-spec §1). */
export const SUBTITLE_DISPLAY_MODES: readonly DisplayMode[] = [
  "banner",
  "hero",
  "popup",
];

/** Résumé — notifications push (CDC §4.1 / form-spec §1). */
export const SUMMARY_DISPLAY_MODES: readonly DisplayMode[] = [
  "web_push",
  "mobile_push",
];

export function displayModesNeedImage(modes: DisplayMode[]): boolean {
  return modes.some((m) =>
    (IMAGE_DISPLAY_MODES as readonly string[]).includes(m)
  );
}

export function displayModesNeedSubtitle(modes: DisplayMode[]): boolean {
  return modes.some((m) =>
    (SUBTITLE_DISPLAY_MODES as readonly string[]).includes(m)
  );
}

export function displayModesNeedSummary(modes: DisplayMode[]): boolean {
  return modes.some((m) =>
    (SUMMARY_DISPLAY_MODES as readonly string[]).includes(m)
  );
}
