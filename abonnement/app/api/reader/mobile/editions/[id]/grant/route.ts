import { NextRequest, NextResponse } from "next/server";
import { getMobileSessionFromRequest } from "@/lib/mobile-reader-auth";
import { checkSubscriberReaderAccess } from "@/lib/reader-access";
import { fetchEditionRecord } from "@/lib/reader-strapi";
import { issueReaderGrant, getReaderGrantTtlSeconds } from "@/lib/reader-grant";

export const dynamic = "force-dynamic";

const GRANT_FIELDS = ["documentId", "deletedAt", "date", "title"] as const;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = getMobileSessionFromRequest(request);
    if (!session) {
      return NextResponse.json({ error: "Authentification mobile invalide." }, { status: 401 });
    }

    const { id } = await params;
    if (!id?.trim()) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    const edition = await fetchEditionRecord(id, { fields: GRANT_FIELDS });
    if (!edition) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    if (typeof edition.deletedAt === "string" && edition.deletedAt.trim()) {
      return NextResponse.json({ error: "Cette edition a été retirée." }, { status: 410 });
    }

    const accessCheck = await checkSubscriberReaderAccess(session.subscriberId, edition);
    if (!accessCheck.allowed) {
      return NextResponse.json(
        { error: "Cette edition n'est pas incluse dans votre période d'abonnement.", reason: accessCheck.reason },
        { status: 403 }
      );
    }

    const token = issueReaderGrant({
      subscriberId: session.subscriberId,
      editionId: id,
      editionDate: String(edition.date ?? ""),
    });

    const ttlSeconds = getReaderGrantTtlSeconds();

    return NextResponse.json({ ok: true, token, expiresIn: ttlSeconds });
  } catch (error) {
    console.error("[reader/mobile/grant]", error);
    return NextResponse.json({ error: "Erreur interne." }, { status: 500 });
  }
}
