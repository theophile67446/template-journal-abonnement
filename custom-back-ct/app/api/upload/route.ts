import { NextRequest, NextResponse } from "next/server";
import {
  getValidSession,
  sessionExpiredResponse,
} from "@/lib/auth-session";
import { normalizeStrapiUrl } from "@/lib/mediaUrl";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337"; // internal always :1337

export async function POST(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const formData = await req.formData();
  const res = await fetch(`${STRAPI}/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${session.strapiToken}` },
    body: formData,
  });

  if (res.status === 401) return sessionExpiredResponse();
  const data = await res.json();

  // Normaliser l'URL dans la réponse de Strapi
  if (Array.isArray(data)) {
    data.forEach((item: any) => {
      if (item?.url) item.url = normalizeStrapiUrl(item.url);
    });
  } else if (data?.url) {
    data.url = normalizeStrapiUrl(data.url);
  }

  return NextResponse.json(data, { status: res.status });
}
