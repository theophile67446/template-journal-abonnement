import { NextRequest } from "next/server";

import { proxyReaderToAbonnement } from "@/lib/reader-proxy";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return proxyReaderToAbonnement(request, "/history");
}

export async function POST(request: NextRequest) {
  return proxyReaderToAbonnement(request, "/history");
}
