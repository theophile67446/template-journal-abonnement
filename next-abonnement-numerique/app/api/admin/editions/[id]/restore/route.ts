import { NextRequest, NextResponse } from "next/server";
import { invalidateEditionCache } from "@/lib/reader-strapi";
import { updateEditionRecordSafe } from "@/lib/strapi-edition-write";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(_request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json(
      { ok: false, error: "Authentification admin requise." },
      { status: 401 }
    );
  }

  if (session.role !== "Super Admin") {
    return NextResponse.json(
      { ok: false, error: "Seul le Super Admin peut restaurer une édition." },
      { status: 403 }
    );
  }

  const { id: editionId } = await params;
  const now = new Date().toISOString();

  try {
    await updateEditionRecordSafe(editionId, {
      deletedAt: null,
      publicationStatus: "published",
      publishedAt: now,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Impossible de restaurer l'édition sur Strapi.",
      },
      { status: 502 }
    );
  }

  invalidateEditionCache(editionId);

  return NextResponse.json({ ok: true, editionId });
}
