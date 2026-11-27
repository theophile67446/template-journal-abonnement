"use client";

import {
  allowedDisplayModes,
  type DisplayMode,
  type Priority,
} from "@/lib/breaking/display-rules";

const MODE_OPTIONS: {
  value: DisplayMode;
  label: string;
  pushOnly?: boolean;
  tickerOnly?: boolean;
}[] = [
  { value: "ticker", label: "Ticker défilant" },
  { value: "banner", label: "Bandeau fixe", tickerOnly: true },
  { value: "hero", label: "Hero page d'accueil", tickerOnly: true },
  { value: "popup", label: "Popup urgence", tickerOnly: true },
  { value: "web_push", label: "Notification Web", pushOnly: true },
  { value: "mobile_push", label: "Notification Mobile", pushOnly: true },
];

export default function DisplayModesCheckboxes({
  priority,
  modes,
  onChange,
  pushEnabled = false,
  error,
}: {
  priority: Priority;
  modes: DisplayMode[];
  onChange: (modes: DisplayMode[]) => void;
  pushEnabled?: boolean;
  error?: string;
}) {
  const allowed = new Set(allowedDisplayModes(priority));

  function toggle(mode: DisplayMode) {
    if (!allowed.has(mode)) return;
    if (modes.includes(mode)) {
      if (mode === "ticker" && modes.length === 1) return;
      onChange(modes.filter((m) => m !== mode));
    } else {
      onChange([...modes, mode]);
    }
  }

  return (
    <div className="space-y-2">
      {error && (
        <p className="text-[12px] text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
      {MODE_OPTIONS.map((opt) => {
        const isAllowed = allowed.has(opt.value);
        const isPushDisabled = opt.pushOnly && !pushEnabled;
        const isTickerOnly = opt.tickerOnly;
        const disabled = !isAllowed || isPushDisabled || !!isTickerOnly;
        const checked = modes.includes(opt.value);
        const tooltip = isTickerOnly
          ? "Non actif — seul le ticker défilant est utilisé"
          : !isAllowed
            ? "Non disponible pour cette priorité"
            : isPushDisabled
              ? "Disponible prochainement"
              : undefined;

        return (
          <label
            key={opt.value}
            title={tooltip}
            className={`flex items-center gap-2.5 py-1.5 ${
              disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={disabled}
              onChange={() => toggle(opt.value)}
              className="rounded border-gray-300 accent-[#d63638]"
            />
            <span className="text-[13px] text-[#1d2327]">{opt.label}</span>
          </label>
        );
      })}
    </div>
  );
}
