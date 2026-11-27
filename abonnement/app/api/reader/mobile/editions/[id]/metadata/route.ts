import { NextRequest, NextResponse } from "next/server";
import { verifyReaderGrantForEdition } from "@/lib/reader-grant";
import { getTotalPagesFromR2 } from "@/lib/edition-conversion";
import { fetchEditionRecord } from "@/lib/reader-strapi";

export const dynamic = "force-dynamic";

const METADATA_FIELDS = [
  "documentId",
  "title",
  "type",
  "typeLabel",
  "date",
  "deletedAt",
] as const;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const token = request.nextUrl.searchParams.get("grant") ?? "";

    const grant = verifyReaderGrantForEdition(token, id);
    if (!grant) {
      return NextResponse.json({ error: "Grant invalide ou expiré." }, { status: 401 });
    }

    const edition = await fetchEditionRecord(id, { fields: METADATA_FIELDS });
    if (!edition) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    if (typeof edition.deletedAt === "string" && edition.deletedAt.trim()) {
      return NextResponse.json({ error: "Cette edition a été retirée." }, { status: 410 });
    }

    const totalPages = await getTotalPagesFromR2(id);

    if (totalPages === 0) {
      fetch(
        `http://localhost:3000/api/reader/editions/${id}/pages/1/image`,
        { cache: "no-store" }
      ).catch(() => {});
    }

    return NextResponse.json({
      id,
      title: String(edition.title ?? ""),
      subtitle: String(edition.typeLabel ?? edition.type ?? ""),
      date: String(edition.date ?? ""),
      type: String(edition.type ?? ""),
      totalPages,
    });
  } catch (error) {
    console.error("[reader/mobile/metadata]", error);
    return NextResponse.json({ error: "Erreur interne." }, { status: 500 });
  }
}
