"use client";

import { useState } from "react";
import { Bookmark, Check } from "lucide-react";
import { useFavorites, FavoriteArticle } from "@/hooks/useFavorites";

/**
 * COMPOSANT FAVORITEBUTTON — Bouton réutilisable pour sauvegarder un article
 * 
 * Variantes :
 * - "icon" : Icône seule (pour les cartes compactes)
 * - "badge" : Icône + texte court (pour les cartes moyennes)
 * - "full" : Icône + texte complet (pour les articles)
 * - "overlay" : Icône sur fond semi-transparent (pour les images)
 * 
 * Animations :
 * - Pulse au clic
 * - Transition de couleur fluide
 * - Feedback visuel immédiat
 */

interface FavoriteButtonProps {
  article: FavoriteArticle;
  variant?: "icon" | "badge" | "full" | "overlay";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export default function FavoriteButton({
  article,
  variant = "icon",
  size = "md",
  className = "",
}: FavoriteButtonProps) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [animating, setAnimating] = useState(false);
  const saved = isFavorite(article.id);

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setAnimating(true);
    toggleFavorite(article);
    setTimeout(() => setAnimating(false), 400);
  };

  // Tailles
  const iconSize = size === "sm" ? "w-3.5 h-3.5" : size === "lg" ? "w-5 h-5" : "w-4 h-4";
  const padding = size === "sm" ? "p-1" : size === "lg" ? "p-2.5" : "p-1.5";
  const textSize = size === "sm" ? "text-[10px]" : size === "lg" ? "text-sm" : "text-xs";

  // Animation
  const pulseClass = animating ? "scale-125" : "scale-100";

  if (variant === "overlay") {
    return (
      <button
        onClick={handleClick}
        className={`${padding} rounded-full backdrop-blur-sm transition-all duration-300 ${pulseClass} ${
          saved
            ? "bg-[#E8C21A]/90 text-[#1D2939] shadow-lg"
            : "bg-black/30 text-white hover:bg-black/50"
        } ${className}`}
        title={saved ? "Retirer des favoris" : "Ajouter aux favoris"}
        aria-label={saved ? "Retirer des favoris" : "Ajouter aux favoris"}
      >
        <Bookmark className={`${iconSize} ${saved ? "fill-current" : ""}`} />
      </button>
    );
  }

  if (variant === "badge") {
    return (
      <button
        onClick={handleClick}
        className={`inline-flex items-center gap-1 ${padding} px-2 rounded-md transition-all duration-300 ${pulseClass} ${textSize} font-bold ${
          saved
            ? "bg-[#E8C21A]/15 text-[#B8960A]"
            : "bg-gray-100 text-[#667085] hover:bg-[#E8C21A]/10 hover:text-[#B8960A]"
        } ${className}`}
        title={saved ? "Retirer des favoris" : "Ajouter aux favoris"}
      >
        <Bookmark className={`${iconSize} ${saved ? "fill-current" : ""}`} />
        {saved ? "Sauvé" : "Sauver"}
      </button>
    );
  }

  if (variant === "full") {
    return (
      <button
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 ${padding} px-3 rounded-lg transition-all duration-300 ${pulseClass} ${textSize} font-bold ${
          saved
            ? "bg-[#E8C21A]/15 text-[#B8960A] border border-[#E8C21A]/30"
            : "bg-gray-50 text-[#475467] hover:bg-[#E8C21A]/10 hover:text-[#B8960A] border border-gray-200"
        } ${className}`}
        title={saved ? "Retirer des favoris" : "Ajouter aux favoris"}
      >
        {saved ? (
          <>
            <Check className={iconSize} />
            Sauvegardé
          </>
        ) : (
          <>
            <Bookmark className={iconSize} />
            Sauvegarder
          </>
        )}
      </button>
    );
  }

  // Variant "icon" (default)
  return (
    <button
      onClick={handleClick}
      className={`${padding} rounded-md transition-all duration-300 ${pulseClass} ${
        saved
          ? "text-[#E8C21A]"
          : "text-[#98A2B3] hover:text-[#E8C21A]"
      } ${className}`}
      title={saved ? "Retirer des favoris" : "Ajouter aux favoris"}
      aria-label={saved ? "Retirer des favoris" : "Ajouter aux favoris"}
    >
      <Bookmark className={`${iconSize} ${saved ? "fill-current" : ""}`} />
    </button>
  );
}
