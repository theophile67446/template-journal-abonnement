import { useState } from "react";
import { X, Zap } from "lucide-react";

/**
 * CHARTE GRAPHIQUE - Zone 2: Breaking News Bar
 * - Bandeau rouge fin (#F21F26) sous le header
 * - Texte blanc défilant ou statique
 * - Badge "URGENT" ou "ALERTE"
 * - Fermable par l'utilisateur
 */

interface BreakingNewsProps {
  items?: { text: string; url?: string }[];
}

export default function BreakingNews({ items }: BreakingNewsProps) {
  const [visible, setVisible] = useState(true);

  const defaultItems = [
    { text: "MC14 de l'OMC : Le Cameroun prêt à accueillir les délégués du monde entier", url: "/article" },
    { text: "Assemblée nationale : Théodore Datouo élu président du bureau permanent", url: "/article" },
    { text: "Visite papale : Le pape Léon XIV attendu au Cameroun en avril 2026", url: "/article" },
  ];

  const newsItems = items || defaultItems;

  if (!visible) return null;

  return (
    <div className="bg-[#F21F26] text-white relative overflow-hidden">
      <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
        <div className="flex items-center h-9 gap-3">
          {/* Badge */}
          <div className="flex items-center gap-1.5 flex-shrink-0 pr-3 border-r border-white/30">
            <Zap className="w-3.5 h-3.5 fill-white" />
            <span className="text-[11px] font-black tracking-wider uppercase">URGENT</span>
          </div>

          {/* Scrolling Text */}
          <div className="flex-1 overflow-hidden relative">
            <div className="animate-ticker whitespace-nowrap flex items-center gap-12">
              {[...newsItems, ...newsItems].map((item, idx) => (
                <a
                  key={idx}
                  href={item.url || "/article"}
                  className="text-[13px] font-medium hover:underline inline-block"
                >
                  {item.text}
                  <span className="mx-6 opacity-40">•</span>
                </a>
              ))}
            </div>
          </div>

          {/* Close */}
          <button
            onClick={() => setVisible(false)}
            className="flex-shrink-0 p-1 hover:bg-white/20 rounded transition-colors ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
