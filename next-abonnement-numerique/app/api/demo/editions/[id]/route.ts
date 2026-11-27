import { NextRequest, NextResponse } from "next/server";
import { resolveDemoPdfStreamContext } from "@/lib/demo-pdf-cache";
import { fetchWithTimeout, strapiApiToken } from "@/lib/demo-strapi";

export const dynamic = "force-dynamic";

function buildFileHeaders(range?: string, includeAuth = false) {
  const headers: Record<string, string> = {};
  if (range) headers.Range = range;
  if (includeAuth && strapiApiToken) {
    headers.Authorization = `Bearer ${strapiApiToken}`;
  }
  return headers;
}

function buildResponseHeaders(response: Response) {
  const contentType = response.headers.get("content-type") ?? "application/pdf";

  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Content-Disposition": `inline; filename="demo-edition.pdf"`,
    "Cache-Control": "public, max-age=600",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
    "Cross-Origin-Resource-Policy": "cross-origin",
  };

  const acceptRanges = response.headers.get("accept-ranges");
  const contentRange = response.headers.get("content-range");
  const contentLength = response.headers.get("content-length");

  if (acceptRanges) headers["Accept-Ranges"] = acceptRanges;
  if (contentRange) headers["Content-Range"] = contentRange;
  if (contentLength) headers["Content-Length"] = contentLength;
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
      if (attempt === retries) throw error;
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
  try {
    const { id } = await params;
    const resolved = await resolveDemoPdfStreamContext(id);

    if (!resolved.ok) {
      return NextResponse.json(
        { error: resolved.error },
        { status: resolved.status }
      );
    }

    const { pdfUrl, pdfRequiresAuth } = resolved.context;
    const range = request.headers.get("range") ?? undefined;
    const response = await fetchPdfWithRetry(pdfUrl, {
      headers: buildFileHeaders(range, pdfRequiresAuth),
      cache: "no-store",
    });

    if (!response.ok || !response.body) {
      return NextResponse.json(
        { error: `Lecture PDF impossible (${response.status}).` },
        { status: response.status || 502 }
      );
    }

    return new NextResponse(response.body, {
      status: response.status,
      headers: buildResponseHeaders(response),
    });
  } catch (error) {
    const message =
      error instanceof Error && error.name === "AbortError"
        ? "Le serveur PDF met trop de temps a repondre."
        : "Impossible de contacter Strapi.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
