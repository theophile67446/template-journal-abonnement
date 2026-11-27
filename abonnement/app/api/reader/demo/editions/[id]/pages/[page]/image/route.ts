import { NextRequest, NextResponse } from "next/server";
import { fetchEditionRecord } from "@/lib/reader-strapi";
import { pageExistsInR2, getPageFromR2 } from "@/lib/r2-client";
import { getDemoPageLimit } from "@/lib/platform-settings";

export const dynamic = "force-dynamic";

const DEMO_FIELDS = ["documentId", "deletedAt", "publicationStatus"] as const;

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; page: string }> }
) {
  const { id, page: pageStr } = await params;

  // 1. Valider le numéro de page
  const page = parseInt(pageStr, 10);
  if (isNaN(page) || page < 1) {
    return NextResponse.json({ error: "invalid_page" }, { status: 400 });
  }

  // 2. Récupérer la limite démo (cache 5 min, plafond serveur = 5)
  const limit = await getDemoPageLimit();

  if (page > limit) {
    return NextResponse.json(
      { error: "demo_limit_exceeded", limit },
      { status: 403 }
    );
  }

  // 3. Vérifier que l'édition existe et est publiée
  const edition = await fetchEditionRecord(id, { fields: DEMO_FIELDS });
  if (!edition) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (edition.deletedAt && typeof edition.deletedAt === "string" && edition.deletedAt.trim()) {
    return NextResponse.json({ error: "deleted" }, { status: 410 });
  }
  if (edition.publicationStatus && edition.publicationStatus !== "published") {
    return NextResponse.json({ error: "not_published" }, { status: 403 });
  }

  // 4. Chercher l'image dans R2 (pas de conversion en mode démo)
  const exists = await pageExistsInR2(id, page);
  if (!exists) {
    return NextResponse.json({ error: "page_not_ready" }, { status: 404 });
  }

  const pageData = await getPageFromR2(id, page);
  if (!pageData) {
    return NextResponse.json({ error: "page_not_ready" }, { status: 404 });
  }

  const body = new Uint8Array(pageData.body);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": pageData.contentType,
      "Cache-Control": "public, max-age=3600",
      "Access-Control-Allow-Origin": "*",
      "X-Demo-Page": "true",
      "X-Demo-Remaining": String(limit - page),
    },
  });
}
