import { NextRequest, NextResponse } from "next/server";
import { checkSubscriberReaderAccess } from "@/lib/reader-access";
import { getTotalPagesFromR2 } from "@/lib/edition-conversion";
import { fetchEditionRecord } from "@/lib/reader-strapi";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

const METADATA_EDITION_FIELDS = [
  "documentId",
  "title",
  "type",
  "typeLabel",
  "date",
  "deletedAt",
  "pdfUrl",
  "pdf",
] as const;

async function triggerBackgroundConversion(editionId: string) {
  // Fire-and-forget : declencher la conversion via l'appel interne localhost
  // (evite les problemes CORS/dns des URLs publiques en interne)
  fetch(
    `http://localhost:3000/api/reader/editions/${editionId}/pages/1/image`,
    { cache: "no-store" }
  ).catch((err) => {
    console.warn("[metadata] background conversion trigger failed:", err.message);
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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

    // 2. Recuperer l'edition
    const { id } = await params;
    const edition = await fetchEditionRecord(id, { fields: METADATA_EDITION_FIELDS });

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

    // 3. Verifier les droits d'acces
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

    // 4. Recuperer le nombre de pages depuis R2
    const totalPages = await getTotalPagesFromR2(id);

    // 5. Si pas encore converti, declencher conversion en arriere-plan
    if (totalPages === 0) {
      triggerBackgroundConversion(id).catch(() => {});
    }

    // 6. Construire la reponse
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
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur lors de la recuperation des metadonnees.";
    console.error("[reader/metadata]", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
