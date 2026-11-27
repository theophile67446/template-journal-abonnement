"use client";

import { ShoppingBag, X } from "lucide-react";
import { type SopecamProduct } from "@/lib/sopecam-offer/content";

interface PromoteStickyBarProps {
  product: SopecamProduct | null;
  onFinalize: () => void;
  onDismiss: () => void;
}

/**
 * Barre sticky bas d'écran — apparaît dès qu'un produit est sélectionné.
 * pb-safe pour respecter le notch iOS. Ne masque pas le bouton submit du modal
 * (le modal lui-même est fixed z-50, au-dessus du z-40 de la sticky bar).
 */
export default function PromoteStickyBar({
  product,
  onFinalize,
  onDismiss,
}: PromoteStickyBarProps) {
  if (!product) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Offre sélectionnée : ${product.label}`}
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#066833]/20 bg-white/95 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-sm"
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-[900px] items-center gap-3 px-4 py-3 sm:px-6">
        <ShoppingBag
          className="h-5 w-5 shrink-0 text-[#066833]"
          aria-hidden="true"
        />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#1D2939]">
            {product.label}
          </p>
          <p className="text-xs text-[#475467]">{product.priceLabel}</p>
        </div>

        <button
          type="button"
          onClick={onFinalize}
          className="shrink-0 rounded-lg bg-[#066833] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-[#0A8A43] hover:shadow-md active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833]"
        >
          Finaliser ma demande
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Annuler la sélection"
          className="shrink-0 rounded-lg p-2 text-[#667085] transition-all duration-150 hover:bg-gray-100 hover:text-[#1D2939] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
