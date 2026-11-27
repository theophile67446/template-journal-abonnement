import { NextRequest } from "next/server";

import { proxyReaderToAbonnement } from "@/lib/reader-proxy";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return proxyReaderToAbonnement(request, "/favorites");
}

export async function POST(request: NextRequest) {
  return proxyReaderToAbonnement(request, "/favorites");
}

export async function DELETE(request: NextRequest) {
  const articleSlug = request.nextUrl.searchParams.get("articleSlug");
  const suffix = articleSlug
    ? `?articleSlug=${encodeURIComponent(articleSlug)}`
    : "";
  return proxyReaderToAbonnement(request, `/favorites${suffix}`);
}
