"use client";

import { Video, Podcast, Images, Radio, Lock } from "lucide-react";

export type MediaType = "video" | "podcast" | "gallery" | "live";

interface Props {
  value: MediaType;
  onChange: (type: MediaType) => void;
  locked?: boolean;
}

const TYPES: {
  type: MediaType;
  label: string;
  description: string;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
  border: string;
  bg: string;
  iconColor: string;
  activeBg: string;
  activeText: string;
}[] = [
  {
    type: "video",
    label: "Vidéo",
    description: "Reportage, JT, interview",
    Icon: Video,
    border: "border-blue-500",
    bg: "bg-blue-50",
    iconColor: "text-blue-500",
    activeBg: "bg-blue-50",
    activeText: "text-blue-700",
  },
  {
    type: "podcast",
    label: "Podcast",
    description: "Émission audio, chronique",
    Icon: Podcast,
    border: "border-emerald-500",
    bg: "bg-emerald-50",
    iconColor: "text-emerald-500",
    activeBg: "bg-emerald-50",
    activeText: "text-emerald-700",
  },
  {
    type: "gallery",
    label: "Galerie",
    description: "Reportage photo, événement",
    Icon: Images,
    border: "border-amber-500",
    bg: "bg-amber-50",
    iconColor: "text-amber-500",
    activeBg: "bg-amber-50",
    activeText: "text-amber-700",
  },
  {
    type: "live",
    label: "Live",
    description: "Diffusion en direct",
    Icon: Radio,
    border: "border-rose-500",
    bg: "bg-rose-50",
    iconColor: "text-rose-500",
    activeBg: "bg-rose-50",
    activeText: "text-rose-700",
  },
];

export default function MediaTypeSelector({ value, onChange, locked = false }: Props) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
      <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#1d2327]">Type de contenu</h3>
          {!locked && (
            <p className="text-[11px] text-gray-400 mt-0.5">
              Sélectionnez le type avant de remplir le formulaire
            </p>
          )}
        </div>
        {locked && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-[11px] font-medium text-gray-500">
            <Lock size={10} />
            Type verrouillé
          </span>
        )}
      </div>

      <div className="p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {TYPES.map(({ type, label, description, Icon, border, bg, iconColor, activeBg, activeText }) => {
            const isActive = value === type;

            if (locked) {
              return (
                <div
                  key={type}
                  title="Le type ne peut pas être modifié après la création"
                  className={`relative flex flex-col items-center gap-2 px-3 py-4 rounded-xl border text-center transition-colors ${
                    isActive
                      ? `${border} ${activeBg}`
                      : "border-gray-100 bg-gray-50 opacity-40"
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    isActive ? bg : "bg-gray-100"
                  }`}>
                    <Icon
                      size={20}
                      className={isActive ? iconColor : "text-gray-300"}
                    />
                  </div>
                  <div>
                    <p className={`text-[13px] font-semibold leading-tight ${
                      isActive ? activeText : "text-gray-400"
                    }`}>
                      {label}
                    </p>
                    <p className="text-[11px] text-gray-400 leading-tight mt-0.5 hidden sm:block">
                      {description}
                    </p>
                  </div>
                  {isActive && (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-current opacity-60" />
                  )}
                </div>
              );
            }

            return (
              <button
                key={type}
                type="button"
                onClick={() => onChange(type)}
                className={`relative flex flex-col items-center gap-2 px-3 py-4 rounded-xl border text-center transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gray-400 ${
                  isActive
                    ? `${border} ${activeBg} shadow-sm`
                    : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                  isActive ? bg : "bg-gray-100 group-hover:bg-gray-200"
                }`}>
                  <Icon
                    size={20}
                    className={isActive ? iconColor : "text-gray-400"}
                  />
                </div>
                <div>
                  <p className={`text-[13px] font-semibold leading-tight ${
                    isActive ? activeText : "text-[#1d2327]"
                  }`}>
                    {label}
                  </p>
                  <p className="text-[11px] text-gray-400 leading-tight mt-0.5 hidden sm:block">
                    {description}
                  </p>
                </div>
                {isActive && (
                  <span className={`absolute top-2 right-2 w-2 h-2 rounded-full ${iconColor.replace("text-", "bg-")}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
