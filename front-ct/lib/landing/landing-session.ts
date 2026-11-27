import "server-only";

import { cookies } from "next/headers";
import { getInitials } from "@/lib/landing/types";
import { buildAccountUrl, getAbonnementBaseUrl } from "@/lib/abonnementLinks";
import { resolveSsoAuth } from "@/lib/sso-resolve";
import { verifyCtSession } from "@/lib/ct-session";
import { CT_SESSION_COOKIE } from "@/lib/auth-cookies";

export type LandingViewer = {
  email: string;
  displayName: string;
  initials: string;
  isSubscriber: boolean;
  spaceHref: string;
  profileHref: string;
};

export async function getLandingViewer(): Promise<LandingViewer | null> {
  const cookieStore = await cookies();
  const auth = await resolveSsoAuth(cookieStore);
  if (!auth.authenticated) return null;

  const email = auth.subscriber.email;
  const localPart = email.split("@")[0] ?? "lecteur";
  const displayName =
    auth.subscriber.name?.trim() ||
    localPart.replace(/[._-]+/g, " ").trim() ||
    "Mon compte";

  const aboBase = getAbonnementBaseUrl();

  return {
    email,
    displayName,
    initials: getInitials(displayName),
    isSubscriber: true,
    spaceHref: buildAccountUrl(),
    profileHref: `${aboBase}/espace-abonne/profil`,
  };
}

export async function landingRequiresPasswordChange(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CT_SESSION_COOKIE)?.value;
  if (!token) return false;
  const session = await verifyCtSession(token);
  return !!session?.mustChangePassword;
}
