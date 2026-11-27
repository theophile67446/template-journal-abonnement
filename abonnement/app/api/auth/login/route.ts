import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createSession, setSessionCookie } from "@/lib/session";
import {
    isPasswordHashed,
    passwordCandidates,
    subscriberHasLoginSecret,
    verifySubscriberLoginPassword,
} from "@/lib/subscriber-password";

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
    if (!res.ok) return null;
    return res.json();
}

async function verifyPassword(plain: string, stored: string): Promise<boolean> {
    if (!stored || stored.trim().length === 0) return false;
    if (isPasswordHashed(stored)) {
        return bcrypt.compare(plain, stored);
    }
    return stored === plain;
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { email, password, accountType } = body as {
            email?: string;
            password?: string;
            accountType?: string;
        };

        if (!email || !password) {
            return NextResponse.json(
                { ok: false, error: "Email et mot de passe requis.", errorField: "general" },
                { status: 400 }
            );
        }

        const normalizedEmail = email.trim().toLowerCase();

        // --- First try the custom Strapi endpoint (if deployed) ---
        try {
            const customRes = await fetch(`${strapiBaseUrl}/api/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: normalizedEmail, password, accountType }),
                cache: "no-store",
            });
            // If the custom endpoint exists and responded (not 404/405), use its response
            if (customRes.status !== 404 && customRes.status !== 405) {
                const data = await customRes.json().catch(() => null);
                // If login succeeded and we have account info, set the session cookie
                if (data?.ok && data.account && data.accountType && !data.requires2FA) {
                    const account = data.account as Record<string, unknown>;
                    const token = await createSession({
                        userId: String(account.id ?? ""),
                        email: String(account.email ?? ""),
                        accountType: data.accountType,
                        role: typeof account.role === "string" ? account.role : undefined,
                        mustChangePassword: data.mustChangePassword === true,
                        organizationId:
                            typeof account.organizationId === "string"
                                ? account.organizationId
                                : null,
                        organizationRole:
                            account.organizationRole === "org_admin" ||
                            account.organizationRole === "billing" ||
                            account.organizationRole === "member"
                                ? account.organizationRole
                                : null,
                    });
                    const response = NextResponse.json(data, { status: customRes.status });
                    setSessionCookie(response, token);
                    return response;
                }
                return NextResponse.json(data ?? { ok: false, error: "Erreur serveur." }, {
                    status: customRes.status,
                });
            }
        } catch {
            // Custom endpoint unreachable, fall through to fallback
        }

        // --- Fallback: authenticate via standard Strapi REST API ---
        // Always try admin-accounts first, then subscribers
        // (don't rely on client-side accountType since data may not be loaded)

        // 1) Try admin-accounts
        const adminResult = await strapiGet(
            `/api/admin-accounts?filters[email][$eqi]=${encodeURIComponent(normalizedEmail)}&pagination[pageSize]=1&fields=documentId,name,email,role,password,twoFactorEnabled,twoFactorSecret,isActive`
        );
        const admin = adminResult?.data?.[0];

        if (admin) {
            if (admin.isActive === false) {
                return NextResponse.json(
                    { ok: false, error: "Votre compte est inactif, veuillez contacter un administrateur.", errorField: "general" },
                    { status: 403 }
                );
            }

            const storedPassword = admin.password ?? "";
            const valid = await verifyPassword(password, storedPassword);
            if (!valid) {
                return NextResponse.json(
                    { ok: false, error: "Mot de passe incorrect.", errorField: "password" },
                    { status: 401 }
                );
            }

            // Auto-migrate plaintext password to bcrypt
            if (!isPasswordHashed(storedPassword)) {
                const hashed = await bcrypt.hash(password, 12);
                await strapiPut(`/api/admin-accounts/${admin.documentId}`, { password: hashed }).catch(() => { });
            }

            // Check 2FA
            if (admin.twoFactorEnabled && admin.twoFactorSecret) {
                return NextResponse.json({
                    ok: true,
                    requires2FA: true,
                    account: {
                        id: admin.documentId,
                        name: admin.name,
                        email: admin.email,
                        role: admin.role,
                    },
                    accountType: "admin",
                });
            }

            const adminSession = await createSession({
                userId: admin.documentId,
                email: admin.email,
                accountType: "admin",
                role: admin.role,
            });
            const adminResponse = NextResponse.json({
                ok: true,
                account: {
                    id: admin.documentId,
                    name: admin.name,
                    email: admin.email,
                    role: admin.role,
                },
                accountType: "admin",
            });
            setSessionCookie(adminResponse, adminSession);
            return adminResponse;
        }

        // 2) Try subscribers
        const result = await strapiGet(
            `/api/subscribers?filters[email][$eqi]=${encodeURIComponent(normalizedEmail)}&pagination[pageSize]=1&populate[0]=organization&fields[0]=documentId&fields[1]=name&fields[2]=email&fields[3]=category&fields[4]=accountStatus&fields[5]=subscription&fields[6]=expiry&fields[7]=password&fields[8]=mustChangePassword&fields[9]=isActive&fields[10]=deletedAt&fields[11]=defaultPassword&fields[12]=organizationRole`
        );
        const subscriber = result?.data?.[0];
        if (!subscriber) {
            return NextResponse.json(
                { ok: false, error: "Aucun compte associé à cette adresse e-mail.", errorField: "email" },
                { status: 401 }
            );
        }

        if (subscriber.deletedAt) {
            return NextResponse.json(
                { ok: false, error: "Ce compte abonné a été supprimé. Veuillez contacter l'administration.", errorField: "general" },
                { status: 403 }
            );
        }

        if (subscriber.isActive === false || subscriber.accountStatus === "inactif") {
            return NextResponse.json(
                { ok: false, error: "Votre compte est inactif, veuillez contacter l'administration.", errorField: "general" },
                { status: 403 }
            );
        }

        const storedPassword = subscriber.password ?? "";
        const storedDefaultPassword = subscriber.defaultPassword ?? "";

        if (!subscriberHasLoginSecret(storedPassword, storedDefaultPassword)) {
            return NextResponse.json(
                {
                    ok: false,
                    mustSetPassword: true,
                    error: "Vous devez créer votre mot de passe. Consultez l'e-mail de bienvenue pour obtenir le lien.",
                    errorField: "password",
                },
                { status: 401 }
            );
        }

        const valid = await verifySubscriberLoginPassword(
            password,
            storedPassword,
            storedDefaultPassword
        );
        if (!valid) {
            return NextResponse.json(
                { ok: false, error: "Mot de passe incorrect.", errorField: "password" },
                { status: 401 }
            );
        }

        const mustChangePassword = subscriber.mustChangePassword === true;

        // Auto-migrate plaintext password to bcrypt (mot de passe temporaire admin inclus)
        if (!isPasswordHashed(storedPassword)) {
            const matched = passwordCandidates(password).find((c) => c) ?? password.trim();
            const hashed = await bcrypt.hash(matched, 12);
            await strapiPut(`/api/subscribers/${subscriber.documentId}`, {
                password: hashed,
                ...(mustChangePassword ? { mustChangePassword: true } : {}),
            }).catch(() => { });
        } else if (mustChangePassword && !subscriber.mustChangePassword) {
            await strapiPut(`/api/subscribers/${subscriber.documentId}`, {
                mustChangePassword: true,
            }).catch(() => { });
        }

        if (subscriber.accountStatus === "suspendu") {
            return NextResponse.json(
                { ok: false, error: "Votre compte a été suspendu.", errorField: "general" },
                { status: 403 }
            );
        }

        // Update lastAccess
        const now = new Date().toLocaleString("fr-FR", {
            day: "2-digit", month: "2-digit", year: "numeric",
            hour: "2-digit", minute: "2-digit",
        }).replace(",", "");
        await strapiPut(`/api/subscribers/${subscriber.documentId}`, { lastAccess: now }).catch(() => { });

        const organizationId =
            typeof subscriber.organization === "object" && subscriber.organization?.documentId
                ? String(subscriber.organization.documentId)
                : typeof subscriber.organization === "string"
                  ? subscriber.organization
                  : null;
        const organizationRole =
            subscriber.organizationRole === "org_admin" ||
            subscriber.organizationRole === "billing" ||
            subscriber.organizationRole === "member"
                ? subscriber.organizationRole
                : organizationId
                  ? "member"
                  : null;

        const subSession = await createSession({
            userId: subscriber.documentId,
            email: subscriber.email,
            accountType: "subscriber",
            mustChangePassword,
            organizationId,
            organizationRole,
        });
        const subResponse = NextResponse.json({
            ok: true,
            account: {
                id: subscriber.documentId,
                name: subscriber.name,
                email: subscriber.email,
                category: subscriber.category,
                accountStatus: subscriber.accountStatus,
                isActive: subscriber.isActive !== false,
                deletedAt: subscriber.deletedAt ?? null,
                subscription: subscriber.subscription,
                expiry: subscriber.expiry,
            },
            accountType: "subscriber",
            mustChangePassword,
        });
        setSessionCookie(subResponse, subSession);
        return subResponse;
    } catch (error) {
        console.error("[auth/login] Error:", error);
        return NextResponse.json(
            { ok: false, error: "Erreur serveur interne.", errorField: "general" },
            { status: 500 }
        );
    }
}
