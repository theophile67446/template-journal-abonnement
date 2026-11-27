import { type ReactNode } from "react";

interface SopecamSectionProps {
  id?: string;
  title: string;
  titleId?: string;
  children: ReactNode;
  className?: string;
  highlight?: boolean;
}

/**
 * Conteneur section — h2 uppercase + bordure basse + espacement min 32px (Annexe D).
 * highlight=true : bordure gauche vert CT + fond teinté pour la zone de conversion n°1.
 */
export default function SopecamSection({
  id,
  title,
  titleId,
  children,
  className = "",
  highlight = false,
}: SopecamSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className={[
        "scroll-mt-6 pt-10 md:pt-14",
        highlight
          ? "rounded-xl border-l-4 border-[#066833] bg-[#f0fff4]/50 px-5 py-7 shadow-sm"
          : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <h2
        id={titleId}
        className="mb-6 border-b border-gray-200 pb-3 text-xl font-bold uppercase tracking-wide text-[#1D2939] md:text-2xl"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
