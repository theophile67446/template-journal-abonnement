import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";
const API_TOKEN = process.env.STRAPI_API_TOKEN ?? "";

export async function GET() {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const res = await fetch(`${STRAPI}/api/newsletter-setting`, {
    headers: { Authorization: `Bearer ${API_TOKEN || session.strapiToken}` },
    cache: "no-store",
  });

  if (!res.ok) return NextResponse.json({ data: {} }, { status: res.status });
  return NextResponse.json(await res.json());
}

export async function PUT(req: NextRequest) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const body = await req.json();

  const res = await fetch(`${STRAPI}/api/newsletter-setting`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${API_TOKEN || session.strapiToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const json = await res.json().catch(() => ({}));
  return NextResponse.json(json, { status: res.status });
}
