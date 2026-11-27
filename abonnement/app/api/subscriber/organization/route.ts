import { NextRequest, NextResponse } from "next/server";
import { requireSubscriberOrgContext } from "@/lib/subscriber-org-auth";
import { buildOrganizationDashboard } from "@/lib/organization-dashboard";
import {
  canManageOrganizationTeam,
  canViewOrganizationBilling,
} from "@/lib/organization-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireSubscriberOrgContext(request);
  if (!auth.ok) return auth.response;

  try {
    const dashboard = await buildOrganizationDashboard(auth.context.organizationId!);
    return NextResponse.json({
      ok: true,
      context: {
        organizationId: auth.context.organizationId,
        organizationName: auth.context.organizationName,
        organizationRole: auth.context.organizationRole,
        canManageTeam: canManageOrganizationTeam(auth.context.organizationRole),
        canViewBilling: canViewOrganizationBilling(auth.context.organizationRole),
      },
      dashboard,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Impossible de charger l'organisation.";
    return NextResponse.json({ ok: false, error: message }, { status: 502 });
  }
}
