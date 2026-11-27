import "server-only";

import { NextRequest, NextResponse } from "next/server";
import { checkSubscriberReaderAccess } from "@/lib/reader-access";
import { buildReaderGrantCookieName, verifyReaderGrant } from "@/lib/reader-grant";
import { fetchEditionRecord } from "@/lib/reader-strapi";
import { getSessionFromRequest, type SessionPayload } from "@/lib/session";

export type ReaderAccessGuardVariant = "content" | "toc" | "audio";

export type ReaderAccessGuardResult =
  | {
      ok: true;
      session: SessionPayload;
      edition: Record<string, unknown>;
      hadGrant: boolean;
    }
  | { ok: false; response: NextResponse };

function isEditionTrashed(edition: Record<string, unknown>): boolean {
  const deletedAt = edition.deletedAt;
  return typeof deletedAt === "string" && deletedAt.trim().length > 0;
}

function unauthorizedResponse(variant: ReaderAccessGuardVariant): NextResponse {
  if (variant === "toc") {
    return NextResponse.json({ error: "Non autorise" }, { status: 401 });
  }
  return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
}

function notFoundResponse(variant: ReaderAccessGuardVariant): NextResponse {
  if (variant === "toc") {
    return NextResponse.json({ error: "Edition introuvable" }, { status: 404 });
  }
  return NextResponse.json({ error: "Edition introuvable." }, { status: 404 });
}

function goneResponse(variant: ReaderAccessGuardVariant): NextResponse {
  if (variant === "toc") {
    return NextResponse.json({ error: "Edition retiree" }, { status: 410 });
  }
  return NextResponse.json({ error: "Cette edition a ete retiree." }, { status: 410 });
}

function forbiddenResponse(
  variant: ReaderAccessGuardVariant,
  reason: string,
  debug: Record<string, unknown>
): NextResponse {
  if (variant === "toc") {
    return NextResponse.json({ error: "Acces refuse", reason }, { status: 403 });
  }

  if (variant === "audio") {
    console.warn(
      "[reader/editions/audio] access denied",
      JSON.stringify({ reason, ...debug })
    );
    return NextResponse.json(
      {
        error: "Cette edition n'est pas incluse dans votre periode d'abonnement.",
        reason,
        debug,
      },
      { status: 403 }
    );
  }

  return NextResponse.json(
    {
      error:
        "Cette edition n'est pas incluse dans votre periode d'abonnement. Achetez l'edition unique pour y acceder.",
      reason,
    },
    { status: 403 }
  );
}

export async function resolveReaderAccess(
  request: NextRequest,
  editionId: string,
  fields: readonly string[],
  variant: ReaderAccessGuardVariant = "content"
): Promise<ReaderAccessGuardResult> {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "subscriber") {
    return { ok: false, response: unauthorizedResponse(variant) };
  }

  const edition = await fetchEditionRecord(editionId, { fields });

  if (!edition) {
    return { ok: false, response: notFoundResponse(variant) };
  }

  if (isEditionTrashed(edition)) {
    return { ok: false, response: goneResponse(variant) };
  }

  const grantCookieName = buildReaderGrantCookieName(editionId);
  const grantToken = request.cookies.get(grantCookieName)?.value;
  const grantPayload =
    grantToken &&
    verifyReaderGrant(grantToken, {
      subscriberId: session.userId,
      editionId,
    });

  if (grantPayload) {
    return {
      ok: true,
      session,
      edition,
      hadGrant: true,
    };
  }

  const accessCheck = await checkSubscriberReaderAccess(session.userId, edition);
  if (!accessCheck.allowed) {
    if (variant !== "audio") {
      console.warn(
        `[reader/${variant}] access denied`,
        JSON.stringify({ reason: accessCheck.reason, ...accessCheck.debug })
      );
    }
    return {
      ok: false,
      response: forbiddenResponse(variant, accessCheck.reason, accessCheck.debug),
    };
  }

  return {
    ok: true,
    session,
    edition,
    hadGrant: false,
  };
}
