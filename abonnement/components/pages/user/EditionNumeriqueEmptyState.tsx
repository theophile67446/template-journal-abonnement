"use client";

import type { LucideIcon } from "lucide-react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCtBaseUrl } from "@/lib/ct-links";

type EditionNumeriqueEmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export default function EditionNumeriqueEmptyState({
  icon: Icon,
  title,
  description,
}: EditionNumeriqueEmptyStateProps) {
  return (
    <Card className="border-dashed border-border/80">
      <CardContent className="flex flex-col items-center px-6 py-14 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-ct-green/10 text-ct-green">
          <Icon className="h-7 w-7" />
        </div>
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{description}</p>
        <Button asChild className="mt-6 gap-2 bg-ct-green hover:bg-ct-green/90">
          <a href={getCtBaseUrl()} target="_blank" rel="noopener noreferrer">
            Parcourir Cameroon Tribune
            <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
