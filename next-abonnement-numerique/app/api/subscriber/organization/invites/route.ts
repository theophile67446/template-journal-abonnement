import { NextRequest, NextResponse } from "next/server";
import { requireOrgTeamManager } from "@/lib/subscriber-org-auth";
import { createOrganizationInviteOnStrapi, listOrganizationInvites } from "@/lib/organization-invites-strapi";
import type { OrganizationRole } from "@/lib/data";

export const dynamic = "force-dynamic";

const VALID_ROLES: OrganizationRole[] = ["member", "org_admin", "billing"];

export async function GET(request: NextRequest) {
  const auth = await requireOrgTeamManager(request);
  if (!auth.ok) return auth.response;

  try {
    const invites = await listOrganizationInvites(auth.context.organizationId!);
    return NextResponse.json({ ok: true, invites });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Liste des invitations impossible.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireOrgTeamManager(request);
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const role =
    typeof body?.role === "string" && VALID_ROLES.includes(body.role as OrganizationRole)
      ? (body.role as OrganizationRole)
      : "member";

  if (!email) {
    return NextResponse.json(
      { ok: false, error: "L'adresse e-mail est obligatoire." },
      { status: 400 }
    );
  }

  try {
    const result = await createOrganizationInviteOnStrapi({
      email,
      role,
      organizationId: auth.context.organizationId!,
      invitedBySubscriberId: auth.context.subscriberId,
      invitedByName: auth.context.name,
    });
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Impossible d'envoyer l'invitation.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
