import "server-only";

import { getInitials } from "@/lib/data";
import { getSession } from "@/lib/session";

export type LandingViewer = {
  email: string;
  displayName: string;
  initials: string;
  accountType: "subscriber" | "admin";
  spaceHref: string;
  profileHref: string;
};

export async function getLandingViewer(): Promise<LandingViewer | null> {
  const session = await getSession();
  if (!session) return null;

  const localPart = session.email.split("@")[0] ?? "lecteur";
  const displayName = localPart.replace(/[._-]+/g, " ").trim() || "Mon compte";

  return {
    email: session.email,
    displayName,
    initials: getInitials(displayName),
    accountType: session.accountType,
    spaceHref: session.accountType === "admin" ? "/admin" : "/espace-abonne",
    profileHref:
      session.accountType === "admin" ? "/admin/parametres" : "/espace-abonne/profil",
  };
}
