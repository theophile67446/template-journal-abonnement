export const LOCALES        = ["fr", "en"] as const;
export type Locale          = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
export const LOCALE_COOKIE          = "ct-locale";
export const LOCALE_COOKIE_MAX_AGE  = 60 * 60 * 24 * 365; // 1 an en secondes
