"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { ImageDocumentReader } from "@/packages/image-document-reader/client/ImageDocumentReader";

interface Edition {
  id: string;
  titre: string;
  nombrePages: number;
  datePublication: string;
}

interface EditionReaderProps {
  editionId: string;
}

interface ReadingProgress {
  editionId: string;
  currentPage: number;
  lastRead: number;
  totalReadingTime: number;
}

function useReadingTime(editionId: string, onPageChange?: (page: number) => void) {
  const [progress, setProgress] = useState<ReadingProgress | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    try {
      const item = localStorage.getItem(`reading-progress-${editionId}`);
      if (item) setProgress(JSON.parse(item));
    } catch (e) {
      console.warn("Error reading progress", e);
    }
  }, [editionId]);

  const updateProgress = useCallback((newProgress: ReadingProgress) => {
    setProgress(newProgress);
    try {
      localStorage.setItem(`reading-progress-${editionId}`, JSON.stringify(newProgress));
    } catch (e) {
      console.warn("Error saving progress", e);
    }
  }, [editionId]);

  useEffect(() => {
    startTimeRef.current = Date.now();
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (!prev) return prev;
        const updated = {
          ...prev,
          lastRead: Date.now(),
          totalReadingTime: prev.totalReadingTime + 1,
        };
        try {
          localStorage.setItem(`reading-progress-${editionId}`, JSON.stringify(updated));
        } catch (e) {}
        return updated;
      });
    }, 60000); // 1 minute
    return () => clearInterval(interval);
  }, [editionId]);

  const updatePage = useCallback((page: number) => {
    setProgress((prev) => {
      const updated = {
        editionId,
        currentPage: page,
        lastRead: Date.now(),
        totalReadingTime: prev?.totalReadingTime ?? 0,
      };
      try {
        localStorage.setItem(`reading-progress-${editionId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    if (onPageChange) onPageChange(page);
  }, [editionId, onPageChange]);

  return { progress, updatePage };
}

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });

export function EditionReader({ editionId }: EditionReaderProps) {
  const [edition, setEdition] = useState<Edition | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { updatePage } = useReadingTime(editionId);

  useEffect(() => {
    // In a real implementation, we would fetch the edition details.
    // For now, we simulate the fetch or use a generic title if we don't fetch.
    fetch(`/api/editions/${editionId}`)
      .then((r) => {
        if (!r.ok) throw new Error("Erreur");
        return r.json();
      })
      .then((data) => {
        if (data.edition) {
          setEdition(data.edition);
        } else if (data.data) {
           // sometimes API returns { data: edition }
           setEdition(data.data);
        } else {
           // fallback to basic
           setEdition(data);
        }
      })
      .catch((err) => {
        // fallback in case there's no endpoint /api/editions/:id returning just edition data
        // We'll rely on ImageDocumentReader's totalPages check
        console.warn("Could not fetch edition details", err);
      });
  }, [editionId]);

  return (
    <ImageDocumentReader
      totalPages={edition?.nombrePages ?? 0}
      title={edition?.titre ?? "Édition Premium"}
      subtitle={edition?.datePublication ? fmtDate(edition.datePublication) : "Édition Abonnés"}
      getPageUrl={(p) => `/api/editions/${editionId}/pages/${p}/image`}
      storageId={`premium-${editionId}`}
      variant="CT"
      onPageChange={updatePage}
      showSubscribeButton={false} // Premium user doesn't need to subscribe
    />
  );
}
