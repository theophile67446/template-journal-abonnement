import { NextRequest, NextResponse } from "next/server";
import {
  getValidSession,
  sessionExpiredResponse,
} from "@/lib/auth-session";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337"; // internal always :1337

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const res = await fetch(`${STRAPI}/upload/files/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${session.strapiToken}` },
  });

  if (!res.ok) return NextResponse.json({ error: "Erreur suppression" }, { status: res.status });
  return NextResponse.json({ ok: true });
}
