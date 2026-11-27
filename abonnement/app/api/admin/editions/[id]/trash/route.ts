import { NextRequest, NextResponse } from "next/server";
import {
  isInvalidStrapiKey,
  strapiPutEdition,
  verifyAdminPassword,
} from "@/lib/admin-strapi-auth";
import { invalidateEditionCache } from "@/lib/reader-strapi";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Authentification admin requise." },
      { status: 401 }
    );
  }

  if (session.role !== "Super Admin") {
    return NextResponse.json(
      { ok: false, error: "Seul le Super Admin peut mettre une édition en corbeille." },
      { status: 403 }
    );
  }

  const { id: editionId } = await params;
  const body = (await request.json().catch(() => null)) as {
    adminPassword?: string;
  } | null;
  const adminPassword =
    typeof body?.adminPassword === "string" ? body.adminPassword : "";

  if (!adminPassword.trim()) {
    return NextResponse.json(
      { ok: false, error: "Mot de passe administrateur requis." },
      { status: 400 }
    );
  }

  const passwordOk = await verifyAdminPassword(
    session.userId,
    session.email,
    adminPassword.trim()
  );
  if (!passwordOk) {
    return NextResponse.json(
      { ok: false, error: "Mot de passe administrateur incorrect." },
      { status: 403 }
    );
  }

  const deletedAt = new Date().toISOString();

  let result = await strapiPutEdition(editionId, {
    deletedAt,
    publicationStatus: "archived",
  });

  if (!result.ok && isInvalidStrapiKey(result.message, "deletedAt")) {
    result = await strapiPutEdition(editionId, {
      publicationStatus: "archived",
    });
  }

  if (!result.ok && isInvalidStrapiKey(result.message, "publicationStatus")) {
    result = await strapiPutEdition(editionId, { deletedAt });
  }

  if (!result.ok) {
    if (isInvalidStrapiKey(result.message, "deletedAt")) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Le champ corbeille (deletedAt) n'est pas configuré sur Strapi pour les éditions. Ajoutez-le au schéma « edition » puis redéployez le backend.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { ok: false, error: result.message },
      { status: 502 }
    );
  }

  invalidateEditionCache(editionId);

  return NextResponse.json({ ok: true, deletedAt, editionId });
}
