"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  type Locale,
} from "./config";

type Dict = Record<string, any>;

// ── Interpolation : remplace {key} par la valeur ─────────────────────────────
function interpolate(
  str: string,
  params?: Record<string, string | number>
): string {
  if (!str || !params) return str ?? "";
  return str.replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`
  );
}

// ── Résolution clé pointée (ex: "nav.subscribe") ─────────────────────────────
function resolve(dict: Dict, key: string): string | undefined {
  const parts = key.split(".");
  let current: any = dict;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = current[part];
  }
  return typeof current === "string" ? current : undefined;
}

// ── Context ───────────────────────────────────────────────────────────────────
interface I18nContextValue {
  locale:    Locale;
  t:         (key: string, params?: Record<string, string | number>) => string;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue>({
  locale:    DEFAULT_LOCALE,
  t:         (k) => k,
  setLocale: () => {},
});

// Dictionnaires pré-importés pour éviter les problèmes d'import dynamique
// avec Turbopack (Next.js 16)
const PRELOADED: Partial<Record<Locale, Dict>> = {};

// ── Provider ──────────────────────────────────────────────────────────────────
export function I18nProvider({
  children,
  initialLocale,
  initialMessages,
}: {
  children:        ReactNode;
  initialLocale:   Locale;
  initialMessages: Dict;
}) {
  const [locale,   setLocaleState] = useState<Locale>(initialLocale);
  const [messages, setMessages]    = useState<Dict>(initialMessages);

  // Mettre en cache le dictionnaire initial
  if (!PRELOADED[initialLocale]) PRELOADED[initialLocale] = initialMessages;

  const setLocale = useCallback(async (next: Locale) => {
    if (next === locale) return;

    // Persister dans le cookie
    document.cookie = [
      `${LOCALE_COOKIE}=${next}`,
      "path=/",
      `max-age=${LOCALE_COOKIE_MAX_AGE}`,
      "SameSite=Lax",
    ].join("; ");

    // Utiliser le cache si disponible
    if (PRELOADED[next]) {
      setMessages(PRELOADED[next]!);
      setLocaleState(next);
      return;
    }

    // Charger dynamiquement le nouveau dictionnaire
    try {
      const mod = next === "en"
        ? await import("@/messages/en.json")
        : await import("@/messages/fr.json");
      const dict = mod.default as Dict;
      PRELOADED[next] = dict;
      setMessages(dict);
    } catch {
      if (process.env.NODE_ENV === "development") {
        console.warn("[i18n] Failed to load dictionary for locale:", next);
      }
    }

    setLocaleState(next);
  }, [locale]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const value = resolve(messages, key);
      if (value === undefined) {
        if (process.env.NODE_ENV === "development") {
          console.warn("[i18n] Missing key:", key, "locale:", locale);
        }
        return params?.defaultValue !== undefined ? String(params.defaultValue) : key;
      }
      return interpolate(value, params);
    },
    [messages, locale]
  );

  return (
    <I18nContext.Provider value={{ locale, t, setLocale }}>
      {children}
    </I18nContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────
export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
