"use client";

import * as React from "react";
import { ResponsiveContainer } from "recharts";
import { cn } from "@/lib/utils";

type MeasuredChartProps = {
  children: React.ComponentProps<typeof ResponsiveContainer>["children"];
  className?: string;
  /** Hauteur minimale du conteneur (px) tant que le parent n'a pas de taille. */
  minHeight?: number;
};

/**
 * Évite l'avertissement Recharts width(-1)/height(-1) en ne montant le graphique
 * que lorsque le conteneur a une taille mesurable.
 */
export function MeasuredChart({ children, className, minHeight = 200 }: MeasuredChartProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [size, setSize] = React.useState<{ width: number; height: number } | null>(null);

  React.useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const measure = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (width > 0 && height > 0) {
        setSize({ width, height });
      }
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={cn("w-full min-w-0", className)}
      style={{ minHeight }}
    >
      {size ? (
        <ResponsiveContainer width={size.width} height={size.height} debounce={50}>
          {children}
        </ResponsiveContainer>
      ) : null}
    </div>
  );
}
