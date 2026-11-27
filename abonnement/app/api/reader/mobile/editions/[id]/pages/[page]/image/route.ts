import { NextRequest, NextResponse } from "next/server";
import { verifyReaderGrantForEdition } from "@/lib/reader-grant";
import { pageExistsInR2, getPageFromR2 } from "@/lib/r2-client";
import { convertEditionFromStrapi } from "@/lib/edition-conversion";
import { getEditionMetadataFromR2 } from "@/lib/edition-conversion";

export const dynamic = "force-dynamic";

const ongoingConversions = new Map<string, Promise<unknown>>();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; page: string }> }
) {
  try {
    const { id, page: pageStr } = await params;
    const token = request.nextUrl.searchParams.get("grant") ?? "";

    const grant = verifyReaderGrantForEdition(token, id);
    if (!grant) {
      return NextResponse.json({ error: "Grant invalide ou expiré." }, { status: 401 });
    }

    const pageNumber = parseInt(pageStr, 10);
    if (isNaN(pageNumber) || pageNumber < 1) {
      return NextResponse.json({ error: "Numéro de page invalide." }, { status: 400 });
    }

    // Cache R2 hit → proxy l'image
    const exists = await pageExistsInR2(id, pageNumber);
    if (exists) {
      const pageData = await getPageFromR2(id, pageNumber);
      if (pageData) {
        const body = new Uint8Array(pageData.body);
        return new NextResponse(body, {
          status: 200,
          headers: {
            "Content-Type": pageData.contentType,
            "Cache-Control": "public, max-age=31536000, immutable",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
    }

    // Cache miss → conversion
    let conversionPromise = ongoingConversions.get(id);
    if (!conversionPromise) {
      conversionPromise = convertEditionFromStrapi(id)
        .catch((err) => {
          console.error(`[reader/mobile/image] conversion failed for ${id}:`, err.message);
          throw err;
        })
        .finally(() => { ongoingConversions.delete(id); });
      ongoingConversions.set(id, conversionPromise);
    }

    try {
      await Promise.race([
        conversionPromise,
        new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 60000)),
      ]);
    } catch {
      return NextResponse.json({ error: "Conversion du PDF en cours, réessayez." }, { status: 503 });
    }

    const pageExistsAfter = await pageExistsInR2(id, pageNumber);
    if (pageExistsAfter) {
      const pageData = await getPageFromR2(id, pageNumber);
      if (pageData) {
        const body = new Uint8Array(pageData.body);
        return new NextResponse(body, {
          status: 200,
          headers: {
            "Content-Type": pageData.contentType,
            "Cache-Control": "public, max-age=31536000, immutable",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
    }

    const metadata = await getEditionMetadataFromR2(id);
    if (metadata && pageNumber > metadata.totalPages) {
      return NextResponse.json({ error: "Page hors limites." }, { status: 404 });
    }

    return NextResponse.json({ error: "Image non disponible." }, { status: 500 });
  } catch (error) {
    console.error("[reader/mobile/image]", error);
    return NextResponse.json({ error: "Erreur interne." }, { status: 500 });
  }
}
