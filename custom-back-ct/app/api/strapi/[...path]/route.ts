import { NextRequest, NextResponse } from "next/server";
import {
  getValidSession,
  sessionExpiredResponse,
} from "@/lib/auth-session";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337"; // internal always :1337

async function proxy(req: NextRequest, path: string[]) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const url = new URL(req.url);
  const target = `${STRAPI}/content-manager/${path.join("/")}${url.search}`;

  const headers: Record<string, string> = {
    Authorization: `Bearer ${session.strapiToken}`,
    "Content-Type": "application/json",
  };

  const init: RequestInit = { method: req.method, headers };

  if (!["GET", "HEAD"].includes(req.method)) {
    const raw = await req.text();
    if (raw) {
      // Envoyer le body tel quel, sans wrapper { data: ... }
      // Le format attendu par Strapi v5 Content-Manager est un objet plat:
      // { "title": "...", "type": "video", ... }
      init.body = raw;
    } else {
      init.body = "{}";
    }
  }

  const res = await fetch(target, init);
  const body = await res.text();

  if (res.status === 401) {
    return sessionExpiredResponse();
  }

  // Temporary debug log for non-2xx responses
  if (!res.ok) {
    console.error(`[strapi-proxy] ${req.method} ${target} → ${res.status}`, init.body, "RESPONSE:", body.slice(0, 500));
  }

  return new NextResponse(body, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
  });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return proxy(req, path);
}
export async function POST(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return proxy(req, path);
}
export async function PUT(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return proxy(req, path);
}
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return proxy(req, path);
}
