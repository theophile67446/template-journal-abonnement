import { CheckCircle2 } from "lucide-react";
import { type SopecamProduct } from "@/lib/sopecam-offer/content";

interface SopecamBulletListProps {
  items: string[];
  products?: SopecamProduct[];
  onSelectProduct?: (product: SopecamProduct) => void;
  clickable?: boolean;
}

/**
 * Liste à puces — informative (presse) ou cartes cliquables avec CTA (prestations).
 */
export default function SopecamBulletList({
  items,
  products,
  onSelectProduct,
  clickable = false,
}: SopecamBulletListProps) {
  if (!clickable || !products || !onSelectProduct) {
    return (
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5 text-[#475467]">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[#066833]"
              aria-hidden="true"
            />
            <span className="leading-relaxed">{item}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {items.map((item, i) => {
        const product = products[i];
        return (
          <div
            key={item}
            className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-4 shadow-sm transition-shadow duration-150 hover:shadow-md"
          >
            <div className="flex min-w-0 items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#066833]"
                aria-hidden="true"
              />
              <span className="text-sm leading-relaxed text-[#475467]">{item}</span>
            </div>
            {product && (
              <button
                type="button"
                onClick={() => onSelectProduct(product)}
                className="ml-2 min-h-[36px] shrink-0 rounded-md bg-[#066833] px-3 py-1.5 text-xs font-semibold text-white transition-all duration-150 hover:bg-[#0A8A43] active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#066833]"
              >
                Demander
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
