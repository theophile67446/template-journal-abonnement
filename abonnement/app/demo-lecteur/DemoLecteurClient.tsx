"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { ASSETS } from "@/lib/data";
import { Button } from "@/components/ui/button";
import PDFReaderDemo from "@/components/pages/public/PDFReaderDemo";
import type { DemoEditionPayload } from "@/lib/demo-edition-types";
import { prefetchDemoPdfHeadTail } from "@/lib/demo-pdf-prefetch";
import { toDemoPdfStreamUrl } from "@/lib/demo-pdf-url";
import "@/lib/pdfjs-client";

type DemoLecteurClientProps = {
  initialEdition?: DemoEditionPayload | null;
};

export default function DemoLecteurClient({
  initialEdition = null,
}: DemoLecteurClientProps) {
  const [edition, setEdition] = useState<DemoEditionPayload | null>(
    initialEdition
  );
  const [loading, setLoading] = useState(!initialEdition);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    const url = initialEdition
      ? toDemoPdfStreamUrl(initialEdition.pdfUrl)
      : "";
    if (url.startsWith("/uploads/")) {
      prefetchDemoPdfHeadTail(url);
    }
  }, [initialEdition]);

  useEffect(() => {
    if (initialEdition) return;

    fetch("/api/demo/edition", { credentials: "omit" })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Impossible de charger l'édition démo.");
        }
        return res.json();
      })
      .then((data: { edition: DemoEditionPayload }) => {
        setEdition(data.edition);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Erreur inattendue.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [initialEdition]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background">
        <img
          src={ASSETS.logo}
          alt="SOPECAM"
          className="h-12 w-auto object-contain"
        />
        <div className="flex items-center gap-3 text-muted-foreground">
          <LoaderCircle className="h-6 w-6 animate-spin" />
          <span className="text-base">Chargement du lecteur démo...</span>
        </div>
      </div>
    );
  }

  if (error || !edition) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center">
        <img
          src={ASSETS.logo}
          alt="SOPECAM"
          className="h-12 w-auto object-contain"
        />
        <p className="max-w-md text-muted-foreground">
          {error || "Aucune édition démo n'est disponible pour le moment."}
        </p>
        <Button asChild>
          <a
            href="https://offresopecam.online"
            target="_blank"
            rel="noopener noreferrer"
          >
            Voir les offres
          </a>
        </Button>
      </div>
    );
  }

  return (
    <PDFReaderDemo
      editionId={edition.id}
    />
  );
}
