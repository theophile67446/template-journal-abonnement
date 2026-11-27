import { NextRequest, NextResponse } from "next/server";
import { buildEditionToc } from "@/lib/edition-toc";
import { resolveReaderAccess } from "@/lib/reader-access-guard";

export const dynamic = "force-dynamic";

const TOC_FIELDS = [
  "documentId",
  "title",
  "date",
  "pageCount",
  "pages",
  "readerPages",
  "articleHighlights",
  "editionSections",
  "deletedAt",
] as const;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id) {
    return NextResponse.json({ error: "ID manquant" }, { status: 400 });
  }

  try {
    const access = await resolveReaderAccess(request, id, TOC_FIELDS, "toc");
    if (!access.ok) {
      return access.response;
    }

    const { edition } = access;
    const readerPages = Array.isArray(edition.readerPages) ? edition.readerPages : [];
    const pageCount =
      (typeof edition.pageCount === "number" ? edition.pageCount : null) ??
      (typeof edition.pages === "number" ? edition.pages : null) ??
      readerPages.length;

    const toc = buildEditionToc({
      readerPages: readerPages as Parameters<typeof buildEditionToc>[0]["readerPages"],
      articleHighlights: edition.articleHighlights,
      editionSections: edition.editionSections,
      pageCount,
    });

    return NextResponse.json(
      {
        editionId: id,
        title: edition.title ?? "",
        date: edition.date ?? "",
        toc,
      },
      {
        headers: {
          "Cache-Control": "private, max-age=300, stale-while-revalidate=600",
        },
      }
    );
  } catch (error) {
    const message =
      error instanceof Error && error.name === "AbortError"
        ? "Le sommaire met trop de temps a repondre."
        : error instanceof Error
          ? error.message
          : "Service indisponible";

    console.error("[reader/toc]", id, error);

    return NextResponse.json({ error: message }, { status: 503 });
  }
}
