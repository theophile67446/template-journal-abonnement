"use client";

import { useEffect, useRef } from "react";
import { Lock, RefreshCw, ShieldCheck, X } from "lucide-react";
import { type SopecamProduct } from "@/lib/sopecam-offer/content";
import PromoteLeadForm from "@/components/sopecam-offer/PromoteLeadForm";

interface PromoteLeadModalProps {
  product: SopecamProduct | null;
  onClose: () => void;
  onChangeOffer: () => void;
}

/**
 * Modal de souscription — s'ouvre immédiatement au clic CTA.
 * Header : récap produit + « Changer d'offre » + fermer.
 * Body : micro-copy conversion + PromoteLeadForm.
 * Focus trap + fermeture Escape + scroll lock body.
 *
 * UX succès : PromoteLeadForm affiche son écran succès inline.
 * Le bouton « Fermer » de l'écran succès appelle onClose()
 * — le produit sélectionné est conservé dans le parent (choix UX : l'utilisateur
 * peut vouloir consulter à nouveau l'offre après envoi).
 */
export default function PromoteLeadModal({
  product,
  onClose,
  onChangeOffer,
}: PromoteLeadModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Focus sur le bouton fermer à l'ouverture
  useEffect(() => {
    if (product) {
      closeButtonRef.current?.focus();
    }
  }, [product]);

  // Fermeture Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  // Scroll lock body
  useEffect(() => {
    if (product) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [product]);

  if (!product) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
    >
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panneau */}
      <div className="relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">

        {/* Header */}
        <div className="flex shrink-0 items-start gap-3 border-b border-gray-100 px-5 py-4">
          <div className="min-w-0 flex-1">
            <p
              id="modal-title"
              className="text-base font-bold leading-snug text-[#1D2939]"
            >
              Finaliser votre demande de souscription
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#f0fff4] px-3 py-1 text-xs font-semibold text-[#066833] ring-1 ring-[#066833]/30">
                {product.label}
              </span>
              <span className="text-xs font-medium text-[#475467]">
                {product.priceLabel}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onChangeOffer}
              title="Changer d'offre"
              className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#475467] transition-colors hover:bg-gray-100 hover:text-[#066833]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Changer d&apos;offre</span>
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Fermer la fenêtre"
              className="rounded-md p-1.5 text-[#667085] transition-colors hover:bg-gray-100 hover:text-[#1D2939]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body scrollable */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {/* Micro-copy rassurance */}
          <div className="mb-5 space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#475467]">
              <ShieldCheck
                className="h-4 w-4 shrink-0 text-[#066833]"
                aria-hidden="true"
              />
              <span>
                Sans paiement en ligne — un conseiller SOPECAM vous recontacte.
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#475467]">
              <Lock
                className="h-4 w-4 shrink-0 text-[#066833]"
                aria-hidden="true"
              />
              <span>Données transmises de façon sécurisée.</span>
            </div>
          </div>

          <PromoteLeadForm product={product} onSuccess={onClose} />
        </div>
      </div>
    </div>
  );
}
