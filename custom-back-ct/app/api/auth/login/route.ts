import { NextRequest, NextResponse } from "next/server";

import { createSession } from "@/lib/session";
import { strapiAdminLoginWithSession } from "@/lib/strapi-auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password, rememberMe } = await req.json();
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email et mot de passe requis" },
        { status: 400 }
      );
    }

    const remember = !!rememberMe;
    const { token, refreshToken, user } = await strapiAdminLoginWithSession(
      email,
      password,
      remember
    );

    await createSession(
      {
        strapiToken: token,
        userId: user.id,
        email: user.email,
        firstname: user.firstname ?? "",
        lastname: user.lastname ?? "",
        roles: Array.isArray(user.roles)
          ? user.roles.map((r) => r.name ?? String(r))
          : [],
        rememberMe: remember,
      },
      remember,
      { refreshToken }
    );

    return NextResponse.json({ ok: true, rememberMe: remember });
  } catch (err: unknown) {
    const raw = err instanceof Error ? err.message : "";
    console.error("[auth/login]", raw);

    const clientMsg =
      raw === "SERVICE_UNAVAILABLE"
        ? "Le service est temporairement indisponible. Veuillez réessayer dans quelques instants."
        : raw.toLowerCase().includes("invalid") ||
            raw.toLowerCase().includes("password") ||
            raw.toLowerCase().includes("email") ||
            raw.toLowerCase().includes("credential")
          ? "Email ou mot de passe incorrect."
          : "Erreur de connexion. Vérifiez vos identifiants.";

    return NextResponse.json({ error: clientMsg }, { status: 401 });
  }
}
