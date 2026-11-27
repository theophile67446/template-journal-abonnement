import { NextRequest, NextResponse } from "next/server";
import { checkSubscriberReaderAccess } from "@/lib/reader-access";
import { resolveEditionPdfUrl } from "@/lib/edition-pdf";
import { fetchEditionRecord, strapiBaseUrl } from "@/lib/reader-strapi";
import { getSessionFromRequest } from "@/lib/session";
import {
  pageExistsInR2,
  getPageFromR2,
} from "@/lib/r2-client";
import {
  getEditionMetadataFromR2,
  convertEditionFromStrapi,
} from "@/lib/edition-conversion";

export const dynamic = "force-dynamic";

// Concurrency guard : eviter les conversions simultanees pour la meme edition
const ongoingConversions = new Map<string, Promise<unknown>>();

const IMAGE_EDITION_FIELDS = [
  "documentId",
  "title",
  "date",
  "deletedAt",
  "pdfUrl",
  "pdf",
] as const;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; page: string }> }
) {
  try {
    // 1. Authentifier l'abonne
    const session = await getSessionFromRequest(request);
    if (!session || session.accountType !== "subscriber") {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    // 2. Valider le numero de page
    const { id, page: pageStr } = await params;
    const pageNumber = parseInt(pageStr, 10);
    if (isNaN(pageNumber) || pageNumber < 1) {
      return NextResponse.json(
        { error: "Numero de page invalide." },
        { status: 400 }
      );
    }

    // 3. Recuperer l'edition
    const edition = await fetchEditionRecord(id, { fields: IMAGE_EDITION_FIELDS });
    if (!edition) {
      return NextResponse.json(
        { error: "Edition introuvable." },
        { status: 404 }
      );
    }

    if (edition.deletedAt && typeof edition.deletedAt === "string" && edition.deletedAt.trim()) {
      return NextResponse.json(
        { error: "Cette edition a ete retiree." },
        { status: 410 }
      );
    }

    // 4. Verifier les droits d'acces
    const accessCheck = await checkSubscriberReaderAccess(session.userId, edition);
    if (!accessCheck.allowed) {
      return NextResponse.json(
        {
          error:
            "Cette edition n'est pas incluse dans votre periode d'abonnement.",
          reason: accessCheck.reason,
        },
        { status: 403 }
      );
    }

    // 5. Cache R2 hit → proxy l'image (evite CORS)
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

    // 6. Cache miss → conversion necessaire
    // Verifier si une conversion est deja en cours
    let conversionPromise = ongoingConversions.get(id);

    if (!conversionPromise) {
      // Demarrer la conversion
      conversionPromise = convertEditionFromStrapi(id)
        .catch((err) => {
          console.error(`[reader/image] conversion failed for ${id}:`, err.message);
          throw err;
        })
        .finally(() => {
          ongoingConversions.delete(id);
        });

      ongoingConversions.set(id, conversionPromise);
    }

    // Attendre la fin de la conversion (avec timeout)
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Conversion timeout")), 60000)
      );
      await Promise.race([conversionPromise, timeoutPromise]);
    } catch (convError) {
      return NextResponse.json(
        { error: "Echec de la conversion du PDF en images." },
        { status: 500 }
      );
    }

    // 7. Apres conversion, verifier si la page demandee existe
    const pageExistsAfter = await pageExistsInR2(id, pageNumber);

    if (pageExistsAfter) {
      // Proxy l'image depuis R2 (evite CORS)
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

    // 8. Page hors limites
    const metadata = await getEditionMetadataFromR2(id);
    if (metadata && pageNumber > metadata.totalPages) {
      return NextResponse.json(
        { error: "Page hors limites." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "Image de page non disponible." },
      { status: 500 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur lors de la recuperation de l'image.";
    console.error("[reader/image]", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
