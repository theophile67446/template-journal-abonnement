/**
 * Réglages lecteur PDF : démarrage rapide (flux + Range) et qualité d'affichage.
 */

import { PDFJS_CLIENT_OPTIONS } from "@/lib/pdfjs-client";

/**
 * Taille max d'un Range pdf.js pour le lecteur abonné.
 * Au-delà de ~256 Ko le proxy Strapi/VPS time-out.
 * (512 Ko provoquait des chargements de 10–15 s en production.)
 */
export const PDF_RANGE_CHUNK_SIZE = 262144;

/**
 * Taille de chunk réduite pour la démo : PDFs linearisés (Fast Web View)
 * → la hint table est dans les premiers 64 KB, pdfjs n'a besoin que d'un Range
 * pour parser la structure et rendre la page 1.
 */
export const PDF_DEMO_RANGE_CHUNK_SIZE = 65536;

/** Préfetch head (xref linearisé en tête) — 64 KB suffisent après linearisation. */
export const PDF_HEAD_PREFETCH_RANGE = "bytes=0-65535";
export const PDF_TAIL_PREFETCH_RANGE = "bytes=-262144";

/** Options passées à pdf.js / react-pdf Document (TTFPage optimisé). */
export function buildPdfDocumentOptions(options?: { withCredentials?: boolean }) {
  return {
    ...PDFJS_CLIENT_OPTIONS,
    withCredentials: options?.withCredentials ?? true,
    /** Lecture progressive — première page sans télécharger tout le fichier */
    disableRange: false,
    disableStream: false,
    /** Ne charge que les bytes nécessaires à la page affichée */
    disableAutoFetch: true,
    rangeChunkSize: PDF_RANGE_CHUNK_SIZE,
    useSystemFonts: true,
    maxImageSize: 16 * 1024 * 1024,
  } as const;
}

/**
 * Options démo : PDFs linearisés servis directement via /uploads/ (same-origin).
 * - disableAutoFetch: false → pdfjs précharge les chunks voisins en parallèle
 * - rangeChunkSize réduit → 1er Range couvre la hint table du PDF linearisé
 * - withCredentials: false → route publique, pas de cookie
 */
export function buildDemoPdfDocumentOptions() {
  return {
    ...PDFJS_CLIENT_OPTIONS,
    withCredentials: false,
    disableRange: false,
    disableStream: false,
    disableAutoFetch: false,
    rangeChunkSize: PDF_DEMO_RANGE_CHUNK_SIZE,
    useSystemFonts: true,
    maxImageSize: 16 * 1024 * 1024,
  } as const;
}

export type PdfQualityProfile = "balanced" | "sharp";

/** DPR effectif pour le canvas (netteté vs performance). */
export function getPdfRenderPixelRatio(options?: {
  isMobile?: boolean;
  zoomScale?: number;
  profile?: PdfQualityProfile;
}): number {
  if (typeof window === "undefined") return 1;
  const dpr = window.devicePixelRatio || 1;
  const profile = options?.profile ?? "balanced";
  const zoom = options?.zoomScale ?? 1;

  if (options?.isMobile) {
    return Math.min(1.75, Math.max(1, dpr * 0.9));
  }

  if (profile === "sharp" && zoom >= 1.5) {
    return Math.min(2, Math.max(1.25, dpr));
  }

  return Math.min(1.5, Math.max(1, dpr));
}

/** DPR réduit pour la première page (TTFPage). */
export function getPdfInitialRenderPixelRatio(isMobile?: boolean): number {
  if (typeof window === "undefined") return 1;
  const dpr = window.devicePixelRatio || 1;
  if (isMobile) return Math.min(1.25, Math.max(1, dpr * 0.85));
  return Math.min(1.25, Math.max(1, dpr));
}

/** Fenêtre de pages rendues en mode continu (buffer autour de la page courante). */
export function getContinuousPageBuffer(isMobile: boolean): number {
  return isMobile ? 1 : 2;
}

export const PDF_CACHE_NAME = "ct-reader-pdf-v2";
