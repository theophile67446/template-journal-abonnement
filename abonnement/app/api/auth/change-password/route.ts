import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { clearSessionCookie, createSession, getSessionFromRequest, setSessionCookie } from "@/lib/session";

export const dynamic = "force-dynamic";

const defaultStrapiUrl =
    process.env.NODE_ENV === "production"
        ? "https://romantic-talent-8b95a3fc79.strapiapp.com"
        : "http://localhost:1337";

const strapiBaseUrl = (
    process.env.STRAPI_URL ?? process.env.NEXT_PUBLIC_STRAPI_URL ?? defaultStrapiUrl
).replace(/\/$/, "");
const strapiApiToken = process.env.STRAPI_API_TOKEN;

function strapiHeaders() {
    const h: Record<string, string> = { "Content-Type": "application/json" };
    if (strapiApiToken) h.Authorization = `Bearer ${strapiApiToken}`;
    return h;
}

async function strapiGet(path: string) {
    const res = await fetch(`${strapiBaseUrl}${path}`, {
        headers: strapiHeaders(),
        cache: "no-store",
    });
    if (!res.ok) return null;
    return res.json();
}

async function strapiPut(path: string, data: Record<string, unknown>) {
    const res = await fetch(`${strapiBaseUrl}${path}`, {
        method: "PUT",
        headers: strapiHeaders(),
        body: JSON.stringify({ data }),
        cache: "no-store",
    });
    return res.ok;
}

function isHashed(value: string) {
    return /^\$2[aby]\$/.test(value);
}

async function verifyPassword(plain: string, stored: string) {
    if (!stored?.trim()) return false;
    if (isHashed(stored)) return bcrypt.compare(plain, stored);
    return stored === plain;
}

/** Changement de mot de passe abonné (code admin / mustChangePassword ou changement volontaire). */
export async function POST(request: NextRequest) {
    try {
        const session = await getSessionFromRequest(request);
        if (!session || session.accountType !== "subscriber") {
            return NextResponse.json(
                { ok: false, error: "Session invalide. Veuillez vous reconnecter." },
                { status: 401 }
            );
        }

        const body = (await request.json()) as {
            newPassword?: string;
            currentPassword?: string;
        };

        const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
        const currentPassword =
            typeof body.currentPassword === "string" ? body.currentPassword : "";

        if (!newPassword.trim()) {
            return NextResponse.json(
                { ok: false, error: "Le nouveau mot de passe est obligatoire." },
                { status: 400 }
            );
        }

        const subscriberPayload = await strapiGet(`/api/subscribers/${session.userId}`);
        const subscriber = subscriberPayload?.data;
        if (!subscriber) {
            return NextResponse.json(
                { ok: false, error: "Compte introuvable." },
                { status: 404 }
            );
        }

        const forcedChange = session.mustChangePassword === true || subscriber.mustChangePassword === true;

        if (!forcedChange) {
            if (!currentPassword.trim()) {
                return NextResponse.json(
                    { ok: false, error: "Le mot de passe actuel est obligatoire." },
                    { status: 400 }
                );
            }
            const storedPassword = typeof subscriber.password === "string" ? subscriber.password : "";
            const valid = await verifyPassword(currentPassword.trim(), storedPassword);
            if (!valid) {
                return NextResponse.json(
                    { ok: false, error: "Mot de passe actuel incorrect." },
                    { status: 400 }
                );
            }
        }

        const hashed = await bcrypt.hash(newPassword.trim(), 12);
        const updated = await strapiPut(`/api/subscribers/${session.userId}`, {
            password: hashed,
            mustChangePassword: false,
        });

        if (!updated) {
            return NextResponse.json(
                { ok: false, error: "Impossible de mettre à jour le mot de passe." },
                { status: 502 }
            );
        }

        // Marquer les resets par code comme utilisés (best-effort)
        try {
            const resets = await strapiGet(
                `/api/password-resets?filters[subscriberId][$eq]=${encodeURIComponent(session.userId)}&filters[usedAt][$null]=true&pagination[limit]=20`
            );
            const rows = Array.isArray(resets?.data) ? resets.data : [];
            const now = new Date().toISOString();
            for (const row of rows) {
                const id = row.documentId ?? row.id;
                if (!id) continue;
                await strapiPut(`/api/password-resets/${id}`, { usedAt: now });
            }
        } catch {
            // non bloquant
        }

        const token = await createSession({
            userId: session.userId,
            email: session.email,
            accountType: session.accountType,
            mustChangePassword: false,
        });

        const response = NextResponse.json({ ok: true });
        setSessionCookie(response, token);
        return response;
    } catch (error) {
        console.error("[auth/change-password]", error);
        return NextResponse.json(
            { ok: false, error: "Erreur serveur lors du changement de mot de passe." },
            { status: 500 }
        );
    }
}

/** Déconnexion après changement réussi (le client peut aussi appeler /api/auth/logout). */
export async function DELETE() {
    const response = NextResponse.json({ ok: true });
    clearSessionCookie(response);
    return response;
}
