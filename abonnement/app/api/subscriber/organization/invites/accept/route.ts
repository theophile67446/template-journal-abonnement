import { NextRequest, NextResponse } from "next/server";
import { requireSubscriberSession } from "@/lib/subscriber-org-auth";
import { acceptOrganizationInvite } from "@/lib/organization-invites-strapi";
import { createSession, setSessionCookie } from "@/lib/session";
import { loadSubscriberOrgContext } from "@/lib/subscriber-org-auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireSubscriberSession(request);
  if (!auth.ok) return auth.response;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const token = typeof body?.token === "string" ? body.token.trim() : "";
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Token d'invitation manquant." },
      { status: 400 }
    );
  }

  try {
    const result = await acceptOrganizationInvite({
      token,
      subscriberId: auth.session.userId,
    });

    const context = await loadSubscriberOrgContext(auth.session.userId);
    const freshToken = await createSession({
      userId: auth.session.userId,
      email: auth.session.email,
      accountType: "subscriber",
      mustChangePassword: auth.session.mustChangePassword,
      organizationId: context?.organizationId ?? null,
      organizationRole: context?.organizationRole ?? null,
    });
    const response = NextResponse.json(result);
    setSessionCookie(response, freshToken);
    return response;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Impossible d'accepter l'invitation.";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}
