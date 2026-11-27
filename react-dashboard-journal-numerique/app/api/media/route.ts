import { NextRequest, NextResponse } from "next/server";
import {
  getValidSession,
  sessionExpiredResponse,
} from "@/lib/auth-session";
import { normalizeStrapiUrl } from "@/lib/mediaUrl";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337"; // internal always :1337

function normalizeMediaUrls(data: any): any {
  if (Array.isArray(data)) return data.map(normalizeMediaUrls);
  if (data && typeof data === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(data)) {
      out[k] = k === "url" && typeof v === "string" ? normalizeStrapiUrl(v) : normalizeMediaUrls(v);
    }
    return out;
  }
  return data;
}

export async function GET(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const sp = new URL(req.url).searchParams;
  const page = sp.get("page") ?? "1";
  const pageSize = sp.get("pageSize") ?? "24";
  const search = sp.get("search") ?? "";
  const mime = sp.get("mime") ?? "";

  const params = new URLSearchParams({
    "pagination[page]": page,
    "pagination[pageSize]": pageSize,
    sort: "createdAt:desc",
  });
  if (search) params.set("filters[name][$containsi]", search);
  if (mime) params.set("filters[mime][$containsi]", mime);

  const res = await fetch(`${STRAPI}/upload/files?${params}`, {
    headers: { Authorization: `Bearer ${session.strapiToken}` },
    cache: "no-store",
  });

  if (res.status === 401) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  const data = await res.json();
  return NextResponse.json(normalizeMediaUrls(data), { status: res.status });
}
