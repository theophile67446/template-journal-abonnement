import { NextRequest, NextResponse } from "next/server";
import { resolveReaderAccess } from "@/lib/reader-access-guard";
import { normalizeReaderPages } from "@/lib/reader-pages";

export const dynamic = "force-dynamic";

const CONTENT_FIELDS = [
  "documentId",
  "pageCount",
  "pages",
  "readerPages",
  "deletedAt",
  "date",
  "title",
] as const;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const access = await resolveReaderAccess(request, id, CONTENT_FIELDS, "content");
    if (!access.ok) {
      return access.response;
    }

    const { edition } = access;
    const readerPages = normalizeReaderPages(edition.readerPages, { slimText: true });

    if (readerPages.length === 0) {
      return NextResponse.json(
        { error: "Cette edition n'a pas encore ete convertie pour la lecture mobile." },
        { status: 404 }
      );
    }

    const pageCount =
      (typeof edition.pageCount === "number" && Number.isFinite(edition.pageCount)
        ? edition.pageCount
        : null) ??
      (typeof edition.pages === "number" && Number.isFinite(edition.pages) ? edition.pages : null) ??
      readerPages.length;

    return NextResponse.json(
      { pageCount, readerPages },
      {
        headers: {
          "Cache-Control": "private, max-age=120, stale-while-revalidate=300",
          "X-Robots-Tag": "noindex, nofollow, noarchive",
        },
      }
    );
  } catch (error) {
    const message =
      error instanceof Error && error.name === "AbortError"
        ? "Le contenu converti met trop de temps a repondre."
        : error instanceof Error
          ? error.message
          : "Erreur lors de la lecture convertie.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
