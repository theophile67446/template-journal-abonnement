import { NextRequest, NextResponse } from "next/server";
import sharp from "sharp";
import { fetchEditionRecord } from "@/lib/reader-strapi";
import { pageExistsInR2, getPageFromR2 } from "@/lib/r2-client";
import { convertEditionFromStrapi, getEditionMetadataFromR2 } from "@/lib/edition-conversion";

export const dynamic = "force-dynamic";

const DEMO_PAGE_LIMIT = parseInt(process.env.DEMO_PAGE_LIMIT ?? "5", 10);

const ongoingConversions = new Map<string, Promise<unknown>>();

function buildWatermarkSvg(): Buffer {
  return Buffer.from(
    `<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <text x="50%" y="50%" text-anchor="middle" dy=".3em"
        font-size="48" fill="rgba(255,255,255,0.4)" font-family="Arial"
        transform="rotate(-30, 400, 300)">APERCU</text>
    </svg>`
  );
}

async function serveWithWatermark(imageBuffer: Buffer): Promise<NextResponse> {
  const watermarked = await sharp(imageBuffer)
    .composite([
      {
        input: buildWatermarkSvg(),
        top: 0,
        left: 0,
      },
    ])
    .webp({ quality: 80 })
    .toBuffer();

  const body = new Uint8Array(watermarked);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=3600",
    },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; page: string }> }
) {
  try {
    const { id, page: pageStr } = await params;
    const pageNumber = parseInt(pageStr, 10);

    if (isNaN(pageNumber) || pageNumber < 1) {
      return NextResponse.json({ error: "Numero de page invalide." }, { status: 400 });
    }

    // Recuperer l'edition
    const edition = await fetchEditionRecord(id, {
      fields: ["documentId", "deletedAt", "pdfUrl", "pdf"],
    });

    if (!edition) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    if (edition.deletedAt && typeof edition.deletedAt === "string" && edition.deletedAt.trim()) {
      return NextResponse.json({ error: "Cette edition a ete retiree." }, { status: 410 });
    }

    // Verifier si l'image existe sur R2
    const exists = await pageExistsInR2(id, pageNumber);

    if (!exists) {
      // Declencher conversion si necessaire
      let conv = ongoingConversions.get(id);
      if (!conv) {
        conv = convertEditionFromStrapi(id)
          .catch((err) => console.error("[demo/image] conversion failed:", err.message))
          .finally(() => ongoingConversions.delete(id));
        ongoingConversions.set(id, conv);
      }

      try {
        const timeout = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("timeout")), 60000)
        );
        await Promise.race([conv, timeout]);
      } catch {
        // Timeout ou echec
      }
    }

    const pageExistsAfter = await pageExistsInR2(id, pageNumber);

    if (!pageExistsAfter) {
      return NextResponse.json(
        { error: "Image de page non disponible." },
        { status: 404 }
      );
    }

    // Pages gratuites (≤ limite) → proxy depuis R2
    if (pageNumber <= DEMO_PAGE_LIMIT) {
      const pageData = await getPageFromR2(id, pageNumber);
      if (pageData) {
        const freeBody = new Uint8Array(pageData.body);
        return new NextResponse(freeBody, {
          status: 200,
          headers: {
            "Content-Type": pageData.contentType,
            "Cache-Control": "public, max-age=31536000, immutable",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }
    }

    // Pages au-dela de la limite → watermark
    const pageData = await getPageFromR2(id, pageNumber);
    if (!pageData) {
      return NextResponse.json({ error: "Image indisponible." }, { status: 404 });
    }

    return serveWithWatermark(pageData.body);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur lors de la recuperation de l'image.";
    console.error("[demo/image]", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
