import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-organizations-auth";
import { buildOrganizationStrapiPayload } from "@/lib/organization-admin-payload";
import {
  fetchOrganizationById,
  upsertOrganizationOnStrapi,
} from "@/lib/organizations-strapi";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  try {
    const organization = await fetchOrganizationById(id);
    if (!organization) {
      return NextResponse.json(
        { ok: false, error: "Organisation introuvable." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, organization });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Lecture organisation impossible.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const payload = buildOrganizationStrapiPayload(body);

  if (Object.keys(payload).length === 0) {
    return NextResponse.json(
      { ok: false, error: "Aucun champ à mettre à jour." },
      { status: 400 }
    );
  }

  try {
    const organization = await upsertOrganizationOnStrapi(id, payload);
    return NextResponse.json({ ok: true, organization });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Mise à jour organisation impossible.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
