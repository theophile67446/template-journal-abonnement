"use client";

import { CalendarClock } from "lucide-react";
import {
  addHoursToLocal,
  datetimeLocalMin,
  formatScheduleLabel,
  relativeScheduleHint,
  tomorrowAtLocal,
} from "@/lib/breaking/datetime";

const wpInput =
  "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
const wpLabel = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";

const PRESETS = [
  { label: "+1 h", apply: (v: string) => addHoursToLocal(v, 1) },
  { label: "+3 h", apply: (v: string) => addHoursToLocal(v, 3) },
  { label: "Demain 8h", apply: () => tomorrowAtLocal(8) },
  { label: "Demain 18h", apply: () => tomorrowAtLocal(18) },
] as const;

interface Props {
  startAt: string;
  expiresAt: string;
  onStartChange: (value: string) => void;
  onExpiresChange: (value: string) => void;
  startError?: string;
  expiresError?: string;
  required?: boolean;
}

export default function ScheduleDatetimePanel({
  startAt,
  expiresAt,
  onStartChange,
  onExpiresChange,
  startError,
  expiresError,
  required = true,
}: Props) {
  const min = datetimeLocalMin();
  const future = startAt ? relativeScheduleHint(startAt) : "";
  const past = startAt && future.startsWith("Date passée");

  return (
    <div className="mb-6 rounded-xl border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white p-5 shadow-sm">
      <div className="flex items-start gap-3 mb-4">
        <div className="rounded-lg bg-blue-100 p-2 text-blue-700 shrink-0">
          <CalendarClock size={22} />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#1d2327]">
            Date et heure de publication
          </h2>
          <p className="text-sm text-gray-600 mt-0.5">
            L&apos;alerte restera invisible jusqu&apos;à ce moment. Le cron serveur l&apos;activera
            automatiquement.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className={wpLabel}>
            Publication le{required && <span className="text-red-500"> *</span>}
          </label>
          <input
            type="datetime-local"
            value={startAt}
            min={min}
            onChange={(e) => onStartChange(e.target.value)}
            className={`${wpInput} ${startError || past ? "border-red-300" : "border-blue-200"}`}
          />
          {startAt && !past && (
            <p className="text-[12px] text-blue-800 mt-1.5 font-medium">
              {formatScheduleLabel(startAt)}
              <span className="text-blue-600 font-normal"> — {future}</span>
            </p>
          )}
          {past && (
            <p className="text-[12px] text-red-600 mt-1.5">{future}</p>
          )}
          {startError && (
            <p className="text-[12px] text-red-600 mt-1">{startError}</p>
          )}
          <div className="flex flex-wrap gap-2 mt-3">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  const base = startAt || min;
                  onStartChange(preset.apply(base));
                }}
                className="text-[11px] px-2.5 py-1 rounded-full border border-blue-200 bg-white text-blue-800 hover:bg-blue-50 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={wpLabel}>Fin d&apos;affichage (optionnel)</label>
          <input
            type="datetime-local"
            value={expiresAt}
            min={startAt || min}
            onChange={(e) => onExpiresChange(e.target.value)}
            className={`${wpInput} ${expiresError ? "border-red-300" : ""}`}
          />
          {expiresAt && (
            <p className="text-[12px] text-gray-500 mt-1.5">
              Expire le {formatScheduleLabel(expiresAt)}
            </p>
          )}
          {expiresError && (
            <p className="text-[12px] text-red-600 mt-1">{expiresError}</p>
          )}
        </div>
      </div>
    </div>
  );
}
