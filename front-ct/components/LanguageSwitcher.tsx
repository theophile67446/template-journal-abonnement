"use client";

import { useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";

export default function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();

  return (
    <div
      className="flex items-center gap-0.5"
      role="group"
      aria-label="Language selection"
    >
      {(["fr", "en"] as Locale[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          className={[
            "px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors",
            locale === l
              ? "text-white bg-white/20"
              : "text-white/50 hover:text-white",
          ].join(" ")}
          aria-pressed={locale === l}
          aria-label={l === "fr" ? "Français" : "English"}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
