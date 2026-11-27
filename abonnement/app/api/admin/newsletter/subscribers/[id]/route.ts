import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";
import { ctPut, ctDelete } from "@/lib/ct-strapi";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/newsletter/subscribers/[id]
 * Active ou désactive un abonné newsletter.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ error: "Authentification admin requise." }, { status: 401 });
  }

  const { id } = await params;
  const body   = await request.json().catch(() => ({}));

  const allowed = ["isActive", "topics"];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) data[key] = body[key];
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Aucun champ à mettre à jour." }, { status: 400 });
  }

  try {
    const updated = await ctPut(`/api/newsletter-subscribers/${encodeURIComponent(id)}`, data);
    return NextResponse.json({ data: updated?.data ?? updated });
  } catch (err: any) {
    console.error("[newsletter/subscribers PATCH]", err?.message);
    return NextResponse.json({ error: "Erreur lors de la mise à jour." }, { status: 502 });
  }
}

/**
 * DELETE /api/admin/newsletter/subscribers/[id]
 * Supprime définitivement un abonné newsletter.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSessionFromRequest(request);
  if (!session || session.accountType !== "admin") {
    return NextResponse.json({ error: "Authentification admin requise." }, { status: 401 });
  }

  const { id } = await params;

  try {
    await ctDelete(`/api/newsletter-subscribers/${encodeURIComponent(id)}`);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("[newsletter/subscribers DELETE]", err?.message);
    return NextResponse.json({ error: "Erreur lors de la suppression." }, { status: 502 });
  }
}
