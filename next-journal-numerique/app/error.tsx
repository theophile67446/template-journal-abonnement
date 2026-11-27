"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log côté client — remplacer par Sentry.captureException(error) si Sentry est configuré
    console.error("[CT Error]", {
      message: error.message,
      digest: error.digest,
      stack: error.stack,
    });
  }, [error]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <AlertTriangle size={28} className="text-[#F21F26]" />
        </div>

        <div className="mb-2">
          <span className="inline-block px-3 py-1 bg-[#F21F26] text-white text-[10px] font-black tracking-widest rounded uppercase mb-4">
            Erreur serveur
          </span>
        </div>

        <h1 className="text-2xl font-black text-[#1D2939] mb-3">
          Une erreur est survenue
        </h1>
        <p className="text-sm text-gray-500 mb-8 leading-relaxed">
          Quelque chose ne s&apos;est pas passé comme prévu. Notre équipe a été notifiée.
          {error.digest && (
            <span className="block mt-2 font-mono text-[11px] text-gray-400">
              Réf : {error.digest}
            </span>
          )}
        </p>

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A8A43] text-white text-sm font-bold rounded-lg hover:bg-[#066833] transition-colors"
          >
            <RefreshCw size={14} />
            Réessayer
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 text-[#1D2939] text-sm font-bold rounded-lg hover:border-gray-400 transition-colors"
          >
            <Home size={14} />
            Accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
