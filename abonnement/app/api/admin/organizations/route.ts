import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-organizations-auth";
import { buildOrganizationStrapiPayload } from "@/lib/organization-admin-payload";
import {
  fetchOrganizationsFromStrapi,
  upsertOrganizationOnStrapi,
} from "@/lib/organizations-strapi";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const search = request.nextUrl.searchParams.get("q") ?? undefined;
  const includeTrashed =
    request.nextUrl.searchParams.get("includeTrashed") === "1";

  try {
    const organizations = await fetchOrganizationsFromStrapi({
      search,
      includeTrashed,
    });
    return NextResponse.json({ ok: true, organizations });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Liste organisations impossible.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) {
    return NextResponse.json(
      { ok: false, error: "Le nom de l'organisation est obligatoire." },
      { status: 400 }
    );
  }

  try {
    const organization = await upsertOrganizationOnStrapi(null, {
      ...buildOrganizationStrapiPayload(body),
      name,
      isActive: body?.isActive !== false,
    });
    return NextResponse.json({ ok: true, organization });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Création organisation impossible.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
