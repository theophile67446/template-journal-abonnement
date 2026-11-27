import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";

const CT_BACK_URL = (process.env.CT_BACK_URL || process.env.STRAPI_CT_URL || "http://strapi-ct:1337").replace(/\/$/, "");
const CT_BACK_API_TOKEN = process.env.CT_BACK_API_TOKEN || process.env.STRAPI_API_TOKEN || "";

function ctHeaders(): Record<string, string> {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (CT_BACK_API_TOKEN) h.Authorization = `Bearer ${CT_BACK_API_TOKEN}`;
  return h;
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Corps requis." }, { status: 400 });

  const res = await fetch(`${CT_BACK_URL}/api/ct-subscriptions/${id}`, {
    method: "PUT", headers: ctHeaders(), body: JSON.stringify({ data: body }), cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) return NextResponse.json({ error: data?.error?.message ?? "Erreur mise à jour." }, { status: res.status });
  return NextResponse.json(data);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();
  const { id } = await params;

  const res = await fetch(`${CT_BACK_URL}/api/ct-subscriptions/${id}`, {
    method: "DELETE", headers: ctHeaders(), cache: "no-store",
  });
  if (!res.ok) return NextResponse.json({ error: "Erreur suppression." }, { status: res.status });
  return NextResponse.json({ ok: true });
}

// PATCH /api/admin/ct-subscriptions/[id] — résiliation (status -> annulé)
export async function PATCH(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();
  const { id } = await params;

  const res = await fetch(`${CT_BACK_URL}/api/ct-subscriptions/${id}`, {
    method: "PUT",
    headers: ctHeaders(),
    body: JSON.stringify({ data: { status: "annulé" } }),
    cache: "no-store",
  });
  if (!res.ok) return NextResponse.json({ error: "Erreur résiliation." }, { status: res.status });
  return NextResponse.json({ ok: true });
}
