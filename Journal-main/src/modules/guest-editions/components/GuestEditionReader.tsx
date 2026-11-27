"use client";

import React, { useState, useEffect, useMemo } from "react";
import { ImageDocumentReader, ReaderVariantKey } from "@/packages/image-document-reader/client/ImageDocumentReader";

interface Edition {
  id: string;
  titre: string;
  nombrePages: number;
  datePublication: string;
  journalTypeName?: string | null;
}

function detectVariant(name?: string | null): ReaderVariantKey {
  if (!name) return "CT";
  const n = name.toLowerCase();
  if (n.includes("wsl") || n.includes("weekend") || n.includes("sport")) return "WSL";
  return "CT";
}

const fmtDate = (s: string) =>
  new Date(s).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });

export function GuestEditionReader({
  token,
  initialJournalTypeName,
}: {
  token: string;
  initialJournalTypeName?: string | null;
}) {
  const [edition, setEdition] = useState<Edition | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/invite/${token}`)
      .then((r) => {
        if (!r.ok) {
          setError("Ce lien de lecture est invalide ou a expiré.");
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        if (data.edition) {
          setEdition(data.edition);
        } else {
          setError("Édition introuvable.");
        }
      })
      .catch(() => { setError("Erreur de connexion."); });
  }, [token]);

  if (error && !edition) return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-6 bg-gray-900 px-4">
      <svg className="w-16 h-16 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
      <div className="text-center">
        <p className="text-white text-lg font-semibold mb-2">Lien invalide ou expiré</p>
        <p className="text-gray-400 text-sm mb-6">{error}</p>
        <a href="https://www.offresopecam.online" target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-amber-500 text-white font-semibold text-sm hover:bg-amber-600 transition-colors">
          Découvrir nos abonnements
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </a>
      </div>
    </div>
  );

  const variant = useMemo(
    () => detectVariant(edition?.journalTypeName ?? initialJournalTypeName),
    [edition?.journalTypeName, initialJournalTypeName],
  );

  return (
    <ImageDocumentReader
      totalPages={edition?.nombrePages ?? 0}
      title={edition?.titre ?? ""}
      subtitle={edition ? `${fmtDate(edition.datePublication)} · ACCÈS INVITÉ` : ""}
      getPageUrl={(p) => `/api/invite/${token}/pages/${p}/image`}
      storageId={`guest-${token}`}
      variant={variant}
      showSubscribeButton={true}
      subscribeUrl="https://www.offresopecam.online"
      subscribeText="S'abonner"
    />
  );
}
