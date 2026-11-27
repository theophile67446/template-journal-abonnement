import { NextResponse } from "next/server";
import { createSession, getSession, setSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
    const session = await getSession();
    if (!session) {
        return NextResponse.json({ authenticated: false }, { status: 401 });
    }
    return NextResponse.json({
        authenticated: true,
        userId: session.userId,
        email: session.email,
        accountType: session.accountType,
        role: session.role,
        mustChangePassword: session.mustChangePassword === true,
        organizationId: session.organizationId ?? null,
        organizationRole: session.organizationRole ?? null,
    });
}

/** Met à jour la session après changement de mot de passe réussi. */
export async function PATCH() {
    const session = await getSession();
    if (!session) {
        return NextResponse.json({ ok: false }, { status: 401 });
    }

    const token = await createSession({
        userId: session.userId,
        email: session.email,
        accountType: session.accountType,
        role: session.role,
        mustChangePassword: false,
        organizationId: session.organizationId ?? null,
        organizationRole: session.organizationRole ?? null,
    });

    const response = NextResponse.json({ ok: true, mustChangePassword: false });
    setSessionCookie(response, token);
    return response;
}
