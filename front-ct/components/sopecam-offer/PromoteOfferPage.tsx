"use client";

import { useCallback, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import PromoteHero from "@/components/sopecam-offer/PromoteHero";
import SopecamSection from "@/components/sopecam-offer/SopecamSection";
import SopecamStatsGrid from "@/components/sopecam-offer/SopecamStatsGrid";
import SopecamBulletList from "@/components/sopecam-offer/SopecamBulletList";
import SopecamPricingTable from "@/components/sopecam-offer/SopecamPricingTable";
import SopecamContactBlock from "@/components/sopecam-offer/SopecamContactBlock";
import PromoteStickyBar from "@/components/sopecam-offer/PromoteStickyBar";
import PromoteLeadModal from "@/components/sopecam-offer/PromoteLeadModal";
import {
  SOPECAM_PRESENTATION,
  SOPECAM_PRESS_PRODUCTS,
  SOPECAM_DIGITAL_STATS,
  SOPECAM_DIGITAL_STATS_INTRO,
  SOPECAM_PRESTATIONS,
  SOPECAM_PUB_META_TABLE,
  SOPECAM_ABO_TABLE,
  SOPECAM_PRODUCTS,
  getProductsByCategory,
  type SopecamProduct,
} from "@/lib/sopecam-offer/content";

// ---------------------------------------------------------------------------
// Mappings produits ↔ lignes tableau (ordre strict = ordre des rows)
// ---------------------------------------------------------------------------

const PUB_META_ROW_PRODUCTS: (SopecamProduct | null)[] = [
  SOPECAM_PRODUCTS.find((p) => p.code === "PUB-BANDEAU-COUV-CT") ?? null,
  SOPECAM_PRODUCTS.find((p) => p.code === "PUB-VISUEL-SIMPLE-CT") ?? null,
  SOPECAM_PRODUCTS.find((p) => p.code === "PUB-VISUEL-EPINGlé-CT") ?? null,
  SOPECAM_PRODUCTS.find((p) => p.code === "PUB-VISUEL-LIEN-EPINGlé-CT") ?? null,
  SOPECAM_PRODUCTS.find((p) => p.code === "PUB-VIDEO-SIMPLE-CT") ?? null,
  SOPECAM_PRODUCTS.find((p) => p.code === "PUB-VIDEO-EPINGLÉE-CT") ?? null,
  SOPECAM_PRODUCTS.find((p) => p.code === "PUB-OFFRES-SPECIALES") ?? null,
  SOPECAM_PRODUCTS.find((p) => p.code === "PUB-BANDEAU-HABILLAGE-CT") ?? null,
  SOPECAM_PRODUCTS.find((p) => p.code === "PUB-PUBLI-REPORTAGE-CT") ?? null,
];

// Mapping [rowIdx][colIdx] → productCode pour le tableau abonnement
const ABO_PRODUCT_MAP: (string | null)[][] = [
  ["ABO-NYANGA-UNE",     "ABO-PACK3T-UNE",    "ABO-PACK2M-UNE",    "ABO-PREMIUM-UNE"],
  ["ABO-NYANGA-MENSUEL", null,                  null,                  null],
  ["ABO-NYANGA-TRIM",    "ABO-PACK3T-TRIM",   "ABO-PACK2M-TRIM",   null],
  ["ABO-NYANGA-6M",      "ABO-PACK3T-6M",     "ABO-PACK2M-6M",     "ABO-PREMIUM-6M"],
  ["ABO-NYANGA-ANNUEL",  "ABO-PACK3T-ANNUEL", "ABO-PACK2M-ANNUEL", "ABO-PREMIUM-ANNUEL"],
];

const PRESTATION_PRODUCTS = getProductsByCategory("prestation");
const PRODUCT_BY_CODE = new Map(SOPECAM_PRODUCTS.map((p) => [p.code, p]));

// ---------------------------------------------------------------------------
// Composant principal
// ---------------------------------------------------------------------------

export default function PromoteOfferPage() {
  const [selectedProduct, setSelectedProduct] = useState<SopecamProduct | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const handleSelectProduct = useCallback((product: SopecamProduct) => {
    setSelectedProduct(product);
    setModalOpen(true);
  }, []);

  const handleOpenModal = useCallback(() => {
    setModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    // On conserve le produit sélectionné pour la sticky bar
  }, []);

  const handleChangeOffer = useCallback(() => {
    // Ferme la modal, efface la sélection — scroll position conservée
    setModalOpen(false);
    setSelectedProduct(null);
  }, []);

  const handleDismissBar = useCallback(() => {
    setSelectedProduct(null);
    setModalOpen(false);
  }, []);

  return (
    <>
      {/* pb-28 : espace pour la sticky bar quand un produit est sélectionné */}
      <main className={selectedProduct ? "pb-28" : "pb-12"}>
        <PromoteHero />

        <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-6">

          {/* 1 — PRÉSENTATION */}
          <SopecamSection
            id="presentation"
            title={SOPECAM_PRESENTATION.title}
            titleId="sopecam-presentation-title"
          >
            {SOPECAM_PRESENTATION.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 32)} className="leading-relaxed text-[#475467]">
                {paragraph}
              </p>
            ))}
          </SopecamSection>

          {/* 2 — NOS PRODUITS PRESSE */}
          <SopecamSection
            id="produits-presse"
            title="Nos produits presse"
            titleId="sopecam-presse-title"
          >
            <SopecamBulletList items={SOPECAM_PRESS_PRODUCTS} />
          </SopecamSection>

          {/* 3 — NOTRE PRÉSENCE DIGITALE EN CHIFFRES */}
          <SopecamSection
            id="presence-digitale"
            title="Notre présence digitale en chiffres"
            titleId="sopecam-stats-title"
          >
            <SopecamStatsGrid
              intro={SOPECAM_DIGITAL_STATS_INTRO}
              stats={SOPECAM_DIGITAL_STATS}
            />
          </SopecamSection>

          {/* 4 — NOS PRESTATIONS */}
          <SopecamSection
            id="prestations"
            title="Nos prestations"
            titleId="sopecam-prestations-title"
          >
            <SopecamBulletList
              items={SOPECAM_PRESTATIONS}
              products={PRESTATION_PRODUCTS}
              onSelectProduct={handleSelectProduct}
              clickable
            />
          </SopecamSection>

          {/* 5 — GRILLE TARIFAIRE PUBLICITAIRE META */}
          <SopecamSection
            id="grille-pub-meta"
            title="Grille tarifaire publicitaire Meta"
            titleId="sopecam-pub-meta-title"
          >
            <p className="mb-4 text-sm leading-relaxed text-[#475467]">
              Tarifs en Francs CFA HT. Frais techniques applicables si la création du contenu est assurée par la SOPECAM.
            </p>
            <SopecamPricingTable
              table={SOPECAM_PUB_META_TABLE}
              rowProducts={PUB_META_ROW_PRODUCTS}
              ctaLabel="Demander cette offre"
              onSelectProduct={handleSelectProduct}
              selectedProduct={selectedProduct}
            />
            <p className="mt-2 flex items-center gap-1 text-xs text-gray-400 sm:hidden" aria-hidden="true">
              <span>←</span>
              <span>Faites glisser pour voir tout le tableau</span>
            </p>
          </SopecamSection>

          {/* 6 — TARIFAIRE ABONNEMENT NUMÉRIQUE — zone de conversion n°1 */}
          <SopecamSection
            id="tarifaire-abonnement"
            title="Tarifaire abonnement numérique"
            titleId="sopecam-abo-title"
            highlight
          >
            <p className="mb-5 text-sm font-medium text-[#066833]">
              Choisissez votre formule et cliquez sur Souscrire
            </p>
            <SopecamAboTable
              selectedProduct={selectedProduct}
              onSelectProduct={handleSelectProduct}
            />
          </SopecamSection>

          {/* 7 — CONTACT */}
          <section className="scroll-mt-8 pt-12 pb-8" aria-label="Contact SOPECAM">
            <SopecamContactBlock />
          </section>

        </div>
      </main>

      {/* Sticky bar — visible dès qu'un produit est sélectionné */}
      <PromoteStickyBar
        product={selectedProduct}
        onFinalize={handleOpenModal}
        onDismiss={handleDismissBar}
      />

      {/* Modal formulaire */}
      <PromoteLeadModal
        product={modalOpen ? selectedProduct : null}
        onClose={handleCloseModal}
        onChangeOffer={handleChangeOffer}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Tableau abonnement multi-colonnes — bouton Souscrire par cellule produit
