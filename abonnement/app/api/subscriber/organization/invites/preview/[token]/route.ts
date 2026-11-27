import { NextRequest, NextResponse } from "next/server";
import { previewOrganizationInvite } from "@/lib/organization-invites-strapi";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const result = await previewOrganizationInvite(token);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.message }, { status: 404 });
  }
  return NextResponse.json({ ok: true, invite: result.data });
}
