"use client";

import { useState } from "react";
import { Facebook, Twitter, Linkedin, Mail, Link2, Check, MessageCircle, Send } from "lucide-react";

/**
 * COMPOSANT SHAREBUTTONS — Partage Social
 * - Facebook, Twitter/X, LinkedIn, WhatsApp, Telegram, Email
 * - Copier le lien avec feedback visuel
 * - Pré-remplissage automatique du titre et URL
 * - 3 variantes : inline (barre horizontale), floating (sticky latéral), compact (icônes seules)
 */

interface ShareButtonsProps {
  title: string;
  url?: string;
  description?: string;
  rubrique?: string; // Catégorie pour des hashtags spécifiques
  hashtags?: string[]; // Hashtags personnalisés
  variant?: "inline" | "floating" | "compact";
  showLabel?: boolean;
  className?: string;
}

const BASE_URL = "https://cameroon-tribune.cm";

// Hashtags par rubrique
const HASHTAGS_BY_RUBRIQUE: Record<string, string[]> = {
  politique: ["#Politique", "#Cameroun", "#Gouvernement", "#CameroonTribune"],
  economie: ["#Économie", "#Affaires", "#Cameroun", "#CameroonTribune"],
  societe: ["#Société", "#Cameroun", "#Actualités", "#CameroonTribune"],
  international: ["#International", "#Monde", "#Actualités", "#CameroonTribune"],
  sports: ["#Sports", "#Cameroun", "#Foot", "#CameroonTribune"],
  culture: ["#Culture", "#Arts", "#Cameroun", "#CameroonTribune"],
  regions: ["#Régions", "#Cameroun", "#Local", "#CameroonTribune"],
};

export function ShareButtons({
  title,
  url,
  description = "",
  rubrique = "",
  hashtags = [],
  variant = "inline",
  showLabel = true,
  className = "",
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const shareUrl = url ? `${BASE_URL}${url}` : BASE_URL;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);
  
  // Construire les hashtags
  const defaultHashtags = rubrique ? HASHTAGS_BY_RUBRIQUE[rubrique.toLowerCase()] || [] : [];
  const uniqueHashtags = Array.from(new Set([...hashtags, ...defaultHashtags]));
  const hashtagString = uniqueHashtags.length > 0 ? ` ${uniqueHashtags.join(" ")}` : "";
  
  // Descriptions pré-remplies avec emojis et hashtags (hashtags inclus dans le titre)
  const fullTitle = `${title}${hashtagString}`;
  const encodedFullTitle = encodeURIComponent(fullTitle);
  const encodedDesc = encodeURIComponent(description || title);

  const networks = [
    {
      name: "Facebook",
      icon: Facebook,
      color: "#1877F2",
      hoverColor: "#1565C0",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedFullTitle}`,
    },
    {
      name: "Twitter",
      icon: Twitter,
      color: "#1DA1F2",
      hoverColor: "#0D8ECF",
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedFullTitle}&via=CameroonTribune`,
    },
    {
      name: "LinkedIn",
      icon: Linkedin,
      color: "#0A66C2",
      hoverColor: "#084E96",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}&title=${encodedFullTitle}&summary=${encodedDesc}`,
    },
    {
      name: "WhatsApp",
      icon: MessageCircle,
      color: "#25D366",
      hoverColor: "#1DA851",
      href: `https://wa.me/?text=${encodedFullTitle}%0A${encodedUrl}`,
    },
    {
      name: "Telegram",
      icon: Send,
      color: "#0088CC",
      hoverColor: "#006DA3",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedFullTitle}`,
    },
    {
      name: "Email",
      icon: Mail,
      color: "#475467",
      hoverColor: "#344054",
      href: `mailto:?subject=${encodedFullTitle}&body=${encodedDesc}%0A%0A📰 Lire%20l%27article%20complet%20:%20${encodedUrl}`,
    },
  ];

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const textArea = document.createElement("textarea");
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const openShareWindow = (href: string, name: string) => {
    if (name === "Email") {
      window.location.href = href;
      return;
    }
    window.open(href, `share-${name}`, "width=600,height=400,scrollbars=yes,resizable=yes");
  };

  // ═══ VARIANTE FLOATING (sticky latéral) ═══
  if (variant === "floating") {
    return (
      <div className={`fixed left-4 top-1/2 -translate-y-1/2 z-40 hidden xl:flex flex-col gap-2 ${className}`}>
        <p className="text-[10px] font-bold text-[#667085] uppercase tracking-widest text-center mb-1">Partager</p>
        {networks.map(({ name, icon: Icon, color, href }) => (
          <button
            key={name}
            onClick={() => openShareWindow(href, name)}
            title={`Partager sur ${name}`}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white shadow-md hover:shadow-lg transition-all hover:scale-110"
            style={{ backgroundColor: color }}
          >
            <Icon className="w-4 h-4" />
          </button>
        ))}
        <button
          onClick={handleCopyLink}
          title="Copier le lien"
          className={`w-10 h-10 rounded-lg flex items-center justify-center shadow-md hover:shadow-lg transition-all hover:scale-110 ${
            copied ? "bg-[#0A8A43] text-white" : "bg-white text-[#475467] border border-gray-200"
          }`}
        >
          {copied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
        </button>
      </div>
    );
  }

  // ═══ VARIANTE COMPACT (icônes seules, petites) ═══
  if (variant === "compact") {
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        {networks.slice(0, 4).map(({ name, icon: Icon, color, href }) => (
          <button
            key={name}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openShareWindow(href, name);
            }}
            title={`Partager sur ${name}`}
            className="w-7 h-7 rounded flex items-center justify-center text-white hover:opacity-80 transition-opacity"
            style={{ backgroundColor: color }}
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        ))}
      </div>
    );
  }

  // ═══ VARIANTE INLINE (barre horizontale par défaut) ═══
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {showLabel && (
        <span className="text-xs font-bold text-[#1D2939] uppercase tracking-wider mr-1">Partager</span>
      )}
      {networks.map(({ name, icon: Icon, color, href }) => (
        <button
          key={name}
          onClick={() => openShareWindow(href, name)}
          title={`Partager sur ${name}`}
          className="flex items-center gap-1.5 px-3 py-2 rounded text-white text-xs font-bold hover:opacity-90 transition-opacity shadow-sm hover:shadow-md"
          style={{ backgroundColor: color }}
        >
          <Icon className="w-3.5 h-3.5" />
          {showLabel && <span className="hidden sm:inline">{name}</span>}
        </button>
      ))}
      <button
        onClick={handleCopyLink}
        className={`flex items-center gap-1.5 px-3 py-2 rounded text-xs font-bold transition-colors shadow-sm hover:shadow-md ${
          copied
            ? "bg-[#0A8A43] text-white"
            : "bg-gray-100 text-[#475467] hover:bg-gray-200"
        }`}
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
        <span className="hidden sm:inline">{copied ? "Copié !" : "Copier"}</span>
      </button>
    </div>
  );
}
