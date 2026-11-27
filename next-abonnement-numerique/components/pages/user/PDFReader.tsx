"use client";

import { useEffect, useState } from "react";
import { ImageDocumentReader, detectReaderVariant, type ReaderVariantKey } from "@/packages/image-document-reader/client/ImageDocumentReader";
import { useApp } from "@/contexts/AppContext";

interface PdfReaderProps {
  forcedEditionId?: string;
  initialVariant?: ReaderVariantKey;
}

interface EditionMeta {
  title: string;
  subtitle: string;
  totalPages: number;
  type: string;
}


export default function PDFReader({ forcedEditionId, initialVariant = "CT" }: PdfReaderProps) {
  const [meta, setMeta] = useState<EditionMeta | null>(null);
  const [error, setError] = useState("");
  const { readingEdition, currentSubscriber } = useApp();
  const editionId = forcedEditionId ?? readingEdition;
  const userName = currentSubscriber?.name ?? undefined;

  useEffect(() => {
    if (!editionId) return;
    setMeta(null);
    setError("");

    let cancelled = false;

    async function loadMetadata() {
      try {
        const res = await fetch(
          `/api/reader/editions/${editionId}/metadata`,
          { credentials: "include" }
        );

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || `Erreur ${res.status}`);
        }

        const data: EditionMeta = await res.json();

        if (cancelled) return;

        // If not yet converted, trigger conversion by requesting first page
        if (data.totalPages === 0) {
          // Poll: request first image, then re-fetch metadata
          await fetch(
            `/api/reader/editions/${editionId}/pages/1/image`,
            { credentials: "include" }
          );

          const metaRes = await fetch(
            `/api/reader/editions/${editionId}/metadata`,
            { credentials: "include" }
          );

          if (!metaRes.ok) {
            throw new Error("Metadonnees indisponibles apres conversion");
          }

          const updated = await metaRes.json();
          if (!cancelled) setMeta(updated);
        } else {
          setMeta(data);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Erreur inconnue");
      }
    }

    loadMetadata();
    return () => { cancelled = true; };
  }, [editionId]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <div className="text-center p-8">
          <p className="text-red-600 font-semibold mb-2">Erreur de chargement</p>
          <p className="text-gray-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  // Variant définitif : calculé depuis les métadonnées si disponibles, sinon utilise initialVariant
  const variant = meta ? detectReaderVariant(meta.type) : initialVariant;

  if (!meta || meta.totalPages === 0) {
    return (
      <ImageDocumentReader
        totalPages={0}
        title="Chargement..."
        subtitle=""
        getPageUrl={() => ""}
        storageId={editionId ?? "unknown"}
        variant={variant}
        userName={userName}
      />
    );
  }

  return (
    <ImageDocumentReader
      totalPages={meta.totalPages}
      title={meta.title}
      subtitle={meta.subtitle}
      getPageUrl={(pageNumber) =>
        `/api/reader/editions/${editionId}/pages/${pageNumber}/image`
      }
      storageId={editionId ?? "unknown"}
      variant={variant}
      userName={userName}
    />
  );
}
