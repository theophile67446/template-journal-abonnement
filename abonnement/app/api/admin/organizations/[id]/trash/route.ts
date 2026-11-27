import { NextRequest, NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-organizations-auth";
import { upsertOrganizationOnStrapi } from "@/lib/organizations-strapi";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession(request);
  if (!auth.ok) return auth.response;

  const { id: organizationId } = await params;
  const deletedAt = new Date().toISOString();

  try {
    await upsertOrganizationOnStrapi(organizationId, {
      deletedAt,
      isActive: false,
    });
    return NextResponse.json({ ok: true, deletedAt, organizationId });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.toLowerCase().includes("deletedat")) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Le champ corbeille (deletedAt) n'est pas configuré sur Strapi pour les organisations.",
        },
        { status: 502 }
      );
    }
    return NextResponse.json(
      { ok: false, error: message || "Mise en corbeille impossible." },
      { status: 502 }
    );
  }
}
