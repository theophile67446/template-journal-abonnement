import { NextRequest, NextResponse } from "next/server";
import { strapiPutEdition } from "@/lib/admin-strapi-auth";
import { invalidateEditionCache } from "@/lib/reader-strapi";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/editions/[id]/archive
 * Archive une édition : status = "archived" dans Strapi.
 * L'édition reste en base mais n'apparaît plus chez les abonnés.
 * Ne nécessite pas de mot de passe (action réversible via modification).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ ok: false, error: "Authentification admin requise." }, { status: 401 });
  }

  const { id: editionId } = await params;
  if (!editionId?.trim()) {
    return NextResponse.json({ ok: false, error: "Edition introuvable." }, { status: 404 });
  }

  const result = await strapiPutEdition(editionId, { status: "archived" });
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.message }, { status: 502 });
  }

  invalidateEditionCache(editionId);

  return NextResponse.json({ ok: true, editionId, status: "archived" });
}
