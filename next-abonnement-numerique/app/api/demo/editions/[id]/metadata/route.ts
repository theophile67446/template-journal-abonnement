import { NextResponse } from "next/server";
import { getTotalPagesFromR2 } from "@/lib/edition-conversion";
import { fetchEditionRecord } from "@/lib/reader-strapi";

export const dynamic = "force-dynamic";

const DEMO_META_FIELDS = [
  "documentId",
  "title",
  "type",
  "typeLabel",
  "date",
  "deletedAt",
  "pdfUrl",
  "pdf",
] as const;

const DEMO_PAGE_LIMIT = parseInt(process.env.DEMO_PAGE_LIMIT ?? "5", 10);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const edition = await fetchEditionRecord(id, { fields: DEMO_META_FIELDS });

    if (!edition) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    if (edition.deletedAt && typeof edition.deletedAt === "string" && edition.deletedAt.trim()) {
      return NextResponse.json({ error: "Cette edition a ete retiree." }, { status: 410 });
    }

    const totalPages = await getTotalPagesFromR2(id);
    const title = typeof edition.title === "string" ? edition.title : "";
    const type = typeof edition.type === "string" ? edition.type : "";
    const typeLabel = typeof edition.typeLabel === "string" ? edition.typeLabel : "";
    const subtitle = typeLabel || type || "";
    const date = typeof edition.date === "string" ? edition.date : "";

    return NextResponse.json({
      id: edition.documentId ?? id,
      title,
      subtitle,
      totalPages,
      type,
      date,
      demoPageLimit: DEMO_PAGE_LIMIT,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur lors de la recuperation des metadonnees.";
    console.error("[demo/metadata]", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
