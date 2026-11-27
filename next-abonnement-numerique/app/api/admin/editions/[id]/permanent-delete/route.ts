import { NextRequest, NextResponse } from "next/server";
import {
  strapiBaseUrl,
  strapiHeaders,
  verifyAdminPassword,
} from "@/lib/admin-strapi-auth";
import { deleteEditionFromR2 } from "@/lib/r2-client";
import { invalidateEditionCache } from "@/lib/reader-strapi";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic    = "force-dynamic";
export const runtime    = "nodejs";
export const maxDuration = 60;

/**
 * DELETE /api/admin/editions/[id]/permanent-delete
 * Suppression définitive :
 *  1. Images WebP sur R2 + stockage local
 *  2. Fichier PDF dans Strapi (si stocké comme relation media)
 *  3. Enregistrement de l'édition dans Strapi
 * Nécessite Super Admin + mot de passe.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ ok: false, error: "Authentification admin requise." }, { status: 401 });
  }
  if (session.role !== "Super Admin") {
    return NextResponse.json({ ok: false, error: "Seul le Super Admin peut supprimer définitivement une édition." }, { status: 403 });
  }

  const { id: editionId } = await params;
  if (!editionId?.trim()) {
    return NextResponse.json({ ok: false, error: "Edition introuvable." }, { status: 404 });
  }

  const body = await request.json().catch(() => null) as { adminPassword?: string } | null;
  const password = typeof body?.adminPassword === "string" ? body.adminPassword.trim() : "";

  if (!password) {
    return NextResponse.json({ ok: false, error: "Mot de passe administrateur requis." }, { status: 400 });
  }

  const passwordOk = await verifyAdminPassword(session.userId, session.email, password);
  if (!passwordOk) {
    return NextResponse.json({ ok: false, error: "Mot de passe administrateur incorrect." }, { status: 403 });
  }

  const errors: string[] = [];

  // 1. Récupérer l'édition pour obtenir l'ID du fichier PDF
  let pdfFileId: number | null = null;
  try {
    const editionRes = await fetch(
      `${strapiBaseUrl}/api/editions/${encodeURIComponent(editionId)}?populate[pdf]=*&populate[pdfFile]=*`,
      { headers: strapiHeaders(), cache: "no-store" }
    );
    if (editionRes.ok) {
      const editionJson = await editionRes.json().catch(() => null);
      const attrs = editionJson?.data?.attributes ?? editionJson?.data ?? {};
      const pdfObj = attrs.pdf ?? attrs.pdfFile;
      if (pdfObj?.data?.id) pdfFileId = Number(pdfObj.data.id);
      else if (typeof pdfObj?.id === "number") pdfFileId = pdfObj.id;
    }
  } catch (err) {
    errors.push(`Lecture PDF id: ${(err as Error).message}`);
  }

  // 2. Supprimer les images R2 + stockage local
  let r2Deleted = 0;
  try {
    r2Deleted = await deleteEditionFromR2(editionId);
  } catch (err) {
    errors.push(`R2: ${(err as Error).message}`);
  }

  // 3. Supprimer le fichier PDF dans Strapi (si relation média connue)
  if (pdfFileId) {
    try {
      const delFile = await fetch(
        `${strapiBaseUrl}/api/upload/files/${pdfFileId}`,
        { method: "DELETE", headers: strapiHeaders(), cache: "no-store" }
      );
      if (!delFile.ok) {
        errors.push(`Suppression PDF Strapi (${delFile.status})`);
      }
    } catch (err) {
      errors.push(`PDF Strapi: ${(err as Error).message}`);
    }
  }

  // 4. Supprimer l'enregistrement Strapi
  const editionDel = await fetch(
    `${strapiBaseUrl}/api/editions/${encodeURIComponent(editionId)}`,
    { method: "DELETE", headers: strapiHeaders(), cache: "no-store" }
  );

  if (!editionDel.ok) {
    const text = await editionDel.text().catch(() => "");
    return NextResponse.json(
      { ok: false, error: `Suppression Strapi échouée (${editionDel.status}): ${text.slice(0, 200)}` },
      { status: 502 }
    );
  }

  invalidateEditionCache(editionId);

  return NextResponse.json({
    ok: true,
    editionId,
    r2Deleted,
    pdfDeleted: pdfFileId !== null,
    warnings: errors.length > 0 ? errors : undefined,
  });
}
