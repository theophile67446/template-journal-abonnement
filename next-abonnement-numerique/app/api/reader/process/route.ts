import { NextRequest, NextResponse } from "next/server";
import { resolveEditionPdfUrl } from "@/lib/edition-pdf";
import { processEditionPdfBuffer } from "@/lib/edition-intelligence";
import {
  buildStrapiHeaders,
  fetchEditionRecord,
  fetchWithTimeout,
  invalidateEditionCache,
  strapiBaseUrl,
} from "@/lib/reader-strapi";
import { updateEditionRecordSafe } from "@/lib/strapi-edition-write";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

const PDF_FETCH_TIMEOUT_MS = 120_000;

const PROCESS_EDITION_FIELDS = [
  "documentId",
  "title",
  "date",
  "type",
  "typeLabel",
  "deletedAt",
  "pageCount",
  "pages",
  "coverUrl",
  "cover",
  "pdfUrl",
  "pdf",
  "readerPages",
  "processingStatus",
  "processingError",
] as const;

async function fetchPdfBuffer(pdfUrl: string): Promise<ArrayBuffer> {
  const includeAuth = pdfUrl.startsWith(strapiBaseUrl);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PDF_FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(pdfUrl, {
      headers: {
        ...(includeAuth && process.env.STRAPI_API_TOKEN
          ? { Authorization: `Bearer ${process.env.STRAPI_API_TOKEN}` }
          : {}),
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Impossible de télécharger le PDF (${response.status}).`);
    }

    return response.arrayBuffer();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        "Le téléchargement du PDF a expiré. Réessayez ou vérifiez la taille du fichier."
      );
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function dataUrlToBuffer(dataUrl: string): { buffer: Buffer; mimeType: string } {
  const match = /^data:([^;]+);base64,(.+)$/i.exec(dataUrl);
  if (!match) {
    throw new Error("Format de couverture invalide.");
  }
  const mimeType = match[1] || "image/jpeg";
  const buffer = Buffer.from(match[2], "base64");
  return { buffer, mimeType };
}

async function uploadCoverToStrapi(
  dataUrl: string,
  filename: string
): Promise<string | null> {
  try {
    const { buffer, mimeType } = dataUrlToBuffer(dataUrl);
    const form = new FormData();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    form.append("files", blob, filename);

    const response = await fetchWithTimeout(`${strapiBaseUrl}/api/upload`, {
      method: "POST",
      headers: buildStrapiHeaders(),
      body: form,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      console.warn(`[reader/process] cover upload failed (${response.status}): ${text}`);
      return null;
    }

    const payload = (await response.json()) as Array<{ url?: string }>;
    const url = payload?.[0]?.url;
    return typeof url === "string" && url.trim().length > 0 ? url : null;
  } catch (err) {
    console.warn("[reader/process] cover upload error", err);
    return null;
  }
}

function hasEditionCover(edition: Record<string, unknown>): boolean {
  if (typeof edition.coverUrl === "string" && edition.coverUrl.trim().length > 0) {
    return true;
  }
  const cover = edition.cover as { url?: unknown } | null | undefined;
  if (
    cover &&
    typeof cover === "object" &&
    typeof cover.url === "string" &&
    cover.url.trim().length > 0
  ) {
    return true;
  }
  return false;
}

function buildCoverFilename(edition: Record<string, unknown>, editionId: string): string {
  const slugSource =
    (typeof edition.typeLabel === "string" && edition.typeLabel) ||
    (typeof edition.type === "string" && edition.type) ||
    "edition";
  const slug = String(slugSource)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  const dateRaw =
    (typeof edition.date === "string" && edition.date) ||
    new Date().toISOString().slice(0, 10);
  const datePart = dateRaw.replace(/[^0-9]/g, "-");
  return `edition-cover-${slug || "edition"}-${datePart || editionId}.jpg`;
}

function isEditionTrashed(edition: Record<string, unknown>): boolean {
  const deletedAt = edition.deletedAt;
  return typeof deletedAt === "string" && deletedAt.trim().length > 0;
}

export async function POST(request: NextRequest) {
  let editionIdForFailure = "";
  try {
    const session = await getSessionFromRequest(request);
    if (!session || session.accountType !== "admin") {
      return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as
      | { editionId?: string; force?: boolean }
      | null;
    const editionId = body?.editionId?.trim() ?? "";
    editionIdForFailure = editionId;
    const force = Boolean(body?.force);

    if (!editionId) {
      return NextResponse.json({ error: "editionId manquant." }, { status: 400 });
    }

    invalidateEditionCache(editionId);
    const edition = await fetchEditionRecord(editionId, {
      fields: PROCESS_EDITION_FIELDS,
      useCache: false,
    });

    if (!edition) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    if (isEditionTrashed(edition)) {
      return NextResponse.json(
        {
          error:
            "Cette édition est en corbeille. Restaurez-la depuis Admin → Corbeille avant de lancer le traitement IA.",
          code: "EDITION_IN_TRASH",
        },
        { status: 410 }
      );
    }

    if (!force && edition.processingStatus === "processing") {
      return NextResponse.json(
        { ok: true, message: "Traitement déjà en cours.", processingStatus: "processing" },
        { status: 202 }
      );
    }

    await updateEditionRecordSafe(editionId, {
      processingStatus: "processing",
      processingError: "",
    });

    const pdfUrl = resolveEditionPdfUrl(edition, strapiBaseUrl);
    if (!pdfUrl) {
      throw new Error("Aucun PDF n'est rattaché à cette édition.");
    }

    const pdfBuffer = await fetchPdfBuffer(pdfUrl);
    const processed = await processEditionPdfBuffer(pdfBuffer, {
      editionId,
      title: typeof edition.title === "string" ? edition.title : "",
      date: typeof edition.date === "string" ? edition.date : "",
      typeLabel: typeof edition.typeLabel === "string" ? edition.typeLabel : "",
      pageCountHint:
        typeof edition.pageCount === "number" && Number.isFinite(edition.pageCount)
          ? edition.pageCount
          : typeof edition.pages === "number" && Number.isFinite(edition.pages)
            ? edition.pages
            : undefined,
    });

    const existingReaderPages = Array.isArray(edition.readerPages) ? edition.readerPages : [];
    const mergedReaderPages =
      processed.readerPages.length > 0 ? processed.readerPages : existingReaderPages;

    let resolvedCoverUrl: string | null = null;
    if (!hasEditionCover(edition) && processed.coverImage) {
      resolvedCoverUrl = await uploadCoverToStrapi(
        processed.coverImage,
        buildCoverFilename(edition, editionId)
      );
    }

    const updatePayload: Record<string, unknown> = {
      readerPages: mergedReaderPages,
      summary: processed.summary,
      articleHighlights: processed.articleHighlights,
      editionSections: processed.sections,
      pages: processed.pageCount,
      pageCount: processed.pageCount,
      processingStatus: "ready",
      processingError: "",
    };

    if (resolvedCoverUrl) {
      updatePayload.coverUrl = resolvedCoverUrl;
    }

    await updateEditionRecordSafe(editionId, updatePayload);
    invalidateEditionCache(editionId);

    return NextResponse.json({
      ok: true,
      editionId,
      pageCount: processed.pageCount,
      summary: processed.summary,
      keywords: processed.keywords,
      sections: processed.sections,
      notableEntities: processed.notableEntities,
      articleHighlights: processed.articleHighlights,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Erreur lors du traitement IA de l'édition.";

    console.error("[reader/process]", editionIdForFailure, error);

    if (editionIdForFailure) {
      try {
        await updateEditionRecordSafe(editionIdForFailure, {
          processingStatus: "failed",
          processingError: message.slice(0, 500),
        });
      } catch {
        /* ignore */
      }
    }

    const status =
      message.includes("corbeille") || message.includes("retirée") ? 410 : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
