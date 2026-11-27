import { NextRequest } from "next/server";

const STRAPI_URL =
  process.env.STRAPI_URL ||
  process.env.NEXT_PUBLIC_STRAPI_URL ||
  "http://localhost:1337";

const STREAM_ENABLED =
  process.env.BREAKING_WEBSOCKET_ENABLED === "true" ||
  process.env.NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED === "true";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Proxy SSE same-origin → strapi-journal-numerique `/api/breaking-news/stream`
 */
export async function GET(_req: NextRequest) {
  if (!STREAM_ENABLED) {
    return new Response("Not Found", { status: 404 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${STRAPI_URL}/api/breaking-news/stream`, {
      headers: { Accept: "text/event-stream" },
      cache: "no-store",
    });
  } catch {
    return new Response("Upstream unavailable", { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    return new Response(upstream.statusText || "Upstream error", {
      status: upstream.status,
    });
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
