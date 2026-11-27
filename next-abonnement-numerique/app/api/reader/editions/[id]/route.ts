import { NextRequest, NextResponse } from "next/server";
import { resolveEditionPdfUrl } from "@/lib/edition-pdf";
import { checkSubscriberReaderAccess } from "@/lib/reader-access";
import {
  applyReaderGrantCookie,
  buildReaderGrantCookieName,
  getReaderGrantTtlSeconds,
  issueReaderGrant,
  verifyReaderGrant,
} from "@/lib/reader-grant";
import {
  buildStrapiHeaders,
  fetchEditionRecord,
  fetchWithTimeout,
  strapiApiToken,
  strapiBaseUrl,
} from "@/lib/reader-strapi";
import { getSessionFromRequest } from "@/lib/session";

const PDF_EDITION_FIELDS = [
  "documentId",
  "deletedAt",
  "pdfUrl",
  "pdf",
  "type",
  "date",
  "publicationStatus",
] as const;

export const dynamic = "force-dynamic";

function buildFileStrapiHeaders(range?: string) {
  return buildStrapiHeaders(range ? { Range: range } : undefined);
}

function buildFileHeaders(range?: string, includeAuth = false) {
  return {
    ...(range ? { Range: range } : {}),
    ...(includeAuth && strapiApiToken
      ? { Authorization: `Bearer ${strapiApiToken}` }
      : {}),
  };
}

function buildResponseHeaders(response: Response, documentId: string) {
  const contentType = response.headers.get("content-type") ?? "application/pdf";
  const filename = `edition-${documentId}.pdf`;

  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Content-Disposition": `inline; filename="${filename}"`,
    "Cache-Control": "private, max-age=120, stale-while-revalidate=600",
    Pragma: "no-cache",
    Expires: "0",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "Cross-Origin-Resource-Policy": "same-origin",
  };

  const acceptRanges = response.headers.get("accept-ranges");
  const contentRange = response.headers.get("content-range");
  const contentLength = response.headers.get("content-length");

  if (acceptRanges) {
    headers["Accept-Ranges"] = acceptRanges;
  }
  if (contentRange) {
    headers["Content-Range"] = contentRange;
  }
  if (contentLength) {
    headers["Content-Length"] = contentLength;
  }
  if (!headers["Accept-Ranges"] && contentLength) {
    headers["Accept-Ranges"] = "bytes";
  }

  return headers;
}

async function fetchPdfWithRetry(
  url: string,
  options: RequestInit,
  retries = 1
) {
  let lastError: unknown = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetchWithTimeout(url, options);
      if (response.ok && response.body) {
        return response;
      }

      if (attempt === retries) {
        return response;
      }
    } catch (error) {
      lastError = error;
      if (attempt === retries) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Lecture PDF impossible.");
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const startedAt = Date.now();
  let hadGrant = false;

  try {
    const session = await getSessionFromRequest(request);
    if (!session || session.accountType !== "subscriber") {
      return NextResponse.json(
        { error: "Authentification requise." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const edition = await fetchEditionRecord(id, { fields: PDF_EDITION_FIELDS });

    if (!edition) {
      return NextResponse.json(
        { error: "Edition introuvable." },
        { status: 404 }
      );
    }

    if (edition.deletedAt) {
      return NextResponse.json(
        { error: "Cette edition a ete retiree." },
        { status: 410 }
      );
    }

    const pdfUrl = resolveEditionPdfUrl(edition, strapiBaseUrl);

    if (!pdfUrl) {
      return NextResponse.json(
        { error: "Aucun PDF n'est rattache a cette edition." },
        { status: 404 }
      );
    }

    const grantCookieName = buildReaderGrantCookieName(id);
    const grantToken = request.cookies.get(grantCookieName)?.value;
    const grantPayload =
      grantToken &&
      verifyReaderGrant(grantToken, {
        subscriberId: session.userId,
        editionId: id,
      });

    let shouldSetGrantCookie = false;

    if (grantPayload) {
      hadGrant = true;
    } else {
      const accessCheck = await checkSubscriberReaderAccess(session.userId, edition);
      if (!accessCheck.allowed) {
        console.warn(
          "[reader/editions] access denied",
          JSON.stringify({ reason: accessCheck.reason, ...accessCheck.debug })
        );
        return NextResponse.json(
          {
            error:
              "Cette edition n'est pas incluse dans votre periode d'abonnement. Achetez l'edition unique pour y acceder.",
            reason: accessCheck.reason,
            debug: accessCheck.debug,
          },
          { status: 403 }
        );
      }
      shouldSetGrantCookie = true;
    }

    const range = request.headers.get("range") ?? undefined;
    const includeAuth = pdfUrl.startsWith(strapiBaseUrl);
    const response = await fetchPdfWithRetry(pdfUrl, {
      headers: buildFileHeaders(range, includeAuth),
      cache: "no-store",
    });

    if (!response.ok || !response.body) {
      return NextResponse.json(
        { error: `Lecture PDF impossible (${response.status}).` },
        { status: response.status || 502 }
      );
    }

    const pdfResponse = new NextResponse(response.body, {
      status: response.status,
      headers: buildResponseHeaders(response, id),
    });

    if (shouldSetGrantCookie) {
      try {
        const token = issueReaderGrant({
          subscriberId: session.userId,
          editionId: id,
          editionDate: String(edition.date ?? ""),
        });
        await applyReaderGrantCookie(token, getReaderGrantTtlSeconds());
      } catch (grantError) {
        console.warn("[reader/pdf] grant cookie issue failed", grantError);
      }
    }

    console.info(
      "[reader/pdf]",
      JSON.stringify({
        editionId: id,
        hadGrant,
        hasRange: Boolean(range),
        durationMs: Date.now() - startedAt,
      })
    );

    return pdfResponse;
  } catch (error) {
    const message =
      error instanceof Error && error.name === "AbortError"
        ? "Le serveur PDF met trop de temps a repondre."
        : error instanceof Error
          ? error.message
          : "Erreur lors de la lecture securisee du PDF.";

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