// ---------------------------------------------------------------------------

function SopecamAboTable({
  selectedProduct,
  onSelectProduct,
}: {
  selectedProduct: SopecamProduct | null;
  onSelectProduct: (p: SopecamProduct) => void;
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-[#066833]/30">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead>
          <tr>
            <th
              scope="col"
              className="bg-[#e0e0e0] px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-[#1D2939] whitespace-nowrap"
            >
              QUANTITÉ / PÉRIODE
            </th>
            {SOPECAM_ABO_TABLE.headers.slice(1).map((header) => (
              <th
                key={header}
                scope="col"
                className="bg-[#e0e0e0] px-3 py-2.5 text-center text-xs font-bold uppercase tracking-wide text-[#1D2939] whitespace-nowrap"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {SOPECAM_ABO_TABLE.rows.map((row, rowIdx) => {
            // La ligne est considérée "active" si au moins une cellule est sélectionnée
            const rowCodes = ABO_PRODUCT_MAP[rowIdx] ?? [];
            const rowIsSelected = rowCodes.some(
              (code) => code && selectedProduct?.code === code
            );

            return (
              <tr
                key={rowIdx}
                className={[
                  "transition-colors",
                  rowIsSelected
                    ? "bg-[#f0fff4] ring-2 ring-inset ring-[#066833]"
                    : "hover:bg-[#f0fff4]",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {/* Colonne période */}
                <td className="px-3 py-3 font-medium text-[#1D2939] whitespace-nowrap">
                  {row[0]}
                </td>

                {/* Colonnes produits */}
                {row.slice(1).map((cell, colIdx) => {
                  const code = ABO_PRODUCT_MAP[rowIdx]?.[colIdx] ?? null;
                  const product = code ? PRODUCT_BY_CODE.get(code) ?? null : null;
                  const isEmpty = cell === "" || cell === null;
                  const isCellSelected =
                    !!product && selectedProduct?.code === product.code;

                  return (
                    <td key={colIdx} className="px-3 py-3 text-center">
                      {isEmpty || !product ? (
                        <span className="text-gray-300">—</span>
                      ) : isCellSelected ? (
                        <div className="flex flex-col items-center gap-1.5">
                          <span className="tabular-nums font-semibold text-[#1D2939]">
                            {cell}&nbsp;FCFA HT
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#066833]/10 px-2.5 py-1 text-xs font-semibold text-[#066833]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Sélectionné
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <span className="tabular-nums font-semibold text-[#1D2939]">
                            {cell}&nbsp;FCFA HT
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className="min-h-[36px] rounded-md bg-[#066833] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#0A8A43] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833] whitespace-nowrap"
                          >
                            Souscrire
                          </button>
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
