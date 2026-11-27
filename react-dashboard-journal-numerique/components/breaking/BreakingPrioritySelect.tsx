"use client";

import type { Priority } from "@/lib/breaking/display-rules";

const OPTIONS: { value: Priority; label: string; hint: string; color: string }[] = [
  {
    value: "critical",
    label: "Critique",
    hint: "Tous les canaux",
    color: "border-red-300 bg-red-50 text-red-700",
  },
  {
    value: "elevated",
    label: "Élevée",
    hint: "Sans hero",
    color: "border-yellow-300 bg-yellow-50 text-yellow-800",
  },
  {
    value: "normal",
    label: "Normale",
    hint: "Ticker seul",
    color: "border-gray-200 bg-gray-50 text-gray-700",
  },
];

export default function BreakingPrioritySelect({
  value,
  onChange,
}: {
  value: Priority;
  onChange: (p: Priority) => void;
}) {
  return (
    <div className="space-y-2">
      {OPTIONS.map((opt) => (
        <label
          key={opt.value}
          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
            value === opt.value ? opt.color : "border-gray-100 hover:bg-gray-50/50"
          }`}
        >
          <input
            type="radio"
            name="priority"
            value={opt.value}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
            className="accent-[#d63638]"
          />
          <span className="flex-1">
            <span className="text-[13px] font-medium block">{opt.label}</span>
            <span className="text-[11px] text-gray-500">{opt.hint}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
