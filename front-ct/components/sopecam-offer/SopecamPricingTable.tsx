import { CheckCircle2 } from "lucide-react";
import { type SopecamTable, type SopecamProduct } from "@/lib/sopecam-offer/content";

interface SopecamPricingTableProps {
  table: SopecamTable;
  rowProducts?: (SopecamProduct | null)[];
  ctaLabel?: string;
  onSelectProduct?: (product: SopecamProduct) => void;
  selectedProduct?: SopecamProduct | null;
  highlightColIndex?: number;
}

/**
 * Tableau tarifaire — padding px-3 py-2.5, overflow mobile, ligne sélectionnée ring vert.
 */
export default function SopecamPricingTable({
  table,
  rowProducts,
  ctaLabel = "Demander cette offre",
  onSelectProduct,
  selectedProduct,
  highlightColIndex,
}: SopecamPricingTableProps) {
  const hasCta = !!rowProducts && !!onSelectProduct;

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead>
          <tr>
            {table.headers.map((header, i) => (
              <th
                key={header}
                scope="col"
                className={[
                  "bg-[#e0e0e0] px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-[#1D2939] whitespace-nowrap",
                  highlightColIndex === i ? "bg-[#c8ecd4]" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {header}
              </th>
            ))}
            {hasCta && (
              <th
                scope="col"
                className="bg-[#e0e0e0] px-3 py-2.5 text-left text-xs font-bold uppercase tracking-wide text-[#1D2939]"
              >
                ACTION
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {table.rows.map((row, rowIdx) => {
            const product = rowProducts?.[rowIdx] ?? null;
            const isSelected =
              !!selectedProduct && !!product && selectedProduct.code === product.code;

            return (
              <tr
                key={rowIdx}
                className={[
                  "transition-colors duration-100",
                  isSelected
                    ? "bg-[#f0fff4] ring-2 ring-inset ring-[#066833]"
                    : "hover:bg-[#f0fff4]",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {row.map((cell, colIdx) => {
                  const isFirst = colIdx === 0;
                  const isEmpty = cell === "";
                  return (
                    <td
                      key={colIdx}
                      className={[
                        "px-3 py-2.5 text-[#475467]",
                        isFirst ? "font-medium text-[#1D2939]" : "text-right tabular-nums",
                        isEmpty ? "text-gray-300" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {isEmpty ? "—" : cell}
                    </td>
                  );
                })}
                {hasCta && (
                  <td className="px-3 py-2.5">
                    {product ? (
                      isSelected ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#066833]/10 px-2.5 py-1 text-xs font-semibold text-[#066833]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Sélectionné
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectProduct!(product)}
                          className="min-h-[44px] rounded-lg bg-[#066833] px-3 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#0A8A43] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833] whitespace-nowrap"
                        >
                          {ctaLabel}
                        </button>
                      )
                    ) : (
                      <span className="text-xs text-gray-400">—</span>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>

      {table.footnote && (
        <p className="border-t border-gray-200 bg-gray-50 px-4 py-3 text-xs leading-relaxed text-[#667085]">
          {table.footnote}
        </p>
      )}
    </div>
  );
}
