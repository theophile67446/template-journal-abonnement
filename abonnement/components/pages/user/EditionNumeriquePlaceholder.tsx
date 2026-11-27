"use client";

import { ExternalLink, SlidersHorizontal, type LucideIcon } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useCTUrl } from "@/lib/use-ct-url";

type PlaceholderIconName = "sliders";

const PLACEHOLDER_ICONS: Record<PlaceholderIconName, LucideIcon> = {
  sliders: SlidersHorizontal,
};

type EditionNumeriquePlaceholderProps = {
  title: string;
  description: string;
  iconName: PlaceholderIconName;
};

/**
 * Empty state Phase 4.2 — en attente de persistance compte (Phase 5).
 */
export default function EditionNumeriquePlaceholder({
  title,
  description,
  iconName,
}: EditionNumeriquePlaceholderProps) {
  const Icon = PLACEHOLDER_ICONS[iconName];
  const ctUrl = useCTUrl();

  return (
    <div className="mx-auto max-w-2xl">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-border/60">
          <CardContent className="flex flex-col items-center px-6 py-14 text-center sm:px-10">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-ct-green/10 text-ct-green">
              <Icon className="h-7 w-7" />
            </div>
            <h1 className="text-xl font-bold text-foreground">{title}</h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
            <p className="mt-4 rounded-full border border-amber-200 bg-amber-50 px-4 py-1.5 text-xs font-semibold text-amber-800">
              Bientôt synchronisé avec votre compte
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Vos favoris et votre historique seront partagés entre le site CT et cet
              espace (Phase 5).
            </p>
            <Button asChild className="mt-8 gap-2 bg-ct-green hover:bg-ct-green/90">
              <a href={ctUrl} target="_blank" rel="noopener noreferrer">
                Lire sur Cameroon Tribune
                <ExternalLink className="h-4 w-4" />
              </a>
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
