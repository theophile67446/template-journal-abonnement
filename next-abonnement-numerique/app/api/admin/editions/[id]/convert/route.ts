import { NextRequest, NextResponse } from "next/server";
import {
  convertEditionFromStrapi,
  getEditionMetadataFromR2,
} from "@/lib/edition-conversion";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300; // 5 min max pour les gros PDFs

// ─── GET — Statut de conversion ──────────────────────────────────────────────

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromRequest(_request);
    if (!session || session.accountType !== "admin") {
      return NextResponse.json({ error: "Acces reserve aux administrateurs." }, { status: 401 });
    }

    const { id } = await params;
    if (!id?.trim()) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    const metadata = await getEditionMetadataFromR2(id);

    if (metadata) {
      return NextResponse.json({
        converted: true,
        editionId: metadata.editionId,
        totalPages: metadata.totalPages,
        convertedAt: metadata.convertedAt,
        pdfHash: metadata.pdfHash,
        density: metadata.density,
        quality: metadata.quality,
      });
    }

    return NextResponse.json({
      converted: false,
      editionId: id,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur lors du controle du statut.";
    console.error("[admin/convert] GET error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── POST — Déclencher la conversion ─────────────────────────────────────────

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromRequest(_request);
    if (!session || session.accountType !== "admin") {
      return NextResponse.json({ error: "Acces reserve aux administrateurs." }, { status: 401 });
    }

    const { id } = await params;
    if (!id?.trim()) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    // Vérifier si déjà converti
    const existing = await getEditionMetadataFromR2(id);
    if (existing) {
      return NextResponse.json({
        ok: true,
        cached: true,
        editionId: id,
        totalPages: existing.totalPages,
        convertedAt: existing.convertedAt,
      });
    }

    // Déclencher la conversion
    const metadata = await convertEditionFromStrapi(id);

    return NextResponse.json({
      ok: true,
      cached: false,
      editionId: metadata.editionId,
      totalPages: metadata.totalPages,
      convertedAt: metadata.convertedAt,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur lors de la conversion.";
    console.error("[admin/convert] POST error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
