import { NextRequest, NextResponse } from "next/server";
import { checkSubscriberReaderAccess } from "@/lib/reader-access";
import {
  applyReaderGrantCookie,
  getReaderGrantTtlSeconds,
  issueReaderGrant,
} from "@/lib/reader-grant";
import { fetchEditionRecord } from "@/lib/reader-strapi";
import { getSessionFromRequest } from "@/lib/session";

export const dynamic = "force-dynamic";

const GRANT_EDITION_FIELDS = [
  "documentId",
  "deletedAt",
  "date",
  "title",
] as const;

function isEditionTrashed(edition: Record<string, unknown>): boolean {
  const deletedAt = edition.deletedAt;
  return typeof deletedAt === "string" && deletedAt.trim().length > 0;
}

function accessDeniedBody(reason: string, debug?: Record<string, unknown>) {
  const body: Record<string, unknown> = {
    error:
      "Cette edition n'est pas incluse dans votre periode d'abonnement. Achetez l'edition unique pour y acceder.",
    reason,
  };
  if (process.env.NODE_ENV !== "production" && debug) {
    body.debug = debug;
  }
  return body;
}

export async function GET() {
  return NextResponse.json({ error: "Method not allowed." }, { status: 405 });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session || session.accountType !== "subscriber") {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const { id } = await params;
    if (!id?.trim()) {
      return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
    }

    const edition = await fetchEditionRecord(id, { fields: GRANT_EDITION_FIELDS });

    if (!edition) {
      return NextResponse.json(
        { error: "Edition introuvable." },
        { status: 404 }
      );
    }

    if (isEditionTrashed(edition)) {
      return NextResponse.json(
        { error: "Cette edition a ete retiree." },
        { status: 410 }
      );
    }

    const accessCheck = await checkSubscriberReaderAccess(session.userId, edition);
    if (!accessCheck.allowed) {
      console.warn(
        "[reader/grant] access denied",
        JSON.stringify({ reason: accessCheck.reason, editionId: id })
      );
      return NextResponse.json(
        accessDeniedBody(accessCheck.reason, accessCheck.debug),
        { status: 403 }
      );
    }

    const editionDate = String(edition.date ?? "");
    const token = issueReaderGrant({
      subscriberId: session.userId,
      editionId: id,
      editionDate,
    });

    const ttlSeconds = getReaderGrantTtlSeconds();
    await applyReaderGrantCookie(token, ttlSeconds);

    return NextResponse.json({ ok: true, editionId: id });
  } catch (error) {
    const message =
      error instanceof Error && error.message.includes("READER_GRANT_SECRET")
        ? "Configuration grant lecteur indisponible."
        : error instanceof Error
          ? error.message
          : "Impossible d'emettre le grant de lecture.";

    console.error("[reader/grant]", error);

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
