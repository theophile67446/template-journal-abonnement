"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bookmark,
  ExternalLink,
  FileText,
  Newspaper,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCtBaseUrl } from "@/lib/ct-links";
import type { Edition } from "@/lib/data";
import type { HubPillarState } from "@/lib/subscriber-hub";

const toneClasses: Record<HubPillarState["statusTone"], string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  muted: "border-border bg-secondary/40 text-muted-foreground",
};

type DashboardHubPillarsProps = {
  pillars: HubPillarState[];
  favoritesCount: number;
  latestEdition: Edition | null;
  canOpenEdition: boolean;
  onReadEdition: (editionId: string) => void;
  isOrganization: boolean;
};

export default function DashboardHubPillars({
  pillars,
  favoritesCount,
  latestEdition,
  canOpenEdition,
  onReadEdition,
  isOrganization,
}: DashboardHubPillarsProps) {
  const router = useRouter();
  const ctUrl = getCtBaseUrl();
  const digital = pillars.find((p) => p.key === "digital");
  const pdf = pillars.find((p) => p.key === "pdf");

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05, duration: 0.45 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-foreground">Vos accès</h3>
          <p className="text-sm text-muted-foreground">
            {isOrganization
              ? "Édition numérique (articles CT) et journal PDF — licence organisation."
              : "Édition numérique (articles CT) et journal PDF depuis un seul espace."}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {digital ? (
          <Card className="border-border/70 overflow-hidden">
            <CardContent className="flex h-full flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50">
                    <Sparkles className="h-5 w-5 text-violet-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground">{digital.title}</h4>
                    <p className="text-xs text-muted-foreground">Articles premium sur CT</p>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${toneClasses[digital.statusTone]}`}
                >
                  {digital.statusLabel}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">{digital.description}</p>

              <div className="mt-auto flex flex-wrap gap-2">
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  disabled={!digital.active}
                >
                  <a href={ctUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Ouvrir le site CT
                  </a>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => router.push("/espace-abonne/edition-numerique/favoris")}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  Favoris{favoritesCount > 0 ? ` (${favoritesCount})` : ""}
                </Button>
                {digital.upsell ? (
                  <Button
                    size="sm"
                    className="gap-1.5 bg-ct-green text-white hover:bg-ct-green-light"
                    onClick={() => router.push(digital.upsell!.href)}
                  >
                    {digital.upsell.label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ) : null}

        {pdf ? (
          <Card className="border-border/70 overflow-hidden">
            <CardContent className="flex h-full flex-col gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50">
                    <Newspaper className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-foreground">{pdf.title}</h4>
                    <p className="text-xs text-muted-foreground">Kiosque & archives PDF</p>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${toneClasses[pdf.statusTone]}`}
                >
                  {pdf.statusLabel}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">{pdf.description}</p>

              {latestEdition ? (
                <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary/30 p-3">
                  <img
                    src={latestEdition.cover}
                    alt={latestEdition.title}
                    className="h-16 w-12 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {latestEdition.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{latestEdition.date}</p>
                  </div>
                </div>
              ) : null}

              <div className="mt-auto flex flex-wrap gap-2">
                {latestEdition && pdf.active && canOpenEdition ? (
                  <Button
                    size="sm"
                    className="gap-1.5 bg-ct-green text-white hover:bg-ct-green-light"
                    onClick={() => onReadEdition(latestEdition.id)}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Lire la dernière édition
                  </Button>
                ) : null}
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => router.push("/espace-abonne/kiosque")}
                >
                  <Newspaper className="h-3.5 w-3.5" />
                  Ouvrir le kiosque
                </Button>
                {pdf.upsell ? (
                  <Button
                    size="sm"
                    className="gap-1.5 bg-ct-green text-white hover:bg-ct-green-light"
                    onClick={() => router.push(pdf.upsell!.href)}
                  >
                    {pdf.upsell.label}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <p className="text-xs text-muted-foreground">
        Gérer le détail de votre formule sur{" "}
        <Link href="/espace-abonne/abonnement" className="font-semibold text-ct-green hover:underline">
          Mon abonnement
        </Link>
        .
      </p>
    </motion.div>
  );
}
