/**
 * Matrice priorité × canaux (CDC §8.2, PROMPT 3.4).
 * Source unique pour admin, validation Strapi et API active.
 */

export type Priority = 'critical' | 'elevated' | 'normal';

export type DisplayMode =
  | 'ticker'
  | 'banner'
  | 'hero'
  | 'popup'
  | 'web_push'
  | 'mobile_push';

export const ALL_DISPLAY_MODES: readonly DisplayMode[] = [
  'ticker',
  'banner',
  'hero',
  'popup',
  'web_push',
  'mobile_push',
];

const PRIORITY_MATRIX: Record<Priority, readonly DisplayMode[]> = {
  critical: ALL_DISPLAY_MODES,
  elevated: ['ticker', 'banner', 'popup', 'web_push', 'mobile_push'],
  normal: ['ticker'],
};

const PRIORITY_WEIGHTS: Record<Priority, number> = {
  critical: 3,
  elevated: 2,
  normal: 1,
};

const LEGACY_TO_PRIORITY: Record<string, Priority> = {
  urgent: 'critical',
  major: 'elevated',
  info: 'normal',
  minor: 'normal',
};

const PRIORITY_TO_LEGACY: Record<Priority, string> = {
  critical: 'urgent',
  elevated: 'major',
  normal: 'info',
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
  return sanitized.length > 0 ? sanitized : ['ticker'];
}

export function priorityWeight(p: Priority): number {
  return PRIORITY_WEIGHTS[p] ?? PRIORITY_WEIGHTS.normal;
}

export function legacyLevelToPriority(level: string): Priority {
  return LEGACY_TO_PRIORITY[level] ?? 'normal';
}

export function priorityToLegacyLevel(p: Priority): string {
  return PRIORITY_TO_LEGACY[p] ?? 'info';
}

export function isDisplayMode(value: string): value is DisplayMode {
  return (ALL_DISPLAY_MODES as readonly string[]).includes(value);
}

export function normalizeDisplayModeList(value: unknown): DisplayMode[] {
  if (!Array.isArray(value)) return ['ticker'];
  return value.filter(
    (m): m is DisplayMode => typeof m === 'string' && isDisplayMode(m)
  );
}
