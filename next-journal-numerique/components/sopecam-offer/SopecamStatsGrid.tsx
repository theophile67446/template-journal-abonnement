interface StatItem {
  value: string;
  label: string;
}

interface SopecamStatsGridProps {
  intro?: string;
  stats: StatItem[];
}

/**
 * Grille chiffres clés — cartes #f5f5f5, valeurs en gras tabular-nums (Annexe D).
 */
export default function SopecamStatsGrid({ intro, stats }: SopecamStatsGridProps) {
  return (
    <div>
      {intro && (
        <p className="mb-6 leading-relaxed text-[#475467]">{intro}</p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.value}
            className="rounded-xl bg-[#f5f5f5] px-5 py-5 transition-shadow duration-150 hover:shadow-md"
          >
            <div className="text-2xl font-bold tabular-nums text-[#066833]">
              {stat.value}
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#475467]">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
