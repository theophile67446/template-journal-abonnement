import { NextRequest, NextResponse } from "next/server";
import {
  getValidSession,
  sessionExpiredResponse,
} from "@/lib/auth-session";
import { PUBLIC_REST_SLUGS } from "@/lib/sponsored/cm-paths";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";

async function proxy(req: NextRequest, path: string[]) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const url = new URL(req.url);
  const target = `${STRAPI}/api/${path.join("/")}${url.search}`;
  const slug = path[0] ?? "";
  const isPublic = PUBLIC_REST_SLUGS.has(slug);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (!isPublic) {
    headers.Authorization = `Bearer ${session.strapiToken}`;
  }

  const init: RequestInit = { method: req.method, headers, cache: "no-store" };

  if (!["GET", "HEAD"].includes(req.method)) {
    const raw = await req.text();
    init.body = raw || "{}";
  }

  const res = await fetch(target, init);
  const body = await res.text();

  // 401/403 REST Strapi ≠ session CT expirée — ne pas déconnecter l'admin.
  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
  });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  return proxy(req, path);
}
export async function POST(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  return proxy(req, path);
}
export async function PUT(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  return proxy(req, path);
}
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  return proxy(req, path);
}
