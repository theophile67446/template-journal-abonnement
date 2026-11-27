import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALES, type Locale } from "./config";

type Dict = Record<string, any>;

const loaders: Record<Locale, () => Promise<Dict>> = {
  fr: () => import("@/messages/fr.json").then((m) => m.default as Dict),
  en: () => import("@/messages/en.json").then((m) => m.default as Dict),
};

// Lire la locale depuis le cookie (plus fiable que les headers middleware en Next.js 16)
export async function getLocale(): Promise<Locale> {
  try {
    const jar = await cookies();
    const val = jar.get(LOCALE_COOKIE)?.value as Locale | undefined;
    return val && LOCALES.includes(val) ? val : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function getDictionary(locale?: Locale): Promise<Dict> {
  const l = locale ?? (await getLocale());
  try {
    return await (loaders[l] ?? loaders[DEFAULT_LOCALE])();
  } catch {
    return await loaders[DEFAULT_LOCALE]();
  }
}
